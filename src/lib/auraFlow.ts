// Aura onboarding flow: state shape, answer options, findings and recommendations.
// Goals come from the `goals` catalogue (search_goals RPC). Suggested priorities, tailored
// questions and the final findings come from the `aura-plan` edge function; if that is
// unavailable, the rule-based versions below keep the flow working.
//
// Journey (see src/lib/journey.ts), all in one sitting at /aura:
// 1 Your goal → 2 Understanding You → 3 Aura's findings → 4 Go deeper or go to a coach →
// 5 Final findings and coaching options. There is no pathway.

export type Theme = [area: string, confidence: number, why: string];

export interface PlanTask {
  title: string;
  description: string;
  /** Where/how to do this in the user's location. Empty when location doesn't matter. */
  where: string;
  instructions: string[];
  successCriteria: string;
  estimatedMinutes: number;
  /** Rough local-currency cost range, or empty. */
  costNote: string;
}

export interface PlanPhase { title: string; tasks: PlanTask[] }

/** A catalogue goal as picked by the user ('custom' means "use my own words"). */
export interface GoalRef { id: string; label: string; category: string }

export interface UserLocation { countryCode: string; country: string; city: string }

export interface Goal {
  id: string;
  cat: string;
  label: string;
  themes: Theme[];
  phases: PlanPhase[];
}

export type WorkingStyle = 'D' | 'I' | 'S' | 'C';
export type DeliveryFormat = 'online' | 'in_person' | 'hybrid';

/** Optional personal details. Never required; gender and ethnicity are never sent to the AI. */
export interface Personal {
  ageRange: string;
  gender: string;
  genderSelf: string;
  ethnicity: string;
  accessNeeds: string;
}

export interface AuraFlowState {
  /** 0 welcome, 1 goal, 2 understanding you, 3 findings, 4 go deeper, 5 final findings. */
  step: number;
  maxStep: number;
  name: string;
  q: string;
  goal: GoalRef | null;
  /** Optional: what "done" looks like, in the user's words. */
  successMeasure: string;
  // ── About you, part 1: your situation
  level: number | null;
  timeline: number | null;
  hours: number | null;
  confidence: number | null;
  commitments: string[];
  format: DeliveryFormat | null;
  obstacles: string[];
  location: UserLocation | null;
  // ── About you, parts 2–4
  /** 1–5 per area; 0 = not answered, -1 = prefer not to say. */
  wheel: Record<string, number>;
  style: WorkingStyle | null;
  values: string[];
  // ── About you, part 5 (optional)
  personal: Personal;
  /** Which About you part is on screen (0–4). */
  aboutIdx: number;
  /** AI priorities and the inputs they were generated from (so a reload doesn't re-spend). */
  aiThemes: Theme[] | null;
  /** Aura's AI-written summary of the person's situation, from the same request as aiThemes. */
  aiSummary: string | null;
  themesKey: string | null;
  /** Aura's check of whether the goal is realistic and safe, from the same request as aiThemes. */
  goalCheck: GoalCheck | null;
  /** themesKey of the goal check the person chose to keep their goal for anyway. */
  goalCheckKept: string | null;
  /** Findings: did the summary reflect their situation? */
  accurate: 'yes' | 'no' | null;
  /** Anything Aura got wrong or missed, in their words. Passed to the final findings. */
  correction: string;
  // ── Step 4: go deeper or go to a coach
  deeper: DeeperChoice | null;
  /** AI tailored questions and the inputs they were generated from. */
  tailored: { key: string; questions: string[] } | null;
  /** Answers to the tailored questions, same order. Blank = skipped. */
  tailoredAnswers: string[];
  // ── Step 5: final findings
  findings: { key: string; data: FinalFindings } | null;
}

/** Aura's view on whether the goal is realistic. Only shown when realistic is false. */
export interface GoalCheck {
  realistic: boolean;
  /** What worries Aura, in 1-2 sentences. */
  concern: string;
  /** A refined, realistic version of the goal. */
  suggestion: string;
}

