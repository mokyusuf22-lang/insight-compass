# Be:More — Product Requirements Document
**Version 1.3 | November 2026**

---

## 1. Product Overview

**Be:More** is a coaching service for adults with a goal. A user picks any goal (from a catalogue of 1,200+ or in their own words), helps Aura understand them, checks Aura's findings, optionally goes deeper (tailored questions or a recommended assessment), and gets full final findings with a recommendation to work with a coach. The journey ends with the coach: a free discovery call or a message. There is no pathway or plan.

The five steps, with who does each one (the client or Aura), duration, commitment, what happens, what the user receives and format, are defined once in `src/lib/journey.ts` and shown in Aura and on the dashboard. The home page is the original landing page.

```
Step 1 Your goal (client): search_goals, or own words; optional measurable outcome
        ↓
Step 2 Understanding You, the discovery assessment (client): situation (country, experience, timeline,
        hours, confidence, format, commitments, obstacles) → life balance → working style → values → optional personal details
        ↓
Step 3 Aura's findings (Aura): rule-based summary + strengths/constraints/barriers; aura-plan mode "themes"
        → 3 suggested priorities; rule-based high-level recommendation. User confirms, or edits answers / writes a correction
        ↓
Step 4 Go deeper, or go to a coach (client): one of
        - tailored questions: aura-plan mode "questions" → 5 questions, answered in the flow
        - the assessment Aura recommends (DISC, Strengths, Values map, Wheel of Life, Blob Tree), then back to Aura
        - skip, straight to the coach
        ↓
Step 5 Final findings (Aura): aura-plan mode "findings" (answers + tailored answers + assessment results)
        → headline, summary, key findings, what to work on with the coach, recommendation to work with the coach.
        User picks a coaching option: book a free discovery call, message the coach first, or "not right now"
  → reality_reports written (final findings); aura_sessions.current_step = 8; profile flag set
        ↓
END: /my-coach (?book=1 opens the booking) or /welcome
```

AI outputs are cached in `aura_sessions.flow_data` keyed by their inputs, so reloads don't repeat AI calls. If AI is unavailable the flow falls back to generic themes, general questions and rule-based findings, and offers a retry.

---

## 4. Feature Requirements

### 4.1 Aura (`/aura`, steps 1–5)

| Step | Who | What happens |
|---|---|---|
| Welcome | | Who Be:More helps, how it works, what you receive, time needed, the five steps; first name and consent |
| 1 Your goal | Client | Debounced server search over the goal catalogue (typo-tolerant); "use my own words"; optional "how will you know you've got there?" |
| 2 Understanding You | Client | The discovery assessment, in five parts: your situation (country required, town optional, experience, timeline, weekly hours, confidence 1–10, preferred format, other commitments, obstacles); life balance (6 areas, 1–5, Health can be "prefer not to say"); working style; values (up to 3); optional age range, gender, ethnic group and things to adapt for |
| 3 Aura's findings | Aura | Plain-English summary to confirm ("Yes, this reflects my situation") or correct ("I would like to change something": jump back to any section, or write a correction); strengths, constraints, likely barriers; 3 AI suggested priorities; a high-level recommendation |
| 4 Go deeper, or go to a coach | Client | Tailored questions (5, AI-written, each optional, at least one answer to continue); or the recommended assessment (opens the assessment; the dashboard sends them back to Aura afterwards; continue once any assessment is done); or skip |
| 5 Final findings | Aura | Headline, summary, key findings, what to work on with the coach, recommendation; compact coach card; options: book a free discovery call (recommended), message the coach first, not right now |

- Every step shows its duration, commitment, outputs and format.
- Requires sign-in. Progress saves to localStorage immediately and to `aura_sessions.flow_data` (debounced, version 4); resumable across devices. Drafts from older flows are mapped onto the new steps.
- `current_step` runs 0–5 during the flow and is 8 once finished; a finished user visiting `/aura` goes to `/welcome`. `/aura?new=1` starts a new goal.
- Gender and ethnic group are never sent to the AI and are only for fairness monitoring. Age range and things to adapt for are sent, if given.

### 4.2 Dashboard (`/welcome`)

