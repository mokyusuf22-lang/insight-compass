import { describe, expect, it } from 'vitest';
import { GOAL_FALLBACK } from '@/data/goalFallback';
import { CATALOGUE_KIND, categoryInSentence, categoryLabel, GOAL_CATEGORIES, goalKind } from './goalCategories';
import { COACHES, matchCoaches, SAMPLE_COACHES } from './coachProfile';

describe('goal categories', () => {
  const keys: string[] = GOAL_CATEGORIES.map((c) => c.key);

  it('covers every category a coach profile uses', () => {
    for (const c of COACHES) for (const g of c.goalCategories) expect(keys).toContain(g);
  });

  it('gives a label for each key and passes unknown keys through', () => {
    expect(categoryLabel('professional')).toBe('Career and work');
    expect(categoryLabel('other')).toBe('other');
    expect(categoryInSentence('other')).toBe('');
  });
});

// The 34 categories in the live goals table on 2026-12-20 (select distinct category from goals).
const LIVE_CATALOGUE = 'Adventure & Outdoors|Business & Entrepreneurship|Career Growth|Community & Giving Back|Confidence & Communication|Cooking & Food|Creative Arts & Writing|Driving & Transport|Exams & Qualifications|Family & Parenting|Freelancing & Side Income|Habits & Productivity|Health & Fitness|Home & Housing|Investing & Financial Planning|Job Search|Languages|Leadership & Management|Learning & Study Skills|Life Admin & Organisation|Mental Wellbeing|Money & Saving|Moving & Relocation|Music & Performance|Nature, Animals & Garden|Personal Growth & Purpose|Quitting & Cutting Down|Relationships & Social Life|Running & Endurance|Sleep & Energy|Sport & Active Hobbies|Tech & Digital Skills|Travel|Weight & Nutrition'.split('|');

describe('catalogue categories → coach matching', () => {
  it('maps every catalogue category (live and offline list) to a broad kind', () => {
    for (const c of [...LIVE_CATALOGUE, ...GOAL_FALLBACK.map((g) => g.category)]) expect(goalKind(c), c).not.toBe('');
    expect(Object.keys(CATALOGUE_KIND).sort()).toEqual([...LIVE_CATALOGUE].sort());
  });

  it('treats custom goals as "any coach"', () => {
    for (const c of ['', null, undefined, 'Your goal']) expect(goalKind(c)).toBe('');
  });

  it('only suggests coaches who take on that kind of goal', () => {
    const ids = (category: string) => matchCoaches({ category }, SAMPLE_COACHES).map((m) => m.coach.id);
    const careerOnly = SAMPLE_COACHES.filter((c) => c.goalCategories.length && !c.goalCategories.includes('professional'));
    expect(careerOnly.length).toBeGreaterThan(0);
    for (const c of careerOnly) expect(ids('Career Growth')).not.toContain(c.id);
    expect(matchCoaches({ category: 'Career Growth' }, SAMPLE_COACHES)[0]?.reasons[0]).toMatch(/career and work|every kind/);
    expect(ids('Your goal')).toHaveLength(SAMPLE_COACHES.length);
  });
});
