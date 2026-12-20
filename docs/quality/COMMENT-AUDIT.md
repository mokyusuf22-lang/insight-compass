# Comment audit

Scope: every comment line in `src/` and `supabase/functions/` written by hand. Left out:
generated or vendored files (`src/components/ui/*` from shadcn, `src/integrations/supabase/types.ts`)
and test files.

Method (adapted from pstack's `no-comments` skill and its `comment-sicko` reviewer; the plugin
itself was not run): every comment was read, and any comment making a claim about
the code was checked against the code before being kept. Categories:

| | Meaning | Action |
|---|---|---|
| **A Essential** | Says *why*, a business rule, a legal/safety constraint, or a non-obvious fact | Keep |
| **B Redundant** | Restates the next line, or labels JSX that already says what it is | Delete |
| **C Dangerous** | Says something that is no longer true | Fix, or turn into a test |
| **D Unverified** | A claim that can't be checked from the code alone | Reword to what is known, or flag |

## Numbers

| | Before | After |
|---|---|---|
| Comment lines (scope above) | 647 | 496 (incl. new comments added for new code) |
| B deleted | | 143 (42 narrating `//` lines, 101 JSX labels such as `{/* Header */}`) |
| C fixed | | 8 |
| D reworded / flagged | | 5 |
| "Keep in sync" comments turned into tests | | 2 |

Every deleted line is listed in `evidence/comments-removed.txt`.

## C: comments that were false

| Where | Said | Truth | Fix |
|---|---|---|---|
| `aura-plan/index.ts` header | Uses Claude Haiku / Sonnet, "falls back to Claude Haiku once" | NVIDIA is tried first, then other NVIDIA models, then Claude, Mistral, OpenRouter | Rewritten to point at `generate()` |
| `_shared/ai.ts` header | "Claude helpers ... one fallback model" | Multi-provider chain | Rewritten |
| `_shared/ai.ts` `timeoutMs` | "The fallback gets at most 55s" | Code gives Claude's fallback 40s, NVIDIA at least 45s, backups 30s | Rewritten with the real numbers |
| `_shared/ai.ts` ALLOWED_ORIGINS | Example domain `bemore.app` | The site is `bemorecoaching.com` | Example corrected |
| `src/lib/consent.ts` | `user_consents` is missing from the generated types, so an untyped client is needed | It has been in `types.ts` since the regeneration | Typed client used for `user_consents` (2 places); untyped one kept only for the data export |
| `src/pages/Legal.tsx` | Bump `POLICY_VERSION` in `src/lib/consent.ts` | It lives in `src/lib/policyVersion.ts` | Path corrected |
| `src/lib/coachProfile.ts` header | "The one Be:More coach every user is pointed to" | There is a coach list with sample coaches | Rewritten |
| `_shared/prompts.ts` | "Every prompt Be:More sends to Claude" | NVIDIA answers almost every call | Rewritten |

## D: unverified claims

| Where | Claim | Action |
|---|---|---|
| `AdminDashboard.tsx`, `AdminCoachApplications.tsx` | RPC used because RLS is "broken" | Reworded to what the code does: same security-definer RPC as AuthContext, so user_roles RLS can't block it |
| `MyCoach.tsx` | "Everyone has the same coach" | True only because `request_coach` assigns the primary coach and only Brian is live. Reworded to say exactly that, so it is obviously stale once a second coach goes live |
| `AuraFlow.tsx` | "Set false if the flow_data column hasn't been migrated yet" | The migration is applied on live, so this fallback is probably dead. Kept: removing it is a behaviour change for any un-migrated database (e.g. a fresh test project) |
| `src/integrations/supabase/client.ts` | "automatically generated. Do not edit" | Written by Lovable, which is no longer used. Kept; flagged in the audit |

## "Keep in sync" comments → tests

`supabase/functions/_shared/syncChecks.test.ts`:
- `coach.ts` `PRIMARY_COACH_NAME` must equal `coachProfile.ts` `PRIMARY_COACH.name`.
- The three system prompts in `docs/AI_PROMPTS.md` must equal `THEMES_SYSTEM`, `QUESTIONS_SYSTEM`
  and `FINDINGS_SYSTEM` (whitespace ignored).

Mutation check: changing "Aura" to "Aurora" in the doc failed 1 test; changing the coach name in
`coach.ts` failed 2 (the prompts include the name). Both restored; all pass.
The comments now name the test instead of asking a person to remember.

## Kept on purpose (A, examples)

- Legal and privacy rules: cookie banner (ICO guidance), GA path scrubbing, "gender and ethnicity are
  never sent to the AI", DRAFT legal pages need a solicitor, delete-account cascade notes.
- Bug references that explain odd code: `BNI-004/005/006/008`, `BUG-H005`.
- Scoring maths: DISC 1-5 → 0-4, strengths range -12..+12 → 0-100, "top 3 = primary".
- Data-shape history: why `CoachUserProfile` tries several field names, old 7-step drafts.
- "FILL THIS IN BEFORE LAUNCH" and "never invent qualifications or testimonials" in `coachProfile.ts`.
- Section headers in question data files (DISC D/I/S/C, strengths domains), which group data, not code.

## Not done

- 15 JSX labels kept because they add something ("Actions — only for pending").
- `src/hooks/use-toast.ts` is shadcn's code; left alone.
