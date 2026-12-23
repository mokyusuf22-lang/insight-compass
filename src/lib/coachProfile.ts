// The primary (live) coach's profile copy, the sample "Coming soon" coaches, coach matching,
// and the discovery call booking link.
//
// FILL THIS IN BEFORE LAUNCH. Anything left empty is hidden, so nothing is shown that
// isn't true. Never invent qualifications or testimonials: only add testimonials you have
// written permission to use. The name/bio below is placeholder copy; check every claim.
//
// The coach's login account is marked in the database with coach_profiles.is_primary = true
// (see supabase/migrations/20261105120000_single_coach.sql).

import { categoryInSentence, goalKind } from './goalCategories';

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
  /** Stable id: the coach's web address (slug) for real coaches. */
  id: string;
  /** The coach's account id, for coaches loaded from the database. */
  userId?: string;
  /** Public page: bemorecoaching.com/<slug>. */
  slug?: string;
  /** Taking clients now. Coaches who aren't live are listed as "Coming soon" and can't be chosen. */
  live: boolean;
  /** Placeholder profile for UAT. Replace with a real coach (with their consent) before launch. */
  sample?: boolean;
  /** Goal categories they coach (personal, professional, social, spiritual). Empty = every kind of goal. */
  goalCategories: string[];
  /** Full name as it should appear to clients. */
  name: string;
  /** Short role line under the name. */
  title: string;
  /** Professional photo URL (uploaded by the coach on their profile page). Initials show if it's missing. */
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
  id: 'brian',
  live: true,
  goalCategories: ['personal', 'professional', 'social'],
  name: 'Brian Morris',
  slug: 'brian',
  title: 'Professional Coach & Mentor',
  photo: null,
  // From Brian's Association for Coaching profile (updated 06/07/2026). Contact details are deliberately left out.
  bio: 'Brian is an award-winning professional coach and mentor, named MBCC 2025 Role Model of the Year. He holds an ILM Level 5 coaching qualification (ICF aligned) and has over 120 hours of coaching experience. He led Deloitte UK’s largest D&I reverse mentoring programme and spent 15 years as a PTR/LTA professional tennis coach. His coachees have gone on to launch award-winning businesses and make successful career changes. Brian combines intelligent, personalised coaching with AI-powered insights to help people turn ambition into real, measurable progress. Outside coaching, he’s a former professional musician who plays bass in London bands and still coaches and plays tennis.',
  qualifications: [{ name: 'Level 5 coaching qualification, ICF aligned', body: 'ILM' }],
  experience: 'Over 120 hours of coaching, and 15 years as a PTR/LTA professional tennis coach.',
  memberships: ['Member, Association for Coaching', 'MBCC 2025 Role Model of the Year'],
  helpsWith: [
    'Career coaching and career changes',
    'Leadership and performance coaching',
    'Business coaching, including starting a business',
    'Personal coaching',
    'Diversity, equity and inclusion (DE&I) coaching',
    'Health and fitness coaching',
    'Relationship coaching',
    'AI-supported and mBIT coaching',
  ],
  boundaries: [
    'Coaching is not therapy, counselling or medical treatment, and doesn’t diagnose or treat any condition.',
    'Brian doesn’t give regulated financial, legal or medical advice. Where you need it, he’ll suggest the right professional.',
  ],
  approach: 'Brian’s approach is collaborative and goal-focused. Sessions look at where you are, what’s getting in the way and what you’ll do next, and between sessions you can message him. He’s keen to work with people from every background.',
  formats: ['Video call', 'In person in London and the Home Counties', 'Messages in the app'],
  location: 'London',
  availability: 'Replies to messages within one working day, Monday to Friday.',
  safeguarding: '',
  insurance: '',
  testimonials: [],
};

const SAMPLE_BOUNDARIES = [
  'Coaching is not therapy, counselling or medical treatment, and doesn’t diagnose or treat any condition.',
];

/**
 * SAMPLE profiles shown as "Coming soon" after the real coaches, so the list can be tested in UAT.
 * Real coaches come from the database (coach_profiles where is_listed) and edit their own profile.
 * Delete these before launch, or once real coaches are listed.
 */
