import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { COACHES, CoachProfile, PRIMARY_COACH, matchCoaches } from './coachProfile';

const CATEGORIES = ['personal', 'professional', 'social', 'spiritual'] as const;

const coachArb: fc.Arbitrary<CoachProfile> = fc.record({
  id: fc.uuid(),
  live: fc.boolean(),
  goalCategories: fc.subarray([...CATEGORIES]),
  formats: fc.subarray(['Video call', 'Phone', 'In person', 'Messages in the app']),
  name: fc.string({ minLength: 1, maxLength: 10 }),
}).map((c) => ({ ...PRIMARY_COACH, ...c }));

const reqArb = fc.record({
  category: fc.constantFrom<string | null>(...CATEGORIES, '', null, 'Your goal'),
  format: fc.constantFrom<'online' | 'in_person' | 'hybrid' | null>('online', 'in_person', 'hybrid', null),
});

describe('matchCoaches', () => {
  it('only lists coaches who coach this kind of goal', () => {
    fc.assert(fc.property(fc.array(coachArb, { maxLength: 8 }), reqArb, (coaches, req) => {
      const known = (CATEGORIES as readonly string[]).includes(req.category ?? '');
      for (const { coach } of matchCoaches(req, coaches)) {
        if (known) expect(coach.goalCategories.length === 0 || coach.goalCategories.includes(req.category!)).toBe(true);
      }
      if (!known) expect(matchCoaches(req, coaches)).toHaveLength(coaches.length);
    }));
  });

  it('puts every live coach before every coach who is not live', () => {
    fc.assert(fc.property(fc.array(coachArb, { maxLength: 8 }), reqArb, (coaches, req) => {
      const live = matchCoaches(req, coaches).map((m) => m.coach.live);
      expect(live).toEqual([...live].sort((a, b) => Number(b) - Number(a)));
    }));
  });

  it('never drops or repeats a matching coach', () => {
    fc.assert(fc.property(fc.array(coachArb, { maxLength: 8 }), reqArb, (coaches, req) => {
      const ids = matchCoaches(req, coaches).map((m) => m.coach.id);
      expect(new Set(ids).size).toBe(ids.length);
    }));
  });

  it('flags "Online only" exactly when someone wants in person and the coach cannot', () => {
    fc.assert(fc.property(fc.array(coachArb, { maxLength: 8 }), reqArb, (coaches, req) => {
      for (const { coach, note } of matchCoaches(req, coaches)) {
        const inPerson = coach.formats.some((f) => /in person/i.test(f));
        expect(note === 'Online only').toBe(req.format === 'in_person' && !inPerson);
      }
    }));
  });

  it('Brian is the only live built-in coach', () => {
    expect(COACHES.filter((c) => c.live).map((c) => c.id)).toEqual([PRIMARY_COACH.id]);
  });

  it("the AI prompts use the same coach name as the app", () => {
    const shared = readFileSync('supabase/functions/_shared/coach.ts', 'utf8');
    expect(shared).toContain(`PRIMARY_COACH_NAME = "${PRIMARY_COACH.name}"`);
  });
});
