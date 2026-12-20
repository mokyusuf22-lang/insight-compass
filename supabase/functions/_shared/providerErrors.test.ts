import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { requestProblem } from './providerErrors';

describe('requestProblem', () => {
  it("gives the provider's reason for a rejected request", () => {
    expect(requestProblem(400, JSON.stringify({ error: { message: 'max_tokens is too large' } }))).toBe('max_tokens is too large');
    expect(requestProblem(422, JSON.stringify({ detail: 'Unsupported response_format' }))).toBe('Unsupported response_format');
    expect(requestProblem(404, 'Model not found')).toBe('Model not found');
  });

  it('says nothing for auth, rate-limit or server errors', () => {
    for (const status of [401, 403, 429, 500, 503]) expect(requestProblem(status, '{"message":"secret detail"}')).toBe('');
  });

  it('removes anything shaped like a key or token', () => {
    const out = requestProblem(400, 'Bad key nvapi-abc123XYZ and Bearer eyJhbGciOi.payload and sk-live_999 and ' + 'a'.repeat(40));
    expect(out).not.toMatch(/nvapi-abc|eyJhbGci|sk-live|a{32}/);
  });

  it('never returns more than 120 characters, whatever the body', () => {
    fc.assert(fc.property(fc.string({ maxLength: 2000 }), (body) => {
      expect(requestProblem(400, body).length).toBeLessThanOrEqual(120);
    }));
  });
});
