import { beforeEach, describe, expect, it, vi } from 'vitest';

// A fake Supabase client that records every query as a list of [method, ...args].
const calls: unknown[][][] = [];
let reply: { data: unknown; error: unknown } = { data: null, error: null };
const chain = (log: unknown[][]): unknown => new Proxy(() => {}, {
  get: (_t, method: string) => method === 'then'
    ? (resolve: (v: unknown) => void) => resolve(reply)
    : (...args: unknown[]) => { log.push([method, ...args]); return chain(log); },
});
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (table: string) => { const log: unknown[][] = [['from', table]]; calls.push(log); return chain(log); } },
}));

const store = await import('./assessmentStore');

beforeEach(() => { calls.length = 0; reply = { data: null, error: null }; });

describe('assessmentStore', () => {
  it('finds the newest unfinished attempt, exactly as the pages did', async () => {
    await store.latestDraft('disc_assessments', 'u1');
    expect(calls[0]).toEqual([
      ['from', 'disc_assessments'], ['select', '*'], ['eq', 'user_id', 'u1'], ['eq', 'is_complete', false],
      ['order', 'created_at', { ascending: false }], ['limit', 1], ['maybeSingle'],
    ]);
    await store.latestDraft('strengths_assessments', 'u1', 'updated_at');
    expect(calls[1]).toContainEqual(['order', 'updated_at', { ascending: false }]);
  });

  it('sets the right profiles flag for each assessment', async () => {
    const expected = {
      disc_assessments: 'disc_completed',
      strengths_assessments: 'strengths_completed',
      wheel_of_life_assessments: 'wheel_of_life_complete',
      blob_tree_assessments: 'blob_tree_complete',
      value_map_assessments: 'value_map_complete',
    } as const;
    for (const [table, flag] of Object.entries(expected)) {
      calls.length = 0;
      await store.markProfileComplete(table as keyof typeof expected, 'u1');
      expect(calls[0]).toEqual([['from', 'profiles'], ['update', { [flag]: true }], ['eq', 'user_id', 'u1']]);
    }
  });

  it('saves only to the given attempt', async () => {
    await store.saveAssessment('wheel_of_life_assessments', 'a1', { notes: '3' });
    expect(calls[0]).toEqual([['from', 'wheel_of_life_assessments'], ['update', { notes: '3' }], ['eq', 'id', 'a1']]);
  });

  it('createDraft gives either the row or the error, never both', async () => {
    reply = { data: { id: 'new' }, error: null };
    expect(await store.createDraft('blob_tree_assessments', 'u1')).toEqual({ data: { id: 'new' }, error: null });
    reply = { data: null, error: { message: 'denied' } };
    expect(await store.createDraft('blob_tree_assessments', 'u1')).toEqual({ data: null, error: { message: 'denied' } });
    expect(calls[0]).toEqual([['from', 'blob_tree_assessments'], ['insert', { user_id: 'u1' }], ['select'], ['single']]);
  });

  it('latestCompletedId returns the id or null', async () => {
    reply = { data: { id: 'done1' }, error: null };
    expect(await store.latestCompletedId('disc_assessments', 'u1')).toBe('done1');
    reply = { data: null, error: null };
    expect(await store.latestCompletedId('disc_assessments', 'u1')).toBeNull();
  });
});
