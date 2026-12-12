// The one Be:More coach every user is pointed to, and the discovery call they can book.
//
// FILL THIS IN BEFORE LAUNCH. Anything left empty is hidden, so nothing is shown that
// isn't true. Never invent qualifications or testimonials: only add testimonials you have
// written permission to use. The name/bio below is placeholder copy; check every claim.
//
// The coach's login account is marked in the database with coach_profiles.is_primary = true
// (see supabase/migrations/20261105120000_single_coach.sql).

export interface Qualification {
  /** e.g. "Level 7 Certificate in Executive Coaching" */
  name: string;
  /** Awarding body, e.g. "ILM" */
  body: string;
}

export interface Testimonial {
  quote: string;
  /** Role and place only, e.g. "Senior manager, London". Never a full name without consent. */
  attribution: string;
}

export interface CoachProfile {
  /** Full name as it should appear to clients. */
  name: string;
  /** Short role line under the name. */
  title: string;
  /** Current professional photo: put the file in src/assets and import it here. */
  photo: string | null;
  /** Two or three sentences: who they are. */
  bio: string;
  qualifications: Qualification[];
  /** One sentence on coaching experience, e.g. "Over 500 hours of one-to-one coaching since 2016." */
  experience: string;
  /** e.g. "Member, European Mentoring and Coaching Council (EMCC)" */
  memberships: string[];
  /** Areas of expertise, shown as bullets. */
  helpsWith: string[];
  /** What coaching with this coach does not cover. */
  boundaries: string[];
  /** How a coaching relationship works with them. */
  approach: string;
  /** e.g. ["Video call", "Phone", "In person in Leeds"] */
  formats: string[];
  /** Where in-person sessions happen, if offered. */
  location: string;
  /** When users can expect replies and sessions. */
  availability: string;
  /** e.g. "Enhanced DBS check, renewed annually". Leave empty if not applicable. */
  safeguarding: string;
  /** e.g. "Professional indemnity insurance with [insurer]". */
  insurance: string;
  testimonials: Testimonial[];
}

export const PRIMARY_COACH: CoachProfile = {
  name: 'Brian',
  title: 'Be:More Head Coach',
  photo: null,
  bio: 'Brian helps people turn “one day” goals into plans they actually finish, from career changes and fitness milestones to money goals, new skills and big life moves. Brian believes small, steady weekly steps beat big bursts of motivation.',
  qualifications: [],
  experience: '',
  memberships: [],
  helpsWith: [
    'Turning a vague goal into a clear finish line',
    'Building a weekly plan that fits around real life',
    'Getting unstuck when motivation or confidence dips',
    'Deciding what to do next as things change',
  ],
  boundaries: [
    'Coaching is not therapy, counselling or medical treatment, and doesn’t diagnose or treat any condition.',
    'Brian doesn’t give regulated financial, legal or medical advice. Where you need it, Brian will suggest the right professional.',
  ],
  approach: 'Coaching sessions focus on your goal: where you are, what’s getting in the way and what you’ll do next. Between sessions you can message Brian, and you decide your next steps together. It’s honest and practical, with no judgement.',
  formats: ['Video call', 'Messages in the app'],
  location: '',
  availability: 'Replies to messages within one working day, Monday to Friday.',
  safeguarding: '',
  insurance: '',
  testimonials: [],
};

/** Fields still missing from PRIMARY_COACH. Shown to developers only, as a reminder. */
export function missingCoachDetails(c: CoachProfile = PRIMARY_COACH): string[] {
  return [
    !c.photo && 'photo',
    c.qualifications.length === 0 && 'qualifications',
    !c.experience && 'experience',
    c.memberships.length === 0 && 'memberships',
    !c.insurance && 'insurance',
    c.testimonials.length === 0 && 'testimonials (only real, authorised ones)',
  ].filter(Boolean) as string[];
}

// ── Discovery call ──────────────────────────────────────────────────────────────
// Booking happens on an external scheduler (Cal.com or Calendly). It sends the calendar
// invite, reminders and reschedule/cancel links. Set VITE_DISCOVERY_CALL_URL to the
// event's public link, e.g. https://cal.com/your-name/discovery-call.
// Until it's set, the app offers to arrange a time by message instead.

export const DISCOVERY_CALL = {
  url: (import.meta.env.VITE_DISCOVERY_CALL_URL as string | undefined)?.trim() ?? '',
  minutes: 30,
  cost: 'Free',
  format: 'Video call',
  purpose: 'A relaxed conversation to talk through your goal and Aura’s findings, see whether coaching would help, and decide whether working together feels right.',
  agenda: [
    'You talk through your goal and what’s happened so far',
    'Brian asks a few questions about what support would help',
    'You hear how coaching would work, including any costs',
    'You decide in your own time. There’s no obligation to continue',
  ],
  cancellation: 'You can reschedule or cancel free of charge using the link in your confirmation email. Please give at least 24 hours’ notice if you can.',
  joining: 'Your confirmation email includes the video link. Join from a quiet place with a stable connection a couple of minutes early. Camera on or off, whatever is comfortable.',
};

/**
 * When the booking link is a Cal.com event, the details needed to show its calendar inside the page
 * (e.g. https://cal.com/name/30min → calLink "name/30min"). Null for other providers such as Calendly.
 */
export function discoveryCallEmbed(): { calLink: string } | null {
  if (!DISCOVERY_CALL.url) return null;
  try {
    const url = new URL(DISCOVERY_CALL.url);
    if (url.hostname !== 'cal.com' && url.hostname !== 'app.cal.com') return null;
    const calLink = url.pathname.replace(/^\/+|\/+$/g, '');
    return calLink ? { calLink } : null;
  } catch {
    return null;
  }
}

/** The scheduler link with the user's details pre-filled where the provider supports it. */
export function discoveryCallLink(details: { name?: string; email?: string; goal?: string }): string {
  if (!DISCOVERY_CALL.url) return '';
  let url: URL;
  try { url = new URL(DISCOVERY_CALL.url); } catch { return DISCOVERY_CALL.url; }
  const set = (k: string, v?: string) => { if (v?.trim()) url.searchParams.set(k, v.trim()); };
  set('name', details.name);
  set('email', details.email);
  if (url.hostname.includes('calendly.com')) set('a1', details.goal);
  else set('notes', details.goal ? `Goal: ${details.goal}` : '');
  return url.toString();
}
