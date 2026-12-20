// Turns two "keep in sync" comments into checks that fail when the copies drift apart.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PRIMARY_COACH as APP_COACH } from '../../../src/lib/coachProfile';
import { PRIMARY_COACH_NAME } from './coach';
import { FINDINGS_SYSTEM, QUESTIONS_SYSTEM, THEMES_SYSTEM } from './prompts';

const normalise = (s: string) => s.replace(/\s+/g, ' ').trim();

describe('keep-in-sync rules', () => {
  it("the AI's coach name matches the app's primary coach (coach.ts ↔ coachProfile.ts)", () => {
    expect(PRIMARY_COACH_NAME).toBe(APP_COACH.name);
  });

  it('docs/AI_PROMPTS.md shows the system prompts the functions really send (prompts.ts ↔ docs)', () => {
    const doc = readFileSync(path.resolve(__dirname, '../../../docs/AI_PROMPTS.md'), 'utf8');
    const documented = [...doc.matchAll(/### System prompt\s*```text\r?\n([\s\S]*?)```/g)].map((m) => normalise(m[1]));
    expect(documented).toHaveLength(3);
    expect(documented[0]).toBe(normalise(THEMES_SYSTEM));
    expect(documented[1]).toBe(normalise(QUESTIONS_SYSTEM));
    expect(documented[2]).toBe(normalise(FINDINGS_SYSTEM));
  });
});
