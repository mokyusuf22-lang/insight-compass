import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { RESERVED_SLUGS, SLUG_MAX, SLUG_PATTERN, slugProblem, toSlug } from './coachSlug';

const migration = readFileSync('supabase/migrations/20261214120000_coach_public_profiles.sql', 'utf8');

/** What the coach_profiles_slug_format constraint accepts. */
const databaseAccepts = (slug: string) =>
  SLUG_PATTERN.test(slug) && slug.length >= 2 && slug.length <= SLUG_MAX && !RESERVED_SLUGS.has(slug);

describe('coach web addresses', () => {
  it('toSlug always produces something the database pattern accepts, or nothing', () => {
    fc.assert(fc.property(fc.string({ maxLength: 120 }), (raw) => {
      const slug = toSlug(raw);
      expect(slug === '' || (SLUG_PATTERN.test(slug) && slug.length <= SLUG_MAX)).toBe(true);
    }));
  });

  it('toSlug is idempotent', () => {
    fc.assert(fc.property(fc.string({ maxLength: 120 }), (raw) => {
      expect(toSlug(toSlug(raw))).toBe(toSlug(raw));
    }));
  });

  it('an address the app accepts is one the database accepts', () => {
    fc.assert(fc.property(fc.string({ maxLength: 120 }), (raw) => {
      const slug = toSlug(raw);
      if (slugProblem(slug) === '') expect(databaseAccepts(slug)).toBe(true);
    }));
  });

  it('long names with hyphens near the limit still save', () => {
    const name = `${'a'.repeat(SLUG_MAX - 1)} b`;
    expect(slugProblem(toSlug(name))).toBe('');
  });

  it('uses the same reserved words and pattern as the database', () => {
    const list = migration.match(/slug NOT IN \(([\s\S]*?)\)/)?.[1] ?? '';
    const sqlWords = new Set([...list.matchAll(/'([^']+)'/g)].map((m) => m[1]));
    expect(sqlWords).toEqual(new Set(RESERVED_SLUGS));
    expect(migration).toContain(`slug ~ '${SLUG_PATTERN.source}'`);
    expect(migration).toContain(`length(slug) BETWEEN 2 AND ${SLUG_MAX}`);
  });
});
