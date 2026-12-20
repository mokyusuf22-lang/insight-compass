import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { FLOW_VERSION, LAST_FLOW_STEP, freshFlowState, joinList, migrateFlowState } from './auraFlow';

/** Saved drafts are untrusted JSON: any shape, from any older version of the app. */
const draftArb = fc.dictionary(
  fc.constantFrom('step', 'maxStep', 'deeper', 'tailored', 'tailoredAnswers', 'findings', 'personal', 'commitments',
    'successMeasure', 'correction', 'aiSummary', 'goalCheck', 'goalCheckKept', 'checkIdx', 'v', 'aboutIdx', 'level'),
  fc.jsonValue(),
);

const VALID_DEEPER = new Set([null, 'questions', 'assessment', 'coach']);

describe('migrateFlowState', () => {
  it('turns any saved draft into a usable state without throwing', () => {
    fc.assert(fc.property(draftArb, (raw) => {
      const s = migrateFlowState(raw);
      expect(VALID_DEEPER.has(s.deeper)).toBe(true);
      expect(Array.isArray(s.tailoredAnswers)).toBe(true);
      expect(Array.isArray(s.commitments)).toBe(true);
      expect(typeof s.successMeasure).toBe('string');
      expect(typeof s.correction).toBe('string');
      expect(Object.keys(s.personal).sort()).toEqual(Object.keys(freshFlowState().personal).sort());
      expect('v' in s).toBe(false);
    }));
  });

  it('never moves a draft past the last step', () => {
    fc.assert(fc.property(draftArb, (raw) => {
      const step = migrateFlowState(raw).step;
      expect(typeof step === 'number' && step <= LAST_FLOW_STEP).toBe(true);
    }));
  });

  it('a draft saved by this version reloads unchanged', () => {
    fc.assert(fc.property(draftArb, (raw) => {
      const once = migrateFlowState(raw);
      expect(migrateFlowState({ ...once, v: FLOW_VERSION })).toEqual(once);
    }));
  });

  it('a fresh state survives a save and reload', () => {
    expect(migrateFlowState({ ...freshFlowState('Sam'), v: FLOW_VERSION }, 'Sam')).toEqual(freshFlowState('Sam'));
  });
});

describe('joinList', () => {
  it('mentions every item, joining the last with "and"', () => {
    fc.assert(fc.property(fc.array(fc.stringMatching(/^[a-z]{1,8}$/), { maxLength: 6 }), (items) => {
      const out = joinList(items);
      items.forEach((i) => expect(out).toContain(i));
      if (items.length >= 2) expect(out.endsWith(` and ${items[items.length - 1]}`)).toBe(true);
    }));
  });
});

describe('migrateFlowState with a saved draft that is not an object', () => {
  it('starts fresh for arrays, strings, numbers and null instead of spreading them', () => {
    fc.assert(fc.property(fc.oneof(fc.array(fc.jsonValue()), fc.string(), fc.double(), fc.boolean(), fc.constant(null)), (raw) => {
      expect(migrateFlowState(raw, 'Ana')).toEqual(freshFlowState('Ana'));
    }));
  });
});
