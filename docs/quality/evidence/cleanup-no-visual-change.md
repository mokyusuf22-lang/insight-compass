# Clean-up with no visual change

## What was merged
| Duplicate | Before | After |
|---|---|---|
| Goal-category labels | Written out in `coachProfile.ts`, `CoachProfileEdit.tsx`, `CoachPublicProfile.tsx` | `src/lib/goalCategories.ts` (same words, character for character) |
| Coach loading | `getCoachDisplayName` (coaching.ts) **and** `fetchCoachByUserId` (coachDirectory.ts) hit the same row; the "Your coach → Brian" fallback was copied into `MyCoach` and `Welcome` | `fetchAssignedCoach` in coachDirectory.ts: one query, fallback in one place |
| Assessment save/load | 5 pages each built their own queries; the profile "done" flag names were spelled out in each page | `src/lib/assessmentStore.ts`; the 5 pages no longer import the Supabase client at all |

Each page keeps its own error handling and navigation, so behaviour differences that existed
(only DISC checks for an already-completed attempt; Strengths orders drafts by `updated_at`;
Wheel of Life ignores a failed lookup) are unchanged. Making them consistent would be a behaviour
change and is listed as a follow-up, not done here.

## Proof
- **Queries are unchanged:** `assessmentStore.test.ts` records every Supabase call through a fake client
  and checks the exact chain (`select('*')`, `eq('is_complete', false)`, `order(created_at desc)`,
  `limit(1)`, `maybeSingle()`), the insert, the update-by-id, and each table's profile flag.
- **Pixels are unchanged:** the commit before the clean-up (9b03268) and the clean-up were run side by
  side and screenshotted (Chromium, desktop 1366 px and mobile 390 px, full page):

  | Page | Desktop | Mobile |
  |---|---|---|
  | `/brian` (public coach page, live data) | byte-identical PNG | byte-identical PNG |
  | `/` landing | byte-identical PNG | byte-identical PNG |
  | `/auth` | byte-identical PNG | byte-identical PNG |

  Assessment pages were not screenshotted: opening one as a guest creates a row in the live
  database, which the brief rules out. The query tests above cover them. This should be repeated
  against the separate test Supabase project once it exists.
- `tsc` strict: 0 errors. Vitest: 45 passed. `vite build`: ok. ESLint: 15 → 14 (prefer-const fixed).
- Mutation check: swapping two entries in `COMPLETION_FLAG` fails `assessmentStore.test.ts`.

## Found while doing this (fixed separately, see next commit)
Coach matching was given the goals catalogue's detailed category ("Career Growth") but only knows
the four broad ones, so it treated every catalogue goal as "no category" and never filtered coaches.
