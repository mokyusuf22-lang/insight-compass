import type { Json } from '@/integrations/supabase/types';

/**
 * Stores a plain value in a JSON column. Supabase types JSON columns as `Json`, which TypeScript can't
 * match against our own interfaces, so the one unavoidable cast lives here instead of in every page.
 */
export const asJson = <T extends object>(value: T): NonNullable<Json> => value as unknown as NonNullable<Json>;
