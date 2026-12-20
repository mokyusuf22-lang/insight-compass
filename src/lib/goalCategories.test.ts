import { describe, expect, it } from 'vitest';
import { categoryInSentence, categoryLabel, GOAL_CATEGORIES } from './goalCategories';
import { COACHES } from './coachProfile';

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