/** Step 4: answer tailored questions, take a recommended assessment, or go straight to a coach. */
export type DeeperChoice = 'questions' | 'assessment' | 'coach';

export interface FinalFindings {
  headline: string;
  summary: string;
  keyFindings: string[];
  /** What to work on with a coach. */
  coachFocus: string[];
  recommendation: string;
}

export const WHEEL_DOMAINS = ['Health', 'Work or study', 'Money', 'Relationships', 'Fun & rest', 'Growth'];
/** Life-balance areas the user may decline to rate. */
export const SENSITIVE_WHEEL = new Set(['Health']);
export const WHEEL_SKIPPED = -1;

export const emptyPersonal = (): Personal => ({ ageRange: '', gender: '', genderSelf: '', ethnicity: '', accessNeeds: '' });

export function freshFlowState(name = ''): AuraFlowState {
  return {
    step: 0, maxStep: 0, name, q: '', goal: null, successMeasure: '',
    level: null, timeline: null, hours: null, confidence: null, commitments: [], format: null,
    obstacles: [], location: null,
    wheel: Object.fromEntries(WHEEL_DOMAINS.map((d) => [d, 0])),
    style: null, values: [],
    personal: emptyPersonal(),
    aboutIdx: 0,
    aiThemes: null, aiSummary: null, themesKey: null, goalCheck: null, goalCheckKept: null,
    accurate: null, correction: '',
    deeper: null, tailored: null, tailoredAnswers: [], findings: null,
  };
}

/**
 * Brings a saved draft up to the current shape. Drafts from the earlier 7-step flow
 * (goal, about, aura, check-ins, insights, paths, commit) and the pathway flow (v3)
 * are mapped onto the current steps.
 */
export function migrateFlowState(raw: unknown, name = ''): AuraFlowState {
  const base = freshFlowState(name);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const s = { ...base, ...raw } as AuraFlowState & { checkIdx?: number; v?: number };
  if (s.v !== 3 && s.v !== FLOW_VERSION) {
    const old = Number(s.step) || 0;
    s.step = old >= 5 ? 3 : old >= 2 ? 2 : old;
    s.maxStep = Math.min(Number(s.maxStep) || 0, s.step);
    s.aboutIdx = old === 4 ? Math.min((s.checkIdx ?? 0) + 1, 3) : 0;
  }
  // The v3 pathway step (4) is now "go deeper or go to a coach", so it maps across as-is.
  for (const k of ['plan', 'pathIdx', 'start', 'pledge']) delete (s as unknown as Record<string, unknown>)[k];
  s.deeper = s.deeper === 'questions' || s.deeper === 'assessment' || s.deeper === 'coach' ? s.deeper : null;
  s.tailored = s.tailored && Array.isArray(s.tailored.questions) ? s.tailored : null;
  s.tailoredAnswers = Array.isArray(s.tailoredAnswers) ? s.tailoredAnswers.map(String) : [];
  s.findings = s.findings && s.findings.data ? s.findings : null;
  if (s.step > LAST_FLOW_STEP) s.step = LAST_FLOW_STEP;
  const savedPersonal = (s.personal && typeof s.personal === 'object' ? s.personal : {}) as Record<string, unknown>;
  s.personal = Object.fromEntries(Object.entries(emptyPersonal()).map(([k, empty]) => {
    const v = savedPersonal[k];
    return [k, typeof v === 'string' ? v : empty];
  })) as unknown as Personal;
  s.commitments = Array.isArray(s.commitments) ? s.commitments : [];
  s.successMeasure = typeof s.successMeasure === 'string' ? s.successMeasure : '';
  s.correction = typeof s.correction === 'string' ? s.correction : '';
  s.aiSummary = typeof s.aiSummary === 'string' && s.aiSummary.trim() ? s.aiSummary : null;
  s.goalCheck = s.goalCheck && typeof s.goalCheck.concern === 'string' ? s.goalCheck : null;
  s.goalCheckKept = typeof s.goalCheckKept === 'string' ? s.goalCheckKept : null;
  // Older drafts never asked about confidence or format: send them back to answer those.
  if (s.step > 2 && !aboutPartDone(s, 0)) {
    s.step = 2;
    s.maxStep = 2;
    s.aboutIdx = 0;
  }
  delete s.checkIdx;
  delete s.v;
  return s;
}

