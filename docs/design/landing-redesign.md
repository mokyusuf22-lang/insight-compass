# Landing page redesign (test version)

Branch `experiment/landing-redesign` only. Not merged, not deployed. Same words as the live page;
new order, layout and button styling. Screenshots: `docs/design/landing/` (old-* and new-*).

## Sources
- **UI UX Pro Max** (`--design-system "coaching personal development SaaS warm"`): pattern
  "Hero + Features + CTA", CTA in the hero *and* kept in reach (sticky) plus one at the bottom; spacious
  density, subtle motion; CTA text contrast at least 4.5:1; reduced-motion respected; 44 px touch targets.
  Its suggested blue palette and Plus Jakarta Sans were **not** used: the brand's sand/orange and
  Montserrat/Lato stay.
- **LukeW** (via the LukeW MCP):
  - Page hierarchy must answer *What is this? How do I use it? Why should I care?*, with the main
    action unmistakable — https://static.lukew.com/pageheirarchy_lukew_03192008.pdf
  - Gradual engagement: show what the service does and let people start before asking them to sign up
    (Twitter +29% sign-ups) — https://www.lukew.com/ff/1128, https://www.lukew.com/ff/1130

## What changed and why
| Change | Why |
|---|---|
| "Start free" buttons use `bm-orange-dark` | White on the old `--accent` orange was **2.48:1** (fails WCAG AA). Now **6.08:1** |
| "Start free" also in the header (desktop) and a sticky bar on mobile after the hero | One action always in reach (Pro Max sticky CTA) |
| A still picture of Aura's first question beside the hero photo | Shows what "Start free" opens ("How do I use it?"); step count and time read from `src/lib/journey.ts` |
| Three facts under the button: about 15–25 minutes, stop and come back, free discovery call with a coach | Removes the unknowns before clicking; text taken from `journey.ts` `PROPOSITION`, so it is true |
| "How it works" moved above the feature list, with its own "Start free"; header link to it | Answers "how do I use it?" before "what do I get?" |
| Footer: duplicate "Contact" removed; "How it works" now links to the section | Was a duplicate and a dead `#` link |
| Skip link, `<main>`, list markup, `aria-hidden` on decorative icons, 44–56 px buttons | Accessibility |

## Not changed, but needs the owner's decision
- **"Join" newsletter box does nothing** (no handler, no list). Kept because the brief was "same content".
  Recommend removing it or wiring it to the email provider.
- **"Contact" still links to `#`** — no contact address is set (`legal.ts` has `support@[your-domain]`).
- **Claims to check:** "Execution Tracking", "weekly action plans" and "track milestones" describe
  features the app does not have today (the journey ends with findings and a coach), and the badge says
  "AI Career Coaching" although goals can be about anything. Kept word for word; recommend rewording.
- The quote's source "Aggregated coaching and career transition data" is unverifiable.

## Checks
`tsc` strict 0 errors; ESLint clean for `Index.tsx`; checked at 1366 px and 390 px in Chromium.
Not yet measured: real click-through. To learn whether it works, run it as an A/B test or compare
"Start free" clicks per visit for a week each (GA is already wired, consent permitting).
