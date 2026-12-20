# aura-plan: typed, tested and deployed (2026-12-20)

Owner approved deploying `aura-plan` to the live Supabase project.

## What changed
- Input checks, the user prompt and output clean-up moved out of `aura-plan/index.ts` into
  `supabase/functions/_shared/auraPlan.ts`, which has no Deno imports so Vitest can test it.
  The 10 `any` are gone (`unknown` plus small `obj`/`list` readers). Same limits and rules as before.
  One deliberate difference: a `wheel` sent as an array is now ignored instead of read as `{0: .., 1: ..}`.
- `ai.ts`: for a rejected request (HTTP 400/404/422) the short failure reason now carries the
  provider's one-line explanation (`providerErrors.ts`, key-shaped text removed, max 120 chars).
  Auth errors still show only the status code.
- `ai.ts`: the NVIDIA retry now tries two *other* NVIDIA models (same key) instead of the same one again.

## What the live test found
Before the fix, every Aura AI call on the live site failed and users silently got the built-in
default content. Deploying the previous code (61c412c) gave the identical failure, so this was not
caused by the refactor. With the new reason text the cause was visible:

    nvidia: HTTP 400 (Function id '[removed]': DEGRADED function cannot be invoked)
    openrouter: HTTP 404 (This model is unavailable for free ...)

NVIDIA had marked `nemotron-3-ultra-550b` as degraded. Retrying the same model could never help.

## Live results after the fix (fresh guest user each run)
| Call | Result |
|---|---|
| no country | 400 `location.country is required` |
| no sign-in | 401 |
| themes, realistic goal (team lead in 12 months) | 200, 35-59 s, 3 themes, `realistic: true` |
| themes, "billionaire in 3 months, no savings" | 200, 45 s, `realistic: false` + concern + smaller first step |
| themes, "Premier League footballer at 45" | 200, 41 s, `realistic: false`, suggests veterans/walking football |
| themes, "10k race in 3 months" | 200, 33 s, `realistic: true` |
| questions | 200, 27-34 s, 5 tailored questions |
| findings | 200, 37 s, headline, summary, key findings, coach focus |

One run of the unrealistic-goal call returned Supabase 546 (worker limit) after 90 s while NVIDIA
was still recovering; the next three runs were all 200. If it recurs the app still shows defaults.

## Unit tests
`auraPlan.test.ts` (11) and `providerErrors.test.ts` (4), including property tests that feed random
JSON to every function. Mutation checks: dropping the "must explain why" rule for flagging a goal, and
keeping 0/negative wheel ratings, each made a test fail; restored, all pass.

## Still open
- OpenRouter's free Llama model was withdrawn; that backup always fails until its model name changes.
- Anthropic and Mistral keys are not valid (known; no paid keys by owner's choice).
