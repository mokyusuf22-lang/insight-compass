# Be:More — Product Requirements Document
**Version 1.2 | November 2026**

---

## 1. Product Overview

**Be:More** is a personal development service for adults with one goal they want to reach in the next few weeks or months. A user picks any goal (from a catalogue of 1,200+ or in their own words), tells Aura about their circumstances, confirms Aura's summary of their situation and gets a phased, location-aware pathway. A progress assessment partway through compares where they are with where they started. They can then continue independently or book a free discovery call with a professional coach. Optional deep-dive assessments sharpen the picture.

The six stages, with duration, commitment, what happens, what the user receives and format, are defined once in `src/lib/journey.ts` and shown on the home page, in Aura, on the dashboard and on the coaching page.

```
Stage 1 Goal selection: search_goals, or own words; optional measurable outcome
        ↓
Stage 2 About You: situation (country, experience, timeline, hours, confidence, format,
        commitments, obstacles) → life balance → working style → values → optional personal details
        ↓
Stage 3 Your Initial Insights: rule-based summary + strengths/constraints/barriers;
        aura-plan mode "themes" → 3 suggested priorities. User confirms, or edits answers / writes a correction
        ↓
Stage 4 Your Personal Pathway: aura-plan mode "plan" → 3 phases × 3–4 activities; user picks a pace and start date
  → personal_paths, reality_reports, path_recommendations, path_commitments written; profile flags set
        ↓
/welcome dashboard shows the pathway read-only
        ↓
Stage 5 Progress Assessment (/progress) → progress_assessments; sets personal_paths.total_progress
        ↓
Stage 6 (/my-coach): continue independently, or book a discovery call → request_coach() + prep answers sent as a message
```

AI outputs are cached in `aura_sessions.flow_data` keyed by their inputs, so reloads don't repeat AI calls. If AI is unavailable the flow falls back to generic themes and a general plan.

---

## 4. Feature Requirements

### 4.1 Aura Onboarding (`/aura`, stages 1–4)

| Step | What happens |
|---|---|
| Welcome | Who Be:More helps, how it works, what you receive, time needed, the six stages; first name and consent |
| 1 Goal selection | Debounced server search over the goal catalogue (typo-tolerant); "use my own words"; optional "how will you know you've got there?" with examples of measurable outcomes |
| 2 About You | Five parts: your situation (country required, town optional, experience, timeline, weekly hours, confidence 1–10, preferred format, other commitments, obstacles); life balance (6 areas, 1–5, Health can be "prefer not to say"); working style; values (up to 3); optional age range, gender, ethnic group and things to adapt for |
| 3 Your Initial Insights | Plain-English summary to confirm ("Yes, this reflects my situation") or correct ("I would like to change something": jump back to any section, or write a correction that is passed to the plan); strengths, constraints, likely barriers; 3 AI suggested priorities |
| 4 Your Personal Pathway | Steady or focused pace (one recommended); every phase with activities, where-to-do-it guidance, milestone and reflection point; when Stage 5 and 6 happen; start date and optional "why it matters" |

- Every step shows the stage's duration, commitment, outputs and format.
- Requires sign-in. Progress saves to localStorage immediately and to `aura_sessions.flow_data` (debounced, with a version number); resumable across devices. Drafts from the old 7-step flow are mapped onto the new steps.
- `current_step` runs 0–4 during the flow and is 8 once the pathway starts; a user who has started visiting `/aura` goes to `/welcome`. `/aura?new=1` starts a new goal.
- Gender and ethnic group are never sent to the AI and are only for fairness monitoring. Age range and things to adapt for are sent, if given.
- Location rules for AI plans: use the country's real official bodies and processes, say how to find local providers, never name private businesses, give costs only as rough local-currency ranges.

### 4.2 Dashboard (`/welcome`)

