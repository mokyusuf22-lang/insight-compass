// The four kinds of goal Be:More works with: the goals catalogue's `category` values, and what
// coaches tick to say which goals they take on. Every label for them lives here.

export const GOAL_CATEGORIES = [
  { key: 'personal', label: 'Health and personal goals', inSentence: 'health and personal' },
  { key: 'professional', label: 'Career and work', inSentence: 'career and work' },
  { key: 'social', label: 'Relationships and social life', inSentence: 'relationships and social' },
  { key: 'spiritual', label: 'Wellbeing, faith and purpose', inSentence: 'wellbeing and spiritual' },
] as const;

export type GoalCategory = (typeof GOAL_CATEGORIES)[number]['key'];

const byKey = new Map<string, (typeof GOAL_CATEGORIES)[number]>(GOAL_CATEGORIES.map((c) => [c.key, c]));

/** Heading-style label, e.g. "Career and work". Unknown keys come back unchanged. */
export const categoryLabel = (key: string): string => byKey.get(key)?.label ?? key;

/** Lower-case phrase for use inside a sentence, e.g. "Coaches career and work goals". Unknown keys give ''. */
export const categoryInSentence = (key: string): string => byKey.get(key)?.inSentence ?? '';

/**
 * The goals catalogue uses detailed categories ("Career Growth"); coaches pick from the four broad
 * kinds above. Every catalogue category maps to one kind. goalCategories.test.ts fails if the
 * catalogue gains a category that isn't listed here.
 */
export const CATALOGUE_KIND: Record<string, GoalCategory> = {
  'Career Growth': 'professional',
  'Job Search': 'professional',
  'Leadership & Management': 'professional',
  'Business & Entrepreneurship': 'professional',
  'Freelancing & Side Income': 'professional',
  'Exams & Qualifications': 'professional',
  'Relationships & Social Life': 'social',
  'Family & Parenting': 'social',
  'Community & Giving Back': 'social',
  'Confidence & Communication': 'social',
  'Mental Wellbeing': 'spiritual',
  'Personal Growth & Purpose': 'spiritual',
  'Health & Fitness': 'personal',
  'Weight & Nutrition': 'personal',
  'Running & Endurance': 'personal',
  'Sport & Active Hobbies': 'personal',
  'Sleep & Energy': 'personal',
  'Quitting & Cutting Down': 'personal',
  'Habits & Productivity': 'personal',
  'Cooking & Food': 'personal',
  'Home & Housing': 'personal',
  'Money & Saving': 'personal',
  'Investing & Financial Planning': 'personal',
  'Life Admin & Organisation': 'personal',
  'Driving & Transport': 'personal',
  'Moving & Relocation': 'personal',
  'Travel': 'personal',
  'Adventure & Outdoors': 'personal',
  'Creative Arts & Writing': 'personal',
  'Music & Performance': 'personal',
  'Languages': 'personal',
  'Nature, Animals & Garden': 'personal',
  'Tech & Digital Skills': 'personal',
  'Learning & Study Skills': 'personal',
};

/** The broad kind for a broad key or a catalogue category; '' for a custom goal or anything unknown. */
export const goalKind = (category: string | null | undefined): GoalCategory | '' =>
  !category ? '' : byKey.has(category) ? (category as GoalCategory) : CATALOGUE_KIND[category] ?? '';