/** Last step of the flow: final findings and coaching options. */
export const LAST_FLOW_STEP = 5;

/** aura_sessions.current_step once the user has finished Aura (kept at 8 for older sessions). */
export const AURA_DONE_STEP = 8;

/** Stored alongside the flow state so migrateFlowState can tell new drafts from old ones. */
export const FLOW_VERSION = 4;

// ── Generic fallbacks (used until/unless the AI answers) ─────
const genericThemes = (label: string): Theme[] => [
  ['A clear finish line', 80, `Turning “${label}” into something you can measure and tick off.`],
  ['Consistent action', 72, 'Small weekly steps you can keep up when life gets busy.'],
  ['Support and accountability', 60, 'Regular check-ins, with yourself or someone you trust, make follow-through far more likely.'],
];

const task = (title: string, description = '', where = ''): PlanTask => ({
  title, description, where, instructions: [], successCriteria: '', estimatedMinutes: 30, costNote: '',
});

const genericPhases = (): PlanPhase[] => [
  { title: 'Define', tasks: [
    task('Write down what “done” looks like', 'Describe the finish line in one or two sentences so you know when you’ve made it.'),
    task('Break it into three milestones', 'Pick three checkpoints between today and your goal.'),
    task('Block weekly time in your calendar', 'Protect the hours you said you can give it.'),
  ] },
  { title: 'Build', tasks: [
    task('Complete milestone one'),
    task('Tell someone you trust about your goal', 'Saying it out loud to a friend, colleague or family member makes you more likely to follow through.'),
    task('Review what is slowing you down'),
  ] },
  { title: 'Finish', tasks: [
    task('Complete milestones two and three'),
    task('Celebrate and reflect'),
    task('Decide what comes next'),
  ] },
];

const cap = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t);
/** Lower-case the first letter unless it looks like an acronym ("ACCA exam"). */
const lcFirst = (t: string) => {
  if (!t) return t;
  if (t.length > 1 && t[1] === t[1].toUpperCase() && t[1] !== t[1].toLowerCase()) return t;
  return t[0].toLowerCase() + t.slice(1);
};
export const joinList = (a: string[]) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

export interface ResolvedGoal {
  has: boolean;
  goal: Goal | null;
  title: string;
  lower: string;
}

export function resolveGoal(s: AuraFlowState): ResolvedGoal {
  const custom = s.goal?.id === 'custom';
  const label = custom ? s.q.trim() : s.goal?.label ?? '';
  if (!s.goal || !label) return { has: false, goal: null, title: '', lower: '' };
  const title = cap(label);
  return {
    has: true,
    title,
    lower: lcFirst(label),
    goal: {
      id: s.goal.id,
      cat: custom ? 'Your goal' : s.goal.category,
      label: title,
      themes: s.aiThemes?.length ? s.aiThemes : genericThemes(title),
      phases: genericPhases(),
    },
  };
}

// ── Stage 1 helpers ─────────────────────────────────────────
/** Examples of measurable outcomes, shown under the goal picker. */
export const OUTCOME_EXAMPLES = [
  'Give a ten-minute talk at work without notes',
  'Pass my practical driving test',
  'Run 5k without stopping',
  'Save £1,000 for a deposit',
  'Hold a 15-minute conversation in Spanish',
];