- Journey tracker across the six stages.
- **Stage 4:** the pathway, read-only: phases (first open), activities with instructions, where and cost, milestone and reflection point; progress bar set by the latest progress assessment.
- **Stage 5:** when to take the progress assessment (around the pathway's midpoint), or the last report's recommended next step.
- **Stage 6:** "Explore coaching", or "Message your coach" once connected.
- "How each stage works" panel, then **Go deeper**: the five deep-dive assessments, recommended ones first.
- Users without a pathway see "Continue with Aura".

### 4.2a Progress Assessment (`/progress`)

- Pathway done (0–100%), how far along with the goal, confidence, life balance, current obstacles, what helped, what was hardest.
- Report: then-and-now table against the Stage 2 answers, remaining gaps, recommended next step (continue independently, consider a coach, or set a new goal) with a link.
- Saved to `progress_assessments`; `personal_paths.total_progress` is set to the pathway-done answer.

### 4.3 Assessments

| Assessment | Table | Output |
|---|---|---|
| DISC | `disc_assessments` | `D/I/S/C` scores, `primaryStyle`, summary |
| Strengths | `strengths_assessments` | `ranked_strengths[]` |
| Value Map | `value_map_assessments` | `top_five`, `ranked_values` (value ids) |
| Wheel of Life | `wheel_of_life_assessments` | `scores` (8 domains, 0–10) |
| Blob Tree | `blob_tree_assessments` | `current_blob`, `desired_blob` |

All are free and support resume. Completion sets the matching profile flag; results pages link back to the dashboard.

### 4.4 Coaching (stage 6)

- **Before a coach is connected (`/my-coach`):** continue independently or work with a coach; why coaching may help and the support suggested from the user's obstacles and latest progress report; full coach profile (photo, qualifications and awarding bodies, experience, memberships, expertise, boundaries, formats, location, availability, safeguarding, insurance, authorised testimonials; empty fields hidden; set in `src/lib/coachProfile.ts`); what happens on the first call, cost and no obligation; coaching is not medical treatment, therapy or emergency support, with UK crisis numbers.
- **Discovery call booking:** about the call (purpose, 30 minutes, free, video) → privacy notice to accept → choose a time on the external scheduler (`VITE_DISCOVERY_CALL_URL`, Cal.com or Calendly, name/email/goal pre-filled; it sends the calendar invite and reschedule/cancel links) → preparation questionnaire → confirmation with joining instructions, rescheduling, preparation and a contact route for reasonable adjustments. Without a scheduler URL, the user gives preferred times instead. Submitting calls `request_coach()` and posts the answers to the coach as a message.
- **Matching:** `request_coach()` assigns the approved coach with the fewest active clients under their `max_clients`; if none has room, the user joins the `coach_requests` queue. "Message Sam" does the same without booking.
- **Admin (`/admin/coaching`):** queue of waiting clients, coach capacity (editable), active matches with reassign/end.
- **Coach portal (`/coach`):** client list with goal, location, pathway %, assessments done, live unread badges; client profile with the Aura brief, initial insights (and any correction), read-only pathway, latest progress assessment and assessments.
- **Messaging:** one thread per assignment (`coach_messages.assignment_id`), realtime, de-duplicated, read receipts marked by the recipient; unread badge in the header ("My coach").
- **Coach application:** `/become-a-coach` → admin approves in `/admin/coach-applications` (grants role + coach profile).

The skill path (`/path`, phase and task pages, "Ask Aura" per task, the coach path builder and the `generate-coaching` function) was removed in November 2026. Old `/path` links redirect to `/welcome`.

---

## 5. Data Model (key tables)

**`profiles`** — `user_id`, `email`, assessment flags (`disc_completed`, `strengths_completed`, `value_map_complete`, `wheel_of_life_complete`, `blob_tree_complete`), path flags (`path_committed`, `personal_path_generated`, `reality_report_generated`, `path_options_shown`). Legacy columns (`has_paid`, old-flow flags) remain but are unused.

**`goals`** — `id` (slug), `label`, `category`, `keywords`, `popularity`, generated `search` tsvector. Seeded from `supabase/seed/goals/*.json` via `npm run build:goals`.

**`aura_sessions`** — `name`, `challenge_text` (goal), `identified_themes`, `aura_summary`, `current_step`, `user_confirmed`, `flow_data` (full Aura state incl. location and cached plan).

**Coaching** — `coach_profiles` (+ `max_clients`), `coach_assignments` (unique coach/user, status active/paused/ended, `is_demo`), `coach_messages` (`assignment_id`, `sender_id`, `content`, `is_read`), `coach_applications`, `coach_requests` (queue).

**Paths** — `personal_paths`, `reality_reports`, `path_recommendations`, `path_commitments`.

Legacy tables kept for their data but no longer used by the app: `assessments`, `step1_assessments`, `mbti_assessments`, `career_strategies`, `weekly_execution_plans`.

---

## 6. Security & Access Control

- RLS on every table. Users read/write their own rows.
- Coaches read their active clients' rows via `is_coach_of(user_id)` (profiles, aura_sessions, assessments, reports, commitments) and can edit their paths.
- Admins read everything via `is_admin()`; admin actions go through security-definer RPCs (`admin_assign_coach`, `admin_end_assignment`, `admin_set_max_clients`, `admin_coaching_overview`).
- Route guards: `RequireRole` (signed-in; optionally `coach`/`admin`) on `/welcome`, `/progress`, `/coach*`, `/admin/*`.
- AI keys live only in edge-function secrets; `aura-plan` verifies the user's JWT.

---

## 7. AI Integration

**`aura-plan`** (POST, signed-in users only)
- `mode: "themes"` → `{ summary, themes: [{ area, confidence, why }] }` — Claude Haiku 4.5.
- `mode: "plan"` → `{ phases: [{ title, tasks: [{ title, description, where, instructions[], successCriteria, estimatedMinutes, costNote }] }] }` — Claude Sonnet 5, medium effort.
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
| Notifications | In-app only (unread badges); no email/push for messages, matches or path updates |
| Reality report | Templated from answers; deep-dive results don't update it yet |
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
| `/progress` | ProgressAssessment | Signed in |
| `/path/*` | Redirects to `/welcome` (skill path removed) | — |
| `/results` | Results | Signed in |
| `/account` | Account | Signed in |
| `/assessment/{disc,strengths,wheel-of-life,blob-tree,value-map}` (+ `/results`) | Deep-dive assessments | Signed in |
| `/my-coach` | MyCoach | Signed in |
| `/become-a-coach` | BecomeACoach | Signed in |
| `/coach`, `/coach/user/:userId`, `/coach/messages/:userId` | Coach portal | Coach or admin |
| `/admin/dashboard`, `/admin/coach-applications`, `/admin/coaching` | Admin | Admin |
