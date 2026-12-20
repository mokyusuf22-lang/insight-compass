import type { Json } from '@/integrations/supabase/types';

/**
 * Stores a plain value in a JSON column. Supabase types JSON columns as `Json`, which TypeScript can't
 * match against our own interfaces, so the one unavoidable cast lives here instead of in every page.
 */
export const asJson = <T extends object>(value: T): NonNullable<Json> => value as unknown as NonNullable<Json>;

/** The string items of a JSON value; anything else (null, objects, a non-array) gives []. */
export const stringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

/** A readable message from anything thrown (Error, Supabase PostgrestError, or other). */
export const errorMessage = (err: unknown, fallback: string): string =>
  err && typeof err === 'object' && 'message' in err && typeof err.message === 'string' && err.message
    ? err.message
    : fallback;
