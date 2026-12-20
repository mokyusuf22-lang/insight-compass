# InsightCompass codebase audit (baseline)

Baseline commit `9b96b4f` (tag `baseline/pre-quality-system`), 20 Dec 2026. Every number below was
measured, and the command that produced it is listed so it can be re-measured after the experiment.

## Baseline

| Item | Value |
| --- | --- |
| Production branch | `main`, deployed by Vercel on push. No other CI. |
| Working tree | Clean. One pre-existing stash (`stash@{0}`), left untouched. |
| Package manager | npm (`package-lock.json` current; `bun.lock` last changed Jul 2026 and lacks `@playwright/test`). |
| Secrets in git history | None. Matches for `sk-ant-` / `service_role` are placeholders in docs. `.env` is tracked but holds only public values (Supabase URL and publishable key). |

## Architecture map

```
Browser: Vite + React 18 + React Router + Tailwind/shadcn (137 files, ~14.7k lines)
  pages/         27 route components; 55 direct Supabase calls between them
  lib/           auraFlow (6-step onboarding), coachProfile + coachDirectory, coaching, consent, scoring
  contexts/      AuthContext: Supabase auth + roles (client / coach / admin) via get_my_roles
  integrations/  generated Supabase types (stale), leftover Lovable integration
Supabase
  Postgres       26 tables, row-level security, 9 RPCs used by the app, 45 migrations (5 without timestamps)
  Storage        coach-photos (public read, coach writes own folder)
  Edge functions aura-plan (AI: NVIDIA, NVIDIA retry, unused backups), delete-account
External         NVIDIA AI, Cal.com booking, Google Analytics. No payments or subscriptions.
```

## Findings (priority order)

| # | Finding | Evidence | Measure |
| --- | --- | --- | --- |
| 1 | No fast tests | 66 Playwright E2E tests, 0 unit tests. `playwright.config.ts` targets port 5173; the dev server runs on 8080. | `grep -c "test(" tests/*.ts` |
| 2 | Type safety off | `strict: false`, `noImplicitAny: false`. 117 `any` uses; `from('table' as any)` casts on tables that are typed. `--strict` gives 4 errors. | `npx tsc --noEmit -p tsconfig.app.json --strict` |
| 3 | Stale DB types | `ai_usage`, `user_consents` and newer RPCs missing from `src/integrations/supabase/types.ts`. | `supabase gen types` diff: +166 / -76 lines |
| 4 | "Keep in sync" comments instead of checks | `PRIMARY_COACH_NAME` in edge function vs app; reserved slugs in SQL and TS; `prompts.ts` vs `docs/AI_PROMPTS.md`. | `grep -rn -i "keep in step\|keep the two in sync"` |
| 5 | Duplicated implementations | Goal-category labels in 3 files; `getCoachDisplayName` vs `fetchCoachByUserId`; save/load code in 5 assessment pages; coach-name fallback in 2 pages. | Manual review |
| 6 | Business logic in screens | `AuraFlow.tsx` (493 lines) saves findings, calls AI and navigates. | `wc -l` |
| 7 | Leftovers | 3 lockfiles, 2 `PRD.md`, `.lovable/`, `lovable-tagger`, `integrations/lovable`, `APPLY_IN_SUPABASE_SQL_EDITOR.sql`, tracked `aura-test-cases.xlsx`. | `git ls-files` |
| 8 | Comments | 642 comment lines in 50 files (excluding shadcn `ui/` and generated types). | Phase 3 classification |
| 9 | Lint baseline not clean | 141 problems in 31 files: 126 `no-explicit-any`, 8 `react-refresh/only-export-components`, 3 `exhaustive-deps`, 2 `no-empty-object-type`, 1 `prefer-const`, 1 `no-require-imports`. | `npx eslint .` |
| 10 | No CI gate | Nothing type-checks, lints or tests before merge. | `.github/` absent |

## Corrections to the brief's assumptions

- pstack supports Claude Code directly (`/plugin install pstack@cursor-plugins`, MIT licence, official
  Cursor-to-Claude-Code mapping in `pstack/docs/harness/claude-code.md`). It is declared at project scope in
  `.claude/settings.json`; nothing was adapted.
- pstack's `statechart` skill model-checks a TLA+ spec (or a Lean proof) and draws it. User-journey maps come
  from `create-verification-skill`. Journeys get plain diagrams; one TLA+ model covers coach assignment.

## Tooling constraints on the owner's machine

Java 1.8 (TLA+ needs 11+), no `mise`, no GitHub CLI. Bombadil ships no Windows binary, so it runs in CI.
