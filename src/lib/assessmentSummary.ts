// One-line summaries of the user's completed deep-dive assessments, for Aura's final
// findings (sent to the AI) and the coach. Only completed assessments are included.
import { supabase } from '@/integrations/supabase/client';

const DISC_NAMES: Record<string, string> = { D: 'Dominance', I: 'Influence', S: 'Steadiness', C: 'Conscientiousness' };

type AssessmentTable =
  | 'disc_assessments' | 'strengths_assessments' | 'value_map_assessments'
  | 'wheel_of_life_assessments' | 'blob_tree_assessments';

// The columns read below, across the five tables. Each table has only some of them.
type SummaryRow = {
  result?: { primaryStyle?: string; secondaryStyle?: string | null; ranked_strengths?: { name: string }[] } | null;
  top_five?: unknown[] | null;
  scores?: Record<string, number> | null;
  current_blob?: number | string | null;
  desired_blob?: number | string | null;
};

const latest = async (userId: string, table: AssessmentTable, cols: string, order = 'created_at') => {
  const { data } = await supabase.from(table).select(cols).eq('user_id', userId).eq('is_complete', true)
    .order(order, { ascending: false }).limit(1).maybeSingle();
  return data as unknown as SummaryRow | null;
};

const nameOf = (v: unknown) =>
  typeof v === 'string' ? v : String((v as { name?: string; label?: string })?.name ?? (v as { label?: string })?.label ?? '');

export async function assessmentSummaries(userId: string): Promise<string[]> {
  const [disc, strengths, values, wheel, blob] = await Promise.all([
    latest(userId, 'disc_assessments', 'result', 'updated_at'),
    latest(userId, 'strengths_assessments', 'result', 'updated_at'),
    latest(userId, 'value_map_assessments', 'top_five'),
    latest(userId, 'wheel_of_life_assessments', 'scores', 'updated_at'),
    latest(userId, 'blob_tree_assessments', 'current_blob, desired_blob'),
  ]);
  const out: string[] = [];

  const d = disc?.result;
  if (d?.primaryStyle) {
    const letter = d.primaryStyle.replace('High ', '').split(' ')[0];
    const second = d.secondaryStyle?.replace('High ', '');
    out.push(`Working style (DISC): mainly ${DISC_NAMES[letter] ?? d.primaryStyle}${second && DISC_NAMES[second] ? `, then ${DISC_NAMES[second]}` : ''}`);
  }
  const ranked = strengths?.result?.ranked_strengths ?? [];
  if (ranked.length) out.push(`Top strengths: ${ranked.slice(0, 5).map((r) => r.name).join(', ')}`);

  const top = values?.top_five ?? [];
  if (top.length) out.push(`Top values: ${top.map(nameOf).filter(Boolean).join(', ')}`);

  const scores = wheel?.scores;
  if (scores && Object.keys(scores).length) {
    const sorted = Object.entries(scores).sort((a, b) => a[1] - b[1]);
    out.push(`Wheel of Life: lowest ${sorted.slice(0, 2).map(([k, v]) => `${k} ${v}/10`).join(', ')}; highest ${sorted.slice(-1).map(([k, v]) => `${k} ${v}/10`).join('')}`);
  }
  const b = blob;
  if (b?.current_blob && b?.desired_blob) {
    out.push(`Blob Tree: feels like blob ${b.current_blob} now, would like to be blob ${b.desired_blob}`);
  }
  return out;
}
