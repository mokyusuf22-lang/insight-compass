# Mutation checks

A test that has never failed proves nothing. Each mutation below was applied to the real code, the unit
suite was run (`npm run test:unit`), and the file was restored. Run on 20 Dec 2026.

| Mutation | Caught by | Result |
| --- | --- | --- |
| `toSlug` trims hyphens before cutting to 40 characters (the code as it was on `main`) | `coachSlug.test.ts`: "long names with hyphens near the limit still save" and the property "an address the app accepts is one the database accepts" | 2 failed / 14 passed |
| AI prompt coach name changed to "Bryan" | `coachProfile.test.ts`: "the AI prompts use the same coach name as the app" | 1 failed / 15 passed |
| Reserved word `aura` removed from the app's list | `coachSlug.test.ts`: "uses the same reserved words and pattern as the database" | 1 failed / 15 passed |
| Draft migration spreads the saved `personal` value again | `auraFlow.test.ts`: "turns any saved draft into a usable state" (counterexample `{"personal":[0]}`) | 1 failed / 15 passed |
| `matchCoaches` stops sorting live coaches first | `coachProfile.test.ts`: "puts every live coach before every coach who is not live" | 1 failed / 15 passed |

After restoring: 16 passed / 16.

## Bugs found on `main`

1. **Coach web address could fail to save.** `toSlug` trimmed hyphens and then cut to 40 characters, so a
   long name could produce an address ending in `-`, which the database constraint rejects. Fixed by cutting
   first (`src/lib/coachSlug.ts`).
2. **Corrupt Aura drafts leaked junk into the restored state.** `migrateFlowState` spread whatever was saved
   under `personal`. Fixed by keeping only the known text fields.