export const SAMPLE_COACHES: CoachProfile[] = [
  {
    id: 'sarah', live: false, sample: true, goalCategories: ['professional'],
    name: 'Sarah', title: 'Career & Confidence Coach', photo: null,
    bio: 'Sarah works with people changing careers, going for promotion or returning to work, helping them get clear on what they want and confident in going after it.',
    qualifications: [], experience: '', memberships: [],
    helpsWith: ['Career changes and promotions', 'Interview and presentation confidence', 'Returning to work'],
    boundaries: SAMPLE_BOUNDARIES, approach: 'Practical sessions with clear actions between them.',
    formats: ['Video call', 'Messages in the app'], location: '', availability: 'Coming soon.',
    safeguarding: '', insurance: '', testimonials: [],
  },
  {
    id: 'daniel', live: false, sample: true, goalCategories: ['personal'],
    name: 'Daniel', title: 'Health & Habits Coach', photo: null,
    bio: 'Daniel helps people build fitness, sleep and healthy-eating habits that last, at a pace that fits real life.',
    qualifications: [], experience: '', memberships: [],
    helpsWith: ['Building exercise and healthy-eating habits', 'Training for an event', 'Sleep and energy routines'],
    boundaries: SAMPLE_BOUNDARIES, approach: 'Small weekly steps, with regular check-ins.',
    formats: ['Video call', 'In person'], location: 'London', availability: 'Coming soon.',
    safeguarding: '', insurance: '', testimonials: [],
  },
  {
    id: 'leila', live: false, sample: true, goalCategories: ['social', 'spiritual'],
    name: 'Leila', title: 'Relationships & Wellbeing Coach', photo: null,
    bio: 'Leila supports people working on friendships, family life, balance and a stronger sense of purpose.',
    qualifications: [], experience: '', memberships: [],
    helpsWith: ['Making and keeping friends', 'Work–life balance', 'Purpose, faith and values'],
    boundaries: SAMPLE_BOUNDARIES, approach: 'Reflective, unhurried sessions focused on what matters to you.',
    formats: ['Video call', 'Messages in the app'], location: '', availability: 'Coming soon.',
    safeguarding: '', insurance: '', testimonials: [],
  },
];

/** Used until the database list has loaded, or if it can't be loaded. */
export const COACHES: CoachProfile[] = [PRIMARY_COACH, ...SAMPLE_COACHES];

export const getCoach = (id: string | null | undefined, list: CoachProfile[] = COACHES) =>
  list.find((c) => c.id === id) ?? null;

/** What the client told Aura that decides which coaches suit them. */
export interface CoachRequirements {
  /** The goal's category: a catalogue one ("Career Growth") or a broad kind. Blank or "Your goal" for a custom goal. */
  category?: string | null;
  format?: 'online' | 'in_person' | 'hybrid' | null;
}

export interface CoachMatch {
  coach: CoachProfile;
  /** Plain reasons the coach suits this client, e.g. "Coaches career and work goals". */
  reasons: string[];
  /** Something the client asked for that this coach doesn't offer. */
  note: string;
}

/**
 * Coaches who meet the client's requirements: they coach this kind of goal (or every kind),
 * live coaches first, then the closest fit. A custom goal with no category matches everyone.
 */
export function matchCoaches(req: CoachRequirements, coaches: CoachProfile[] = COACHES): CoachMatch[] {
  const cat = goalKind(req.category);
  const inPerson = req.format === 'in_person' || req.format === 'hybrid';
  return coaches
    .filter((c) => !cat || c.goalCategories.length === 0 || c.goalCategories.includes(cat))
    .map((c) => {
      const offersInPerson = c.formats.some((f) => /in person/i.test(f));
      const reasons = [
        c.goalCategories.length === 0 ? 'Coaches every kind of goal'
          : cat ? `Coaches ${categoryInSentence(cat)} goals` : `Coaches ${c.goalCategories.map((g) => categoryInSentence(g) || g).join(' and ')} goals`,
        inPerson && offersInPerson ? `Meets in person${c.location ? ` in ${c.location}` : ''}` : 'Online sessions',
      ];
      const note = req.format === 'in_person' && !offersInPerson ? 'Online only' : '';
      const fit = (c.goalCategories.includes(cat) ? 2 : 0) + (inPerson && offersInPerson ? 1 : 0) - (note ? 1 : 0);
      return { coach: c, reasons, note, fit };
    })
    .sort((a, b) => Number(b.coach.live) - Number(a.coach.live) || b.fit - a.fit)
    .map(({ fit: _fit, ...m }) => m);
}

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
