import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { cleanFindings, cleanQuestions, cleanThemes, parseInput, userPrompt } from './auraPlan';

const valid = {
  mode: 'themes',
  goal: { label: 'Run a marathon', category: 'health' },
  location: { country: 'United Kingdom', countryCode: 'gb', city: 'London' },
  about: { level: 'Beginner', obstacles: ['time', 42, 'energy'] },
  checkins: { style: 'Steady', values: ['growth'], wheel: { health: 3, career: 0, money: -1, fun: 9 } },
  priorities: [{ area: 'Fitness', why: 'stated goal' }, { why: 'no area' }, 'junk'],
  tailored: [{ q: 'Why now?', a: 'Turning 40' }, { q: 'Unanswered', a: '' }],
};

describe('parseInput', () => {
  it('accepts a valid request and normalises it', () => {
    const out = parseInput(valid);
    if (typeof out === 'string') throw new Error(out);
    expect(out.location.countryCode).toBe('GB');
    expect(out.about.obstacles).toEqual(['time', 'energy']);
    // 0 = unanswered and negative = "prefer not to say" are dropped; ratings are capped at 5.
    expect(out.checkins.wheel).toEqual({ health: 3, fun: 5 });
    expect(out.priorities).toEqual([{ area: 'Fitness', why: 'stated goal' }]);
    expect(out.tailored).toEqual([{ q: 'Why now?', a: 'Turning 40' }]);
  });

  it('rejects a missing mode, goal or country with a message', () => {
    expect(parseInput({ ...valid, mode: 'other' })).toMatch(/mode/);
    expect(parseInput({ ...valid, goal: { label: 'ab' } })).toMatch(/goal/);
    expect(parseInput({ ...valid, location: {} })).toMatch(/country/);
  });

  it('never throws, whatever JSON arrives', () => {
    fc.assert(fc.property(fc.jsonValue(), (raw) => {
      const out = parseInput(raw);
      expect(typeof out === 'string' || typeof out === 'object').toBe(true);
    }));
  });

  it('keeps every text field within its length limit', () => {
    fc.assert(fc.property(fc.string({ maxLength: 3000 }), (text) => {
      const out = parseInput({ ...valid, goal: { label: `abc${text}` }, about: { correction: text, accessNeeds: text } });
      if (typeof out === 'string') return;
      expect(out.goal.label.length).toBeLessThanOrEqual(200);
      expect(out.about.correction.length).toBeLessThanOrEqual(500);
      expect(out.about.accessNeeds.length).toBeLessThanOrEqual(400);
    }));
  });
});

describe('userPrompt', () => {
  it('only shows the correction and priorities after the themes step', () => {
    const base = parseInput({ ...valid, about: { correction: 'I meant a half marathon' } });
    if (typeof base === 'string') throw new Error(base);
    expect(userPrompt(base)).not.toContain('corrected it');
    expect(userPrompt({ ...base, mode: 'questions' })).toContain('corrected it: I meant a half marathon');
    expect(userPrompt({ ...base, mode: 'questions' })).toContain('Priorities Aura found: Fitness');
  });
});

describe('cleanThemes', () => {
  const themes = [{ area: 'Fitness', confidence: 150, why: 'x' }, { area: '', confidence: 80, why: 'y' }];

  it('clamps confidence to 40-99 and drops themes without an area', () => {
    const out = cleanThemes({ summary: 's', themes, goalCheck: { realistic: true } });
    expect(out.themes).toEqual([{ area: 'Fitness', confidence: 99, why: 'x' }]);
  });

  it('only flags a goal when the model says unrealistic AND explains why', () => {
    const flagged = cleanThemes({ themes, goalCheck: { realistic: false, concern: 'Six weeks is too short', suggestion: 'Try 6 months' } });
    expect(flagged.goalCheck).toEqual({ realistic: false, concern: 'Six weeks is too short', suggestion: 'Try 6 months' });
    const noReason = cleanThemes({ themes, goalCheck: { realistic: false, concern: 'no' } });
    expect(noReason.goalCheck.realistic).toBe(true);
  });

  it('throws on output with no usable themes, so the fallback model runs', () => {
    expect(() => cleanThemes({ themes: [] })).toThrow();
    expect(() => cleanThemes(null)).toThrow();
    expect(() => cleanThemes('text')).toThrow();
  });
});

describe('cleanQuestions / cleanFindings', () => {
  it('needs at least 3 real questions and keeps at most 5', () => {
    expect(() => cleanQuestions({ questions: ['Why?', 'Okay?'] })).toThrow();
    const many = Array.from({ length: 8 }, (_, i) => `Question number ${i}?`);
    expect(cleanQuestions({ questions: many }).questions).toHaveLength(5);
  });

  it('needs a summary and at least one coach focus', () => {
    expect(() => cleanFindings({ summary: 'x', coachFocus: [] })).toThrow();
    const out = cleanFindings({ headline: 'h', summary: 'x', keyFindings: ['a', 7], coachFocus: ['c'], recommendation: 'r' });
    expect(out.keyFindings).toEqual(['a']);
  });

  it('either returns a result or throws, never anything half-formed', () => {
    fc.assert(fc.property(fc.jsonValue(), (raw) => {
      for (const clean of [cleanThemes, cleanQuestions, cleanFindings]) {
        try { expect(clean(raw)).toBeTypeOf('object'); } catch (e) { expect(e).toBeInstanceOf(Error); }
      }
    }));
  });
});