// ── Stage 2 options ─────────────────────────────────────────
export const LEVELS = [{ v: 1, label: 'Complete beginner' }, { v: 2, label: 'Tried it before' }, { v: 3, label: 'Part-way there' }, { v: 4, label: 'Nearly there' }];
export const TIMELINES = [{ v: 4, label: '1 month' }, { v: 12, label: '3 months' }, { v: 26, label: '6 months' }, { v: 52, label: '1 year' }];
export const HOURS = [{ v: 2, label: '1–2 hours' }, { v: 4, label: '3–5 hours' }, { v: 8, label: '6–10 hours' }, { v: 12, label: '10+ hours' }];
export const OBSTACLES = ['Time', 'Confidence', 'Motivation', 'Money', 'Know-how', 'Energy'];
export const COMMITMENTS = [
  'Full-time work', 'Part-time work', 'Shift or irregular hours', 'Studying',
  'Looking after children', 'Caring for someone', 'Running a business', 'Volunteering',
];
export const FORMATS: { k: DeliveryFormat; label: string; desc: string }[] = [
  { k: 'online', label: 'Online', desc: 'Activities I can do from home or on my phone' },
  { k: 'in_person', label: 'In person', desc: 'Classes, groups or practice out in the world' },
  { k: 'hybrid', label: 'A mix of both', desc: 'Mostly online, with some in-person activities' },
];
export const AGE_RANGES = ['16–24', '25–34', '35–44', '45–54', '55–64', '65 or over', 'Prefer not to say'];
export const GENDERS = ['Woman', 'Man', 'Non-binary', 'I’d like to describe myself', 'Prefer not to say'];
/** Broad groups, based on the UK census (ONS 2021). */
export const ETHNICITIES = [
  'Asian or Asian British',
  'Black, Black British, Caribbean or African',
  'Mixed or multiple ethnic groups',
  'White',
  'Another ethnic group',
  'Prefer not to say',
];

export const optionLabel = (arr: { v: number; label: string }[], v: number | null | undefined) => arr.find((x) => x.v === v)?.label ?? '';
const LEVEL_PHRASE: Record<number, string> = {
  1: 'starting from scratch',
  2: 'have some previous experience',
  3: 'already part-way there',
  4: 'close to the finish line',
};
export const locationLabel = (loc: UserLocation | null) => (loc ? [loc.city, loc.country].filter(Boolean).join(', ') : '');
export const formatLabel = (f: DeliveryFormat | null) => FORMATS.find((x) => x.k === f)?.label ?? '';

export const STYLES: { k: WorkingStyle; name: string; desc: string }[] = [
  { k: 'D', name: 'Driver', desc: 'I like to move fast, decide quickly and see results.' },
  { k: 'I', name: 'Connector', desc: 'I get my energy from people and sharing the journey.' },
  { k: 'S', name: 'Steady', desc: 'Once a routine clicks, I stick with it. I like a rhythm.' },
  { k: 'C', name: 'Planner', desc: 'I want the detail, a clear plan and to get it right.' },
];
const STYLE_INFO: Record<WorkingStyle, [name: string, strength: string, need: string]> = {
  D: ['Driver', 'You build momentum quickly', 'short, measurable weekly targets'],
  I: ['Connector', 'You find support easily', 'sharing progress and practising with other people'],
  S: ['Steady', 'You stick with things once they are routine', 'a fixed weekly rhythm rather than bursts of effort'],
  C: ['Planner', 'You prepare well', 'a clear plan with checkpoints'],
};
export const VALUES = ['Freedom', 'Growth', 'Health', 'Family', 'Achievement', 'Adventure', 'Security', 'Creativity', 'Recognition'];

export const ABOUT_PARTS = ['Your situation', 'Life balance', 'How you work', 'What drives you', 'About you (optional)'];

export function aboutPartDone(s: AuraFlowState, i: number): boolean {
  switch (i) {
    case 0: return !!(s.location?.countryCode && s.level && s.timeline && s.hours && s.confidence && s.format);
    case 1: return Object.values(s.wheel).every((v) => v !== 0);
    case 2: return !!s.style;
    case 3: return s.values.length > 0;
    default: return true;
  }
}

/** Rated life-balance areas only (skipped and unanswered areas left out). */
export const ratedWheel = (wheel: Record<string, number>) =>
  Object.fromEntries(Object.entries(wheel ?? {}).filter(([, v]) => v > 0));

