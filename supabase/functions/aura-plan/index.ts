// Aura onboarding AI: priorities, tailored questions and final findings.
//
// POST { mode: "themes" | "questions" | "findings", goal, about, location, checkins,
//        priorities?, tailored?, assessments? }
//   about may also carry optional successMeasure, confidence, commitments, format, ageRange,
//   accessNeeds and correction. Gender and ethnicity are never sent by the app.
//   themes    → { summary, themes: [{ area, confidence, why }], goalCheck: { realistic, concern, suggestion } }
//   questions → { questions: string[] }  (5 tailored questions, step 4)
//   findings  → { headline, summary, keyFindings[], coachFocus[], recommendation }
// Which AI answers is decided by generate() in ../_shared/ai.ts (NVIDIA first, then backups).
// The model names below only matter if a valid ANTHROPIC_API_KEY is set.
// Errors come back as { error, stage, tried } so the client can log why.
//
// The prompts are in ../_shared/prompts.ts (readable copy: docs/AI_PROMPTS.md); input checks
// and output clean-up are in ../_shared/auraPlan.ts.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { enforceQuota, errorResponse, generate, getUser, json, withCors } from "../_shared/ai.ts";
import {
  cleanFindings, cleanQuestions, cleanThemes, FINDINGS_SCHEMA, type Input, parseInput, QUESTIONS_SCHEMA,
  THEMES_SCHEMA, userPrompt,
} from "../_shared/auraPlan.ts";
import { FINDINGS_SYSTEM, QUESTIONS_SYSTEM, THEMES_SYSTEM } from "../_shared/prompts.ts";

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
