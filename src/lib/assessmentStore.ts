// The one place the five deep-dive assessments read and write their rows. Pages keep their own
// error handling and navigation; this file owns the table names, the "latest unfinished draft"
// query and which profiles flag marks each assessment as done.
import type { PostgrestError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { Tables, TablesUpdate } from '@/integrations/supabase/types';

export type AssessmentTable =
  | 'disc_assessments'
  | 'strengths_assessments'
  | 'wheel_of_life_assessments'
  | 'blob_tree_assessments'
  | 'value_map_assessments';

/** The profiles column set to true once each assessment is finished. The names aren't consistent, hence the map. */
export const COMPLETION_FLAG = {
  disc_assessments: 'disc_completed',
  strengths_assessments: 'strengths_completed',
  wheel_of_life_assessments: 'wheel_of_life_complete',
  blob_tree_assessments: 'blob_tree_complete',
  value_map_assessments: 'value_map_complete',
} as const satisfies Record<AssessmentTable, keyof TablesUpdate<'profiles'>>;

type Result<T> = { data: T | null; error: PostgrestError | null };

// supabase-js can't type .eq() on a union of table names. Every assessment table has the columns
// used here (id, user_id, is_complete, created_at, updated_at), so queries are built against one
// of them and the result is given the caller's table type.
const from = (table: AssessmentTable) => supabase.from(table as 'disc_assessments');

/** The user's most recent unfinished attempt, if any. */
export async function latestDraft<T extends AssessmentTable>(
  table: T, userId: string, newestBy: 'created_at' | 'updated_at' = 'created_at',
): Promise<Result<Tables<T>>> {
  const { data, error } = await from(table).select('*').eq('user_id', userId).eq('is_complete', false)
    .order(newestBy, { ascending: false }).limit(1).maybeSingle();
  return { data: data as Tables<T> | null, error };
}

/** The id of the user's most recent finished attempt, if any. */
export async function latestCompletedId(table: AssessmentTable, userId: string): Promise<string | null> {
  const { data } = await from(table).select('id').eq('user_id', userId).eq('is_complete', true)
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  return data?.id ?? null;
}

/** Starts a new attempt with the table's default values: either the new row or the error. */
export async function createDraft<T extends AssessmentTable>(
  table: T, userId: string,
): Promise<{ data: Tables<T>; error: null } | { data: null; error: PostgrestError }> {
  const { data, error } = await from(table).insert({ user_id: userId }).select().single();
  return error ? { data: null, error } : { data: data as Tables<T>, error: null };
}

/** Saves answers, position or the final result on one attempt. */
export async function saveAssessment<T extends AssessmentTable>(
  table: T, id: string, patch: TablesUpdate<T>,
): Promise<{ error: PostgrestError | null }> {
  const { error } = await from(table).update(patch as TablesUpdate<'disc_assessments'>).eq('id', id);
  return { error };
}

/** Sets the profile flag the dashboard and Aura read to know this assessment is done. */
export async function markProfileComplete(table: AssessmentTable, userId: string): Promise<{ error: PostgrestError | null }> {
  const { error } = await supabase.from('profiles').update({ [COMPLETION_FLAG[table]]: true }).eq('user_id', userId);
  return { error };
}