// ── Step 3: Aura's findings ──────────────────────────
const PRIORITY: Record<string, string> = {
  Time: 'uses short, scheduled sessions',
  Confidence: 'builds in early wins and supportive feedback',
  Motivation: 'includes a weekly check-in to keep you going',
  Money: 'puts free and low-cost options first',
  'Know-how': 'starts with the fundamentals',
  Energy: 'builds in rest and recovery',
};
const BARRIER: Record<string, string> = {
  Time: 'Finding the time, especially in busy weeks',
  Confidence: 'Self-doubt, particularly when things feel new',
  Motivation: 'Motivation dipping once the novelty wears off',
  Money: 'The cost of courses, kit or fees',
  'Know-how': 'Not knowing where to start or what good looks like',
  Energy: 'Running low on energy after everything else',
};

function commitmentPhrase(c: string[]): string {
  const work = c.some((x) => /work|business|shift/i.test(x));
  const family = c.some((x) => /children|caring/i.test(x));
  const study = c.includes('Studying');
  const parts = [work && 'work', family && 'family or caring', study && 'study'].filter(Boolean) as string[];
  return parts.length ? `${cap(joinList(parts))} commitments` : '';
}

export interface Insights {
  /** The plain-English summary the user confirms or corrects. */
  summary: string;
  strengths: string[];
  constraints: string[];
  barriers: string[];
  priorities: Theme[];
  /** High-level recommendation shown with the findings. */
  recommendation: string;
}

export function buildInsights(s: AuraFlowState, m: ResolvedGoal): Insights {
  const name = s.name.trim();
  const hours = optionLabel(HOURS, s.hours) || '3–5 hours';
  const timeline = optionLabel(TIMELINES, s.timeline) || '3 months';
  const style = s.style ? STYLE_INFO[s.style] : null;
  const commit = commitmentPhrase(s.commitments);
  const where = locationLabel(s.location);

  const support = [
    ...s.obstacles.map((o) => PRIORITY[o]).filter(Boolean),
    (s.level ?? 1) <= 2 && 'increases the difficulty gradually',
    style && `gives you ${style[2]}`,
    s.format === 'in_person' && 'includes practice out in the world',
    s.format === 'hybrid' && 'mixes online activities with some in person',
  ].filter(Boolean) as string[];

  const summary = [
    `${name ? `${name}, you` : 'You'} would like to ${m.lower} over the next ${timeline}${where ? `, based in ${where}` : ''}.`,
    s.successMeasure.trim() && `You’ll know you’ve got there when: ${s.successMeasure.trim().replace(/\.$/, '')}.`,
    `You are ${LEVEL_PHRASE[s.level ?? 1]} and can commit about ${hours} each week.`,
    commit && `${commit} mean the plan needs to be focused, practical and manageable.`,
    s.obstacles.length > 0 && `You told us ${joinList(s.obstacles.map((o) => o.toLowerCase()))} can get in the way.`,
    support.length > 0 && `The right support for you ${joinList(support.slice(0, 3))}.`,
  ].filter(Boolean).join(' ');

  const rated = ratedWheel(s.wheel);
  const sorted = Object.keys(rated).sort((a, b) => rated[b] - rated[a]);
  const strengths = [
    style && `${style[1]} (${style[0]}).`,
    sorted[0] && rated[sorted[0]] >= 4 && `${sorted[0]} is going well for you (${rated[sorted[0]]}/5).`,
    (s.level ?? 1) >= 2 && `You’re not starting from zero: you’ve ${s.level === 2 ? 'tried this before' : 'already made progress'}.`,
    (s.confidence ?? 0) >= 7 && `You feel fairly confident about reaching this goal (${s.confidence}/10).`,
    s.values.length > 0 && `You know what drives you: ${joinList(s.values.map((v) => v.toLowerCase()))}.`,
  ].filter(Boolean) as string[];

  const low = sorted.filter((d) => rated[d] <= 2);
  const constraints = [
    `About ${hours} a week over ${timeline}.`,
    commit && `${commit}.`,
    low.length > 0 && `${joinList(low)} ${low.length > 1 ? 'are' : 'is'} under pressure right now, so any support shouldn’t add to it.`,
    s.personal.accessNeeds.trim() && 'You’ve told us about something to adapt for, and any support should take it into account.',
  ].filter(Boolean) as string[];

  const barriers = [
    ...s.obstacles.map((o) => BARRIER[o]).filter(Boolean),
    (s.confidence ?? 10) <= 4 && !s.obstacles.includes('Confidence') && `Your confidence is low right now (${s.confidence}/10).`,
  ].filter(Boolean) as string[];
  if (barriers.length === 0) barriers.push('Nothing major flagged. The usual risk is life getting busy and the goal slipping down the list.');

  return { summary: s.aiSummary || summary, strengths, constraints, barriers, priorities: m.goal?.themes ?? [], recommendation: highLevelRecommendation(s) };
}