- Journey tracker across the five steps, then "Your coach".
- Before Aura is finished: "Continue with Aura". If the user left Aura at step 4 to take an assessment, `/welcome` sends them straight back to `/aura`.
- After: the final findings, a "Your coach" card (book a discovery call or message; "Message" once connected), then **Go deeper**: the five deep-dive assessments, recommended ones first.

### 4.3 Assessments

| Assessment | Table | Output |
|---|---|---|
| DISC | `disc_assessments` | `D/I/S/C` scores, `primaryStyle`, summary |
| Strengths | `strengths_assessments` | `ranked_strengths[]` |
| Value Map | `value_map_assessments` | `top_five`, `ranked_values` (value ids) |
| Wheel of Life | `wheel_of_life_assessments` | `scores` (8 domains, 0–10) |
| Blob Tree | `blob_tree_assessments` | `current_blob`, `desired_blob` |

All are free and support resume. Completion sets the matching profile flag; results pages link back to the dashboard.

### 4.4 Coaching (the end of the journey)

- **Before a coach is connected (`/my-coach`):** book a discovery call; why coaching may help and what to work on together (from the final findings, or the user's obstacles); full coach profile (photo, qualifications and awarding bodies, experience, memberships, expertise, boundaries, formats, location, availability, safeguarding, insurance, authorised testimonials; empty fields hidden; set in `src/lib/coachProfile.ts`); what happens on the first call, cost and no obligation; coaching is not medical treatment, therapy or emergency support, with UK crisis numbers. `?book=1` opens the booking straight away.
- **Discovery call booking:** about the call (purpose, 30 minutes, free, video) → privacy notice to accept → choose a time on the external scheduler (`VITE_DISCOVERY_CALL_URL`, Cal.com or Calendly, name/email/goal pre-filled; it sends the calendar invite and reschedule/cancel links) → preparation questionnaire → confirmation with joining instructions, rescheduling, preparation and a contact route for reasonable adjustments. Without a scheduler URL, the user gives preferred times instead. Submitting calls `request_coach()` and posts the answers to the coach as a message.
- **Matching:** `request_coach()` assigns the approved coach with the fewest active clients under their `max_clients`; if none has room, the user joins the `coach_requests` queue. "Message Sam" does the same without booking.
- **Admin (`/admin/coaching`):** queue of waiting clients, coach capacity (editable), active matches with reassign/end.
- **Coach portal (`/coach`):** client list with goal, location, whether their findings are ready, assessments done, live unread badges; client profile with the Aura brief, final findings (key findings, what to work on, recommendation, tailored question answers, any correction) and assessments.
- **Messaging:** one thread per assignment (`coach_messages.assignment_id`), realtime, de-duplicated, read receipts marked by the recipient; unread badge in the header ("My coach").
- **Coach application:** `/become-a-coach` → admin approves in `/admin/coach-applications` (grants role + coach profile).

Removed in November 2026: the skill path (`/path`, phase and task pages, "Ask Aura" per task, the coach path builder, the `generate-coaching` function), then the personal pathway, the progress assessment (`/progress`) and the `plan` AI mode. Old `/path` and `/progress` links redirect to `/welcome`. The `personal_paths`, `path_recommendations`, `path_commitments` and `progress_assessments` tables are kept for existing data but no longer written.

---

## 5. Data Model (key tables)

**`profiles`** — `user_id`, `email`, assessment flags (`disc_completed`, `strengths_completed`, `value_map_complete`, `wheel_of_life_complete`, `blob_tree_complete`), path flags (`path_committed`, `personal_path_generated`, `reality_report_generated`, `path_options_shown`). Legacy columns (`has_paid`, old-flow flags) remain but are unused.

**`goals`** — `id` (slug), `label`, `category`, `keywords`, `popularity`, generated `search` tsvector. Seeded from `supabase/seed/goals/*.json` via `npm run build:goals`.

**`aura_sessions`** — `name`, `challenge_text` (goal), `identified_themes`, `aura_summary`, `current_step`, `user_confirmed`, `flow_data` (full Aura state incl. location, tailored questions and answers, and cached findings).

**Coaching** — `coach_profiles` (+ `max_clients`), `coach_assignments` (unique coach/user, status active/paused/ended, `is_demo`), `coach_messages` (`assignment_id`, `sender_id`, `content`, `is_read`), `coach_applications`, `coach_requests` (queue).

**Findings** — `reality_reports.generated_summary` holds the final findings as JSON (headline, summary, key_findings, coach_focus, recommendation, tailored, correction).

Legacy tables kept for their data but no longer used by the app: `personal_paths`, `path_recommendations`, `path_commitments`, `progress_assessments`, `assessments`, `step1_assessments`, `mbti_assessments`, `career_strategies`, `weekly_execution_plans`.

---

## 6. Security & Access Control

- RLS on every table. Users read/write their own rows.
- Coaches read their active clients' rows via `is_coach_of(user_id)` (profiles, aura_sessions, assessments, reports, commitments) and can edit their paths.
- Admins read everything via `is_admin()`; admin actions go through security-definer RPCs (`admin_assign_coach`, `admin_end_assignment`, `admin_set_max_clients`, `admin_coaching_overview`).
- Route guards: `RequireRole` (signed-in; optionally `coach`/`admin`) on `/welcome`, `/coach*`, `/admin/*`.
- AI keys live only in edge-function secrets; `aura-plan` verifies the user's JWT.

---

## 7. AI Integration

**`aura-plan`** (POST, signed-in users only)
- `mode: "themes"` → `{ summary, themes: [{ area, confidence, why }] }`: Claude Haiku 5.5 (step 3).
- `mode: "questions"` → `{ questions: string[] }`, 5 tailored questions: Claude Haiku 5.5 (step 4). Counts against the `qa` daily quota.
- `mode: "findings"` → `{ headline, summary, keyFindings[], coachFocus[], recommendation }`: Claude Sonnet 5.5 (step 5). Counts against the `plan` daily quota.
- Any call falls back once to Claude Haiku 5.5.
- Structured outputs (JSON schema) plus server-side clean-up; refusals and errors return a status the app falls back from.


---

## 8. Payments

None. All features are free. (Stripe checkout, subscriptions and the Strengths paywall were removed in September 2026; Stripe secrets on the Supabase project were left untouched.)

---

## 9. Key UX Decisions

| Decision | Rationale |
|---|---|
| Goal first, assessments later | Users get a plan in ~5 minutes; deep-dives are optional refinement |
| Server-side goal search | 1,200+ goals without shipping them all to the browser; typo-tolerant |
| Location-aware tasks without naming businesses | Useful ("where do I book lessons?") without stale or invented listings |
| AI results cached by inputs | No repeat AI calls on reload or Back |
| Auto-matching with an admin queue | Clients get a coach immediately when capacity exists |
| One thread per assignment | Reassigning a coach starts a fresh conversation; history is kept |

---

## 10. Known Gaps & Future Work

| Area | Gap |
|---|---|
| Notifications | In-app only (unread badges); no email/push for messages or matches |
| Migration history | The live database has no recorded migration history; apply new migrations with `supabase db query --linked -f <file>` (not `db push`) |
| Analytics | No event tracking |
| i18n | Copy is English-only |

---

## 11. Route Index

| Route | Page | Access |
|---|---|---|
| `/` | Index (landing) | Public |
| `/auth` | Auth | Public |
| `/aura` (`/aura/*` → `/aura`) | AuraFlow | Signed in |
| `/welcome` | Welcome (dashboard) | Signed in |
| `/progress`, `/path/*` | Redirect to `/welcome` (removed) | — |
| `/results` | Results | Signed in |
| `/account` | Account | Signed in |
| `/assessment/{disc,strengths,wheel-of-life,blob-tree,value-map}` (+ `/results`) | Deep-dive assessments | Signed in |
| `/my-coach` | MyCoach | Signed in |
| `/become-a-coach` | BecomeACoach | Signed in |
| `/coach`, `/coach/user/:userId`, `/coach/messages/:userId` | Coach portal | Coach or admin |
| `/admin/dashboard`, `/admin/coach-applications`, `/admin/coaching` | Admin | Admin |
