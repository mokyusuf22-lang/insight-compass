// Aura onboarding AI: priorities, tailored questions and final findings.
//
// POST { mode: "themes" | "questions" | "findings", goal, about, location, checkins,
//        priorities?, tailored?, assessments? }
//   about may also carry optional successMeasure, confidence, commitments, format, ageRange,
//   accessNeeds and correction. Gender and ethnicity are never sent by the app.
//   themes    → { summary, themes: [{ area, confidence, why }], goalCheck: { realistic, concern, suggestion } } (Claude Haiku 5.5)
//   questions → { questions: string[] }  (5 tailored questions, step 4)                  (Claude Haiku 5.5)
//   findings  → { headline, summary, keyFindings[], coachFocus[], recommendation }     (Claude Sonnet 5.5)
// Any call falls back to Claude Haiku 5.5 once if the first model fails.
// Errors come back as { error, stage } so the client can log why.
//
// The prompts are in ../_shared/prompts.ts (readable copy: docs/AI_PROMPTS.md).
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { enforceQuota, errorResponse, generate, getUser, json, withCors } from "../_shared/ai.ts";
import { FINDINGS_SYSTEM, QUESTIONS_SYSTEM, THEMES_SYSTEM } from "../_shared/prompts.ts";

// ── Input validation ─────────────────────────────────────────
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const strList = (v: unknown, maxItems: number, maxLen: number) =>
  Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, maxItems).map((x) => x.trim().slice(0, maxLen)) : [];

type Mode = "themes" | "questions" | "findings";

interface Input {
  mode: Mode;
  goal: { label: string; category: string };
  about: {
    level: string; timeline: string; hours: string; obstacles: string[];
    successMeasure: string; confidence: string; commitments: string[]; format: string;
    ageRange: string; accessNeeds: string; correction: string;
  };
  location: { country: string; countryCode: string; city: string };
  checkins: { style: string; values: string[]; wheel: Record<string, number> };
  priorities: { area: string; why: string }[];
  tailored: { q: string; a: string }[];
  assessments: string[];
}

function parseInput(raw: any): Input | string {
  const mode = raw?.mode;
  if (mode !== "themes" && mode !== "questions" && mode !== "findings") {
    return "mode must be 'themes', 'questions' or 'findings'";
  }
  const label = str(raw?.goal?.label, 200);
  if (label.length < 3) return "goal.label is required";
  const country = str(raw?.location?.country, 80);
  if (!country) return "location.country is required";
  const wheel: Record<string, number> = {};
  if (raw?.checkins?.wheel && typeof raw.checkins.wheel === "object") {
    for (const [k, v] of Object.entries(raw.checkins.wheel).slice(0, 12)) {
      const n = num(v);
      // 0 = unanswered, negative = "prefer not to say": both left out.
      if (n !== null && n > 0) wheel[str(k, 40)] = Math.min(5, n);
    }
  }
  return {
    mode,
    goal: { label, category: str(raw?.goal?.category, 60) },
    about: {
      level: str(raw?.about?.level, 60),
      timeline: str(raw?.about?.timeline, 60),
      hours: str(raw?.about?.hours, 60),
      obstacles: strList(raw?.about?.obstacles, 8, 40),
      successMeasure: str(raw?.about?.successMeasure, 200),
      confidence: str(raw?.about?.confidence, 10),
      commitments: strList(raw?.about?.commitments, 10, 40),
      format: str(raw?.about?.format, 40),
      ageRange: str(raw?.about?.ageRange, 20),
      accessNeeds: str(raw?.about?.accessNeeds, 400),
      correction: str(raw?.about?.correction, 500),
    },
    location: {
      country,
      countryCode: str(raw?.location?.countryCode, 2).toUpperCase(),
      city: str(raw?.location?.city, 80),
    },
    checkins: {
      style: str(raw?.checkins?.style, 200),
      values: strList(raw?.checkins?.values, 5, 40),
      wheel,
    },
    priorities: (Array.isArray(raw?.priorities) ? raw.priorities : []).slice(0, 3)
      .map((p: any) => ({ area: str(p?.area, 60), why: str(p?.why, 300) })).filter((p: any) => p.area),
    tailored: (Array.isArray(raw?.tailored) ? raw.tailored : []).slice(0, 6)
      .map((t: any) => ({ q: str(t?.q, 300), a: str(t?.a, 1000) })).filter((t: any) => t.q && t.a),
    assessments: strList(raw?.assessments, 6, 400),
  };
}

// ── Output schemas ───────────────────────────────────────────
const THEMES_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "themes", "goalCheck"],
  properties: {
    summary: { type: "string" },
    goalCheck: {
      type: "object",
      additionalProperties: false,
      required: ["realistic", "concern", "suggestion"],
      properties: { realistic: { type: "boolean" }, concern: { type: "string" }, suggestion: { type: "string" } },
    },
    themes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["area", "confidence", "why"],
        properties: { area: { type: "string" }, confidence: { type: "integer" }, why: { type: "string" } },
      },
    },
  },
};

const QUESTIONS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["questions"],
  properties: { questions: { type: "array", items: { type: "string" } } },
};

const FINDINGS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["headline", "summary", "keyFindings", "coachFocus", "recommendation"],
  properties: {
    headline: { type: "string" },
    summary: { type: "string" },
    keyFindings: { type: "array", items: { type: "string" } },
    coachFocus: { type: "array", items: { type: "string" } },
    recommendation: { type: "string" },
  },
};