/** Step 3's high-level recommendation: what would help most, before going deeper. */
export function highLevelRecommendation(s: AuraFlowState): string {
  const o = s.obstacles;
  if ((s.confidence ?? 10) <= 4 || o.includes('Confidence') || o.includes('Motivation')) {
    return 'Your goal is realistic, and what will make the difference is support and accountability rather than more information. Working with a coach is likely to help most.';
  }
  if (o.includes('Know-how') || (s.level ?? 1) <= 1) {
    return 'You’re near the start, so knowing where to begin and what good looks like matters most. A coach can help you set the first steps and avoid common mistakes.';
  }
  if (o.includes('Time') || o.includes('Energy') || s.commitments.length >= 2) {
    return 'Your goal has to fit around a lot already. A coach can help you prioritise, so what you do each week is realistic and keeps you moving.';
  }
  return 'You’re in a good position to make progress. A coach can help you turn that into steady progress and keep you accountable.';
}

/** Short version saved to aura_sessions.aura_summary (read by coaches). */
export const auraSummary = (s: AuraFlowState, m: ResolvedGoal) => (m.has ? buildInsights(s, m).summary : '');

// ── aura-plan request payloads and cache keys ───────────────
/** Everything Aura plans from. Gender and ethnicity are deliberately left out. */
export function themesRequest(s: AuraFlowState, m: ResolvedGoal) {
  const style = STYLES.find((x) => x.k === s.style);
  return {
    goal: { label: m.title, category: m.goal?.cat ?? '' },
    about: {
      level: optionLabel(LEVELS, s.level),
      timeline: optionLabel(TIMELINES, s.timeline),
      hours: optionLabel(HOURS, s.hours),
      obstacles: s.obstacles,
      successMeasure: s.successMeasure.trim(),
      confidence: s.confidence ? `${s.confidence}/10` : '',
      commitments: s.commitments,
      format: formatLabel(s.format),
      ageRange: s.personal.ageRange === 'Prefer not to say' ? '' : s.personal.ageRange,
      accessNeeds: s.personal.accessNeeds.trim(),
    },
    location: s.location ?? { country: '', countryCode: '', city: '' },
    checkins: {
      style: style ? `${style.name}: ${style.desc}` : '',
      values: s.values,
      wheel: ratedWheel(s.wheel),
    },
  };
}

/** Step 4, tailored questions: the same inputs plus any correction and the priorities Aura found. */
export function questionsRequest(s: AuraFlowState, m: ResolvedGoal) {
  const base = themesRequest(s, m);
  return {
    ...base,
    about: { ...base.about, correction: s.correction.trim() },
    priorities: (m.goal?.themes ?? []).map(([area, , why]) => ({ area, why })),
  };
}

/** Step 5, final findings: everything, including tailored answers and assessment results. */
export function findingsRequest(s: AuraFlowState, m: ResolvedGoal, assessments: string[]) {
  const qs = s.deeper === 'questions' ? s.tailored?.questions ?? [] : [];
  return {
    ...questionsRequest(s, m),
    tailored: qs.map((q, i) => ({ q, a: (s.tailoredAnswers[i] ?? '').trim() })).filter((x) => x.a),
    assessments,
  };
}

