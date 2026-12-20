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