function userPrompt(input: Input): string {
  const { goal, about, location, checkins } = input;
  const lines = [
    `Goal: ${goal.label}${goal.category ? ` (${goal.category})` : ""}`,
    `Location: ${[location.city, location.country].filter(Boolean).join(", ")}${location.countryCode ? ` [${location.countryCode}]` : ""}`,
    about.level && `Starting point: ${about.level}`,
    about.timeline && `Timeline: ${about.timeline}`,
    about.hours && `Time available: ${about.hours} per week`,
    about.obstacles.length > 0 && `What usually gets in the way: ${about.obstacles.join(", ")}`,
    about.successMeasure && `How they'll know they've got there: ${about.successMeasure}`,
    about.confidence && `Confidence about reaching the goal: ${about.confidence}`,
    about.commitments.length > 0 && `Other commitments: ${about.commitments.join(", ")}`,
    about.format && `Preferred format: ${about.format}`,
    about.ageRange && `Age range: ${about.ageRange}`,
    about.accessNeeds && `Asked for Aura to take into account: ${about.accessNeeds}`,
    checkins.style && `Working style: ${checkins.style}`,
    checkins.values.length > 0 && `Driven by: ${checkins.values.join(", ")}`,
    Object.keys(checkins.wheel).length > 0 &&
      `Life balance (1-5, areas they chose not to rate are left out): ${Object.entries(checkins.wheel).map(([k, v]) => `${k} ${v}`).join(", ")}`,
  ];
  if (input.mode !== "themes" && about.correction) {
    lines.push(`They read Aura's summary and corrected it: ${about.correction}`);
  }
  if (input.mode !== "themes" && input.priorities.length > 0) {
    lines.push(`Priorities Aura found: ${input.priorities.map((p) => `${p.area} (${p.why})`).join("; ")}`);
  }
  if (input.mode === "findings") {
    for (const t of input.tailored) lines.push(`Asked: ${t.q}\nThey answered: ${t.a}`);
    if (input.assessments.length > 0) lines.push(`Assessment results: ${input.assessments.join("; ")}`);
  }
  return lines.filter(Boolean).join("\n");
}

// ── Output clean-up (belt and braces on top of the schema) ──
function cleanThemes(out: any) {
  const themes = (Array.isArray(out?.themes) ? out.themes : []).slice(0, 3).map((t: any) => ({
    area: str(t?.area, 60),
    confidence: Math.max(40, Math.min(99, Math.round(Number(t?.confidence) || 70))),
    why: str(t?.why, 300),
  })).filter((t: any) => t.area);
  if (themes.length === 0) throw new Error("No themes in model output");
  // Only flag a goal when the model says so AND explains why; anything else counts as realistic.
  const concern = str(out?.goalCheck?.concern, 500);
  const flagged = out?.goalCheck?.realistic === false && concern.length > 10;
  const goalCheck = flagged
    ? { realistic: false, concern, suggestion: str(out?.goalCheck?.suggestion, 400) }
    : { realistic: true, concern: "", suggestion: "" };
  return { summary: str(out?.summary, 1500), themes, goalCheck };
}

function cleanQuestions(out: any) {
  const questions = strList(out?.questions, 5, 300).filter((q) => q.length > 5);
  if (questions.length < 3) throw new Error("Too few questions in model output");
  return { questions };
}

function cleanFindings(out: any) {
  const findings = {
    headline: str(out?.headline, 160),
    summary: str(out?.summary, 1200),
    keyFindings: strList(out?.keyFindings, 5, 400).filter(Boolean),
    coachFocus: strList(out?.coachFocus, 3, 400).filter(Boolean),
    recommendation: str(out?.recommendation, 600),
  };
  if (!findings.summary || findings.coachFocus.length === 0) throw new Error("Findings missing summary or coach focus");
  return findings;
}

// ── Handler ──────────────────────────────────────────────────
serve(withCors(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  // Only signed-in users (guests included) may spend API credits.
  if (!(await getUser(req))) return json({ error: "Unauthorized", stage: "auth" }, 401);

  let input: Input | string;
  try {
    input = parseInput(await req.json());
  } catch {
    return json({ error: "Invalid JSON body", stage: "input" }, 400);
  }
  if (typeof input === "string") return json({ error: input, stage: "input" }, 400);

  // Quota kinds predate these modes: questions share the "qa" allowance, findings the "plan" one.
  const kind = input.mode === "findings" ? "plan" : input.mode === "questions" ? "qa" : "themes";
  const overLimit = await enforceQuota(req, kind);
  if (overLimit) return overLimit;

  try {
    if (input.mode === "findings") {
      const out = await generate(
        { model: "claude-sonnet-5-5", system: FINDINGS_SYSTEM, user: userPrompt(input), schema: FINDINGS_SCHEMA,
          maxTokens: 8000, effort: "low", timeoutMs: 90_000 },
        cleanFindings, "aura-plan:findings",
      );
      return json(out);
    }
    if (input.mode === "questions") {
      const out = await generate(
        { model: "claude-haiku-5-5", system: QUESTIONS_SYSTEM, user: userPrompt(input), schema: QUESTIONS_SCHEMA,
          maxTokens: 3000, effort: "low", timeoutMs: 60_000 },
        cleanQuestions, "aura-plan:questions",
      );
      return json(out);
    }
    const out = await generate(
      { model: "claude-haiku-5-5", system: THEMES_SYSTEM, user: userPrompt(input), schema: THEMES_SCHEMA,
        maxTokens: 6000, effort: "low", timeoutMs: 75_000 },
      cleanThemes, "aura-plan:themes",
    );
    return json(out);
  } catch (error) {
    return errorResponse(error);
  }
}));