/** Rule-based tailored questions, used when the AI is unavailable. */
export function fallbackQuestions(s: AuraFlowState, m: ResolvedGoal): string[] {
  return [
    `What has made you want to ${m.lower} now, rather than a year ago or a year from now?`,
    s.obstacles[0]
      ? `When ${s.obstacles[0].toLowerCase()} has got in the way before, what happened, and what helped, if anything?`
      : 'What has got in the way of goals like this for you before?',
    'What would be different in your day-to-day life once you’ve reached this goal?',
    'Who around you knows about this goal, and how do they feel about it?',
    'What would you most want a coach to understand about you?',
  ];
}

/** Rule-based final findings, used when the AI is unavailable. */
export function fallbackFindings(s: AuraFlowState, m: ResolvedGoal, assessments: string[]): FinalFindings {
  const ins = buildInsights(s, m);
  return {
    headline: `Your findings for “${m.title}”`,
    summary: ins.summary,
    keyFindings: [...ins.strengths.slice(0, 2), ...ins.barriers.slice(0, 2), ...assessments.slice(0, 2)].filter(Boolean),
    coachFocus: ins.priorities.map(([area, , why]) => `${area}: ${why}`),
    recommendation: ins.recommendation,
  };
}

export const requestKey = (payload: unknown) => JSON.stringify(payload);

// ── Deep-dive assessments (step 4, or later from the dashboard) ──
export interface DeepDive {
  id: 'disc' | 'wheel' | 'blob' | 'values' | 'strengths';
  name: string;
  description: string;
  route: string;
  flag: 'disc_completed' | 'wheel_of_life_complete' | 'blob_tree_complete' | 'value_map_complete' | 'strengths_completed';
  keywords: string[];
}

export const DEEP_DIVES: DeepDive[] = [
  { id: 'disc', name: 'Working style (DISC)', description: 'A fuller read on how you work, decide and communicate. Helps your coach understand how you like to work.', route: '/assessment/disc', flag: 'disc_completed', keywords: [] },
  { id: 'wheel', name: 'Wheel of Life', description: 'The full version of your life-balance questions, across eight areas.', route: '/assessment/wheel-of-life', flag: 'wheel_of_life_complete', keywords: ['balance', 'routine', 'health', 'sleep', 'energy', 'time', 'boundaries', 'recovery', 'protected'] },
  { id: 'values', name: 'Values map', description: 'Ranks what matters most to you, so your goal stays meaningful.', route: '/assessment/value-map', flag: 'value_map_complete', keywords: ['motivation', 'purpose', 'career', 'sponsorship', 'impact', 'finishing', 'consistency', 'habit'] },
  { id: 'blob', name: 'Blob Tree', description: 'A visual check on how you feel about where you are now and where you want to be.', route: '/assessment/blob-tree', flag: 'blob_tree_complete', keywords: ['confidence', 'nerves', 'pressure', 'stress', 'energy', 'calm', 'self'] },
  { id: 'strengths', name: 'Strengths', description: 'Surfaces the strengths to lean on and the gaps to plan around.', route: '/assessment/strengths', flag: 'strengths_completed', keywords: ['skills', 'career', 'technique', 'know-how', 'next-level', 'structure', 'visible'] },
];

/** DISC always, plus any deep-dive whose keywords match the user's themes or obstacles. */
export function recommendedDeepDives(themeAreas: string[], obstacles: string[] = []): Set<DeepDive['id']> {
  const hay = [...themeAreas, ...obstacles].map((t) => t.toLowerCase());
  const out = new Set<DeepDive['id']>(['disc']);
  DEEP_DIVES.forEach((d) => {
    if (d.keywords.some((k) => hay.some((h) => h.includes(k)))) out.add(d.id);
  });
  return out;
}

/** The one assessment Aura recommends at step 4: the first recommended one not yet done. */
export function topDeepDive(themeAreas: string[], obstacles: string[], done: Partial<Record<DeepDive['flag'], boolean>>): DeepDive {
  const rec = recommendedDeepDives(themeAreas, obstacles);
  const open = DEEP_DIVES.filter((d) => !done[d.flag]);
  // Prefer a keyword match over the DISC default, so the pick reflects the goal.
  return open.find((d) => rec.has(d.id) && d.id !== 'disc') ?? open.find((d) => rec.has(d.id)) ?? open[0] ?? DEEP_DIVES[0];
}
