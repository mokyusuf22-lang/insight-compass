// Pure logic for the aura-plan edge function: input checks, the user prompt and
// clean-up of model output. No Deno or network imports, so Vitest can test it
// directly (auraPlan.test.ts) before anything is deployed.

// ── Input validation ─────────────────────────────────────────
export const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
/** A plain object's fields; anything else (null, arrays, strings) reads as empty. */
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strList = (v: unknown, maxItems: number, maxLen: number) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, maxItems).map((x) => x.trim().slice(0, maxLen)) : [];

export type Mode = "themes" | "questions" | "findings";

export interface Input {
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

export function parseInput(raw: unknown): Input | string {
  const r = obj(raw), goal = obj(r.goal), about = obj(r.about), location = obj(r.location), checkins = obj(r.checkins);
  const mode = r.mode;
  if (mode !== "themes" && mode !== "questions" && mode !== "findings") {
    return "mode must be 'themes', 'questions' or 'findings'";
  }
  const label = str(goal.label, 200);
  if (label.length < 3) return "goal.label is required";
  const country = str(location.country, 80);
  if (!country) return "location.country is required";
  const wheel: Record<string, number> = {};
  for (const [k, v] of Object.entries(obj(checkins.wheel)).slice(0, 12)) {
    const n = num(v);
    // 0 = unanswered, negative = "prefer not to say": both left out.
    if (n !== null && n > 0) wheel[str(k, 40)] = Math.min(5, n);
  }
  return {
    mode,
    goal: { label, category: str(goal.category, 60) },
    about: {
      level: str(about.level, 60),
      timeline: str(about.timeline, 60),
      hours: str(about.hours, 60),
      obstacles: strList(about.obstacles, 8, 40),
      successMeasure: str(about.successMeasure, 200),
      confidence: str(about.confidence, 10),
      commitments: strList(about.commitments, 10, 40),
      format: str(about.format, 40),
      ageRange: str(about.ageRange, 20),
      accessNeeds: str(about.accessNeeds, 400),
      correction: str(about.correction, 500),
    },
    location: {
      country,
      countryCode: str(location.countryCode, 2).toUpperCase(),
      city: str(location.city, 80),
    },
    checkins: {
      style: str(checkins.style, 200),
      values: strList(checkins.values, 5, 40),
      wheel,
    },
    priorities: list(r.priorities).slice(0, 3).map(obj)
      .map((p) => ({ area: str(p.area, 60), why: str(p.why, 300) })).filter((p) => p.area),
    tailored: list(r.tailored).slice(0, 6).map(obj)
      .map((t) => ({ q: str(t.q, 300), a: str(t.a, 1000) })).filter((t) => t.q && t.a),
    assessments: strList(r.assessments, 6, 400),
  };
}

// ── Output schemas ───────────────────────────────────────────
export const THEMES_SCHEMA = {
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

export const QUESTIONS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["questions"],
  properties: { questions: { type: "array", items: { type: "string" } } },
};

export const FINDINGS_SCHEMA = {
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

export function userPrompt(input: Input): string {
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
export function cleanThemes(raw: unknown) {
  const out = obj(raw), check = obj(out.goalCheck);
  const themes = list(out.themes).slice(0, 3).map(obj).map((t) => ({
    area: str(t.area, 60),
    confidence: Math.max(40, Math.min(99, Math.round(Number(t.confidence) || 70))),
    why: str(t.why, 300),
  })).filter((t) => t.area);
  if (themes.length === 0) throw new Error("No themes in model output");
  // Only flag a goal when the model says so AND explains why; anything else counts as realistic.
  const concern = str(check.concern, 500);
  const flagged = check.realistic === false && concern.length > 10;
  const goalCheck = flagged
    ? { realistic: false, concern, suggestion: str(check.suggestion, 400) }
    : { realistic: true, concern: "", suggestion: "" };
  return { summary: str(out.summary, 1500), themes, goalCheck };
}

export function cleanQuestions(raw: unknown) {
  const out = obj(raw);
  const questions = strList(out.questions, 5, 300).filter((q) => q.length > 5);
  if (questions.length < 3) throw new Error("Too few questions in model output");
  return { questions };
}

export function cleanFindings(raw: unknown) {
  const out = obj(raw);
  const findings = {
    headline: str(out.headline, 160),
    summary: str(out.summary, 1200),
    keyFindings: strList(out.keyFindings, 5, 400).filter(Boolean),
    coachFocus: strList(out.coachFocus, 3, 400).filter(Boolean),
    recommendation: str(out.recommendation, 600),
  };
  if (!findings.summary || findings.coachFocus.length === 0) throw new Error("Findings missing summary or coach focus");
  return findings;
}
