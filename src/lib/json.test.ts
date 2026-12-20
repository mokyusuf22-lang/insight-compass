import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { errorMessage, stringArray } from './json';

describe('stringArray (reading string lists out of database JSON)', () => {
  it('keeps exactly the string items of an array, in order', () => {
    fc.assert(fc.property(fc.array(fc.jsonValue()), (arr) => {
      expect(stringArray(arr)).toEqual(arr.filter((v) => typeof v === 'string'));
    }));
  });
  it('gives [] for anything that is not an array', () => {
    fc.assert(fc.property(fc.jsonValue().filter((v) => !Array.isArray(v)), (v) => {
      expect(stringArray(v)).toEqual([]);
    }));
  });
});

describe('errorMessage', () => {
  it('uses the message of an Error or a Supabase error object', () => {
    expect(errorMessage(new Error('boom'), 'fallback')).toBe('boom');
    expect(errorMessage({ message: 'row violates policy', code: '42501' }, 'fallback')).toBe('row violates policy');
  });
  it('falls back for anything without a non-empty string message', () => {
    fc.assert(fc.property(fc.oneof(fc.jsonValue(), fc.constant(undefined), fc.constant({ message: '' })), (v) => {
      const hasMessage = !!v && typeof v === 'object' && 'message' in v && typeof v.message === 'string' && v.message !== '';
      fc.pre(!hasMessage);
      expect(errorMessage(v, 'fallback')).toBe('fallback');
    }));
  });
});
