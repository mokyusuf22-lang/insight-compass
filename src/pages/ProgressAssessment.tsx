import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Minus } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { LoadingSpinner } from '@/components/assessment/LoadingSpinner';
import { Chip, Field, PrimaryButton, StageInfo, StepHeader, Wordmark, textFieldClass } from '@/components/aura/flow/ui';
import {
  AuraFlowState, LEVELS, OBSTACLES, PATHWAY_DONE, ProgressAnswers, ProgressBaseline, ProgressReport, SENSITIVE_WHEEL,
  WHEEL_DOMAINS, WHEEL_SKIPPED, buildProgressReport, ratedWheel,
} from '@/lib/auraFlow';
import { STAGES } from '@/lib/journey';

interface Saved { report: ProgressReport; answers: ProgressAnswers; created_at: string }

const emptyAnswers = (): ProgressAnswers => ({
  level: null, confidence: null, done: null,
  wheel: Object.fromEntries(WHEEL_DOMAINS.map((d) => [d, 0])),
  obstacles: [], helped: '', hardest: '',
});

const NEXT_CTA: Record<ProgressReport['next'], { title: string; to: string; label: string }> = {
  continue: { title: 'Keep going on your own', to: '/welcome', label: 'Back to my pathway' },
  coach: { title: 'Consider working with a coach', to: '/my-coach', label: 'Explore coaching' },
  new_goal: { title: 'Set your next goal', to: '/aura?new=1', label: 'Start a new goal' },
};

function ProgressReportView({ saved }: { saved: Saved }) {
  const { report, answers } = saved;
  const cta = NEXT_CTA[report.next];
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="pr-changes" className="flex flex-col gap-2.5">
        <h2 id="pr-changes" className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">Then and now</h2>
        {report.changes.length ? (
          <table className="w-full border-collapse overflow-hidden rounded-[14px] border border-bm-line bg-bm-paper text-[15px]">
            <thead>
              <tr className="bg-bm-sand text-left text-xs uppercase tracking-[0.06em] text-bm-muted">
                <th className="px-4 py-2.5 font-bold">Area</th>
                <th className="px-4 py-2.5 font-bold">When you started</th>
                <th className="px-4 py-2.5 font-bold">Now</th>
              </tr>
            </thead>
            <tbody>
              {report.changes.map((c) => (
                <tr key={c.label} className="border-t border-bm-line">
                  <td className="px-4 py-2.5 font-semibold">{c.label}</td>
                  <td className="px-4 py-2.5 text-bm-muted">{c.before}</td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      {c.direction === 'up' && <ArrowUp className="h-4 w-4 text-green-700" aria-label="Up" />}
                      {c.direction === 'down' && <ArrowDown className="h-4 w-4 text-red-700" aria-label="Down" />}
                      {c.direction === 'same' && <Minus className="h-4 w-4 text-bm-muted" aria-label="No change" />}
                      {c.now}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="m-0 text-[15px] text-bm-muted">We don’t have enough starting answers to compare.</p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        <section className="flex flex-col gap-2 rounded-[14px] bg-bm-amber px-5 py-[18px]">
          <h2 className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-amber-ink">Remaining gaps</h2>
          {report.gaps.length ? (
            <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-normal">
              {report.gaps.map((g) => <li key={g}>{g}</li>)}
            </ul>
          ) : <p className="m-0 text-[15px]">No gaps flagged. Well done.</p>}
        </section>
        <section className="flex flex-col gap-2 rounded-[14px] border border-bm-line bg-bm-paper px-5 py-[18px]">
          <h2 className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">Your reflections</h2>
          <p className="m-0 text-[15px] leading-normal"><strong>What helped:</strong> {answers.helped.trim() || 'Not answered'}</p>
          <p className="m-0 text-[15px] leading-normal"><strong>What was hardest:</strong> {answers.hardest.trim() || 'Not answered'}</p>
        </section>
      </div>

      <section className="flex flex-col gap-3 rounded-[16px] bg-bm-orange p-6 text-bm-paper">
        <h2 className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-orange-pale">Recommended next step</h2>
        <div className="font-serif text-[30px] leading-tight">{cta.title}</div>
        <p className="m-0 text-[15px] leading-normal text-bm-orange-mist">{report.nextReason}</p>
        <div className="flex flex-wrap gap-2.5">
          <Link to={cta.to} className="inline-flex h-[46px] items-center gap-2 rounded-full bg-bm-paper px-6 text-[15px] font-semibold text-bm-ink">
            {cta.label} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          {report.next !== 'continue' && (
            <Link to="/welcome" className="inline-flex h-[46px] items-center rounded-full border border-white/50 px-6 text-[15px] font-semibold">
              Continue independently
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}

export default function ProgressAssessment() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [baseline, setBaseline] = useState<ProgressBaseline | null>(null);
  const [pathId, setPathId] = useState<string | null>(null);
  const [latest, setLatest] = useState<Saved | null>(null);
  const [mode, setMode] = useState<'intro' | 'form' | 'report'>('intro');
  const [a, setA] = useState<ProgressAnswers>(emptyAnswers);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (authLoading || !user) return;
    (async () => {
      const [auraRes, pathRes, prevRes] = await Promise.all([
        supabase.from('aura_sessions').select('challenge_text, flow_data, created_at')
          .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('personal_paths').select('id').eq('user_id', user.id).eq('is_active', true)
          .order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('progress_assessments').select('report, answers, created_at')
          .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      ]);
      const aura = auraRes.data;
      const fd = aura?.flow_data as Partial<AuraFlowState> | null | undefined;
      if (!aura || !pathRes.data || !fd) { navigate('/welcome', { replace: true }); return; }
      setPathId(pathRes.data.id);
      setBaseline({
        goal: aura.challenge_text ?? '',
        level: fd.level ?? null,
        confidence: fd.confidence ?? null,
        wheel: ratedWheel(fd.wheel ?? {}),
        obstacles: Array.isArray(fd.obstacles) ? fd.obstacles : [],
        takenAt: aura.created_at,
      });
      if (prevRes.error) console.error('Error loading progress assessments:', prevRes.error);
      if (prevRes.data) setLatest(prevRes.data as unknown as Saved);
      setLoading(false);
    })();
  }, [user, authLoading, navigate]);

  const ok = !!(a.level && a.confidence && a.done !== null && Object.values(a.wheel).every((v) => v !== 0));

  const submit = async () => {
    if (!user || !baseline || !ok) return;
    setSaving(true);
    const report = buildProgressReport(baseline, a);
    const answers = { ...a, wheel: ratedWheel(a.wheel) };
    const { error } = await supabase.from('progress_assessments').insert({
      user_id: user.id,
      path_id: pathId,
      baseline: baseline as unknown as Json,
      answers: answers as unknown as Json,
      report: report as unknown as Json,
      progress: a.done ?? 0,
    });
    if (error) {
      console.error('Error saving progress assessment:', error);
      toast.error('We couldn’t save your progress assessment. Please try again.');
      setSaving(false);
      return;
    }
    if (pathId) {
      const { error: pErr } = await supabase.from('personal_paths').update({ total_progress: a.done ?? 0 }).eq('id', pathId);
      if (pErr) console.error('Error updating pathway progress:', pErr);
    }
    setLatest({ report, answers, created_at: new Date().toISOString() });
    setMode('report');
    setSaving(false);
    window.scrollTo({ top: 0 });
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bm-cream">
        <LoadingSpinner size="lg" text="Loading..." />
      </div>
    );
  }

  const wheelRow = (d: string) => {
    const v = a.wheel[d];
    return (
      <div key={d} className="flex flex-col gap-2.5 rounded-[14px] border border-bm-line bg-bm-paper px-[18px] py-4">
        <div className="flex justify-between text-base font-semibold">
          <span>{d}</span>
          <span className="text-bm-orange">
            {v === WHEEL_SKIPPED ? 'Skipped' : v ? `${v} / 5` : 'Not rated'}
            {baseline?.wheel[d] ? <span className="ml-2 font-normal text-bm-muted">(was {baseline.wheel[d]})</span> : null}
          </span>
        </div>
        <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={d}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={v === n}
              aria-label={`${d}: ${n} out of 5`}
              onClick={() => setA({ ...a, wheel: { ...a.wheel, [d]: n } })}
              className={cn('h-11 w-11 rounded-full border-[1.5px] text-sm font-bold', n <= v ? 'border-bm-orange bg-bm-orange text-bm-paper' : 'border-bm-line bg-bm-paper text-bm-ink')}
            >
              {n}
            </button>
          ))}
          {SENSITIVE_WHEEL.has(d) && (
            <button
              type="button"
              role="radio"
              aria-checked={v === WHEEL_SKIPPED}
              onClick={() => setA({ ...a, wheel: { ...a.wheel, [d]: WHEEL_SKIPPED } })}
              className={cn('h-11 rounded-full border-[1.5px] px-4 text-sm font-semibold', v === WHEEL_SKIPPED ? 'border-bm-ink bg-bm-ink text-bm-paper' : 'border-bm-line bg-bm-paper text-bm-muted')}
            >
              Prefer not to say
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-bm-cream font-sans text-bm-ink">
      <header className="flex items-center justify-between border-b border-bm-line bg-bm-sand px-5 py-4 md:px-14">
        <Wordmark className="text-2xl" />
        <Link to="/welcome" className="inline-flex items-center gap-1.5 text-sm font-semibold text-bm-muted hover:text-bm-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Dashboard
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-[1000px] flex-col gap-6 px-5 pb-12 pt-8 md:px-14 md:pt-11">
        <StepHeader
          eyebrow="Stage 5 of 6 · Progress Assessment"
          title={mode === 'report' ? 'Your progress report' : 'How’s it going?'}
          sub={baseline?.goal ? <>Goal: <strong className="text-bm-ink">{baseline.goal}</strong>. We’ll compare your answers with where you started.</> : undefined}
        />

        {mode === 'intro' && (
          <>
            <StageInfo stage={STAGES[4]} />
            <div className="flex flex-wrap gap-3">
              <PrimaryButton onClick={() => setMode('form')}>{latest ? 'Take it again' : 'Start the assessment'}</PrimaryButton>
              {latest && (
                <button type="button" onClick={() => setMode('report')} className="h-[50px] rounded-full border border-bm-edge px-[22px] text-[15px] font-semibold">
                  See my last report ({new Date(latest.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })})
                </button>
              )}
            </div>
          </>
        )}

        {mode === 'form' && (
          <div className="flex flex-col gap-[26px]">
            <Field label="How much of your pathway have you done?" id="pa-done">
              <div className="flex flex-wrap gap-2.5">
                {PATHWAY_DONE.map((o) => <Chip key={o.v} on={a.done === o.v} onClick={() => setA({ ...a, done: o.v })}>{o.label}</Chip>)}
              </div>
            </Field>
            <Field label="How far along are you with your goal now?" id="pa-level">
              <div className="flex flex-wrap gap-2.5">
                {LEVELS.map((o) => <Chip key={o.v} on={a.level === o.v} onClick={() => setA({ ...a, level: o.v })}>{o.label}</Chip>)}
              </div>
            </Field>
            <Field
              label="How confident do you feel about reaching your goal now?"
              hint={baseline?.confidence ? `When you started: ${baseline.confidence}/10` : '1 = not at all, 10 = completely'}
              id="pa-confidence"
            >
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="pa-confidence">
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={a.confidence === n}
                    aria-label={`Confidence ${n} out of 10`}
                    onClick={() => setA({ ...a, confidence: n })}
                    className={cn('h-11 w-11 rounded-full border-[1.5px] text-sm font-bold', a.confidence === n ? 'border-bm-orange bg-bm-orange text-bm-paper' : 'border-bm-line bg-bm-paper text-bm-ink')}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="How balanced does life feel now?" hint="1 = struggling, 5 = going well" id="pa-wheel">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-x-10">{WHEEL_DOMAINS.map(wheelRow)}</div>
            </Field>
            <Field label="What’s getting in the way now?" hint="Optional, pick any" id="pa-obstacles">
              <div className="flex flex-wrap gap-2.5">
                {OBSTACLES.map((o) => {
                  const on = a.obstacles.includes(o);
                  return <Chip key={o} on={on} onClick={() => setA({ ...a, obstacles: on ? a.obstacles.filter((x) => x !== o) : [...a.obstacles, o] })}>{o}</Chip>;
                })}
              </div>
            </Field>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="pa-helped" className="text-base font-semibold">What has helped most? <span className="font-normal text-bm-muted">Optional</span></label>
                <textarea id="pa-helped" rows={3} maxLength={500} value={a.helped} onChange={(e) => setA({ ...a, helped: e.target.value })} className={`py-3 ${textFieldClass}`} />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="pa-hardest" className="text-base font-semibold">What has been hardest? <span className="font-normal text-bm-muted">Optional</span></label>
                <textarea id="pa-hardest" rows={3} maxLength={500} value={a.hardest} onChange={(e) => setA({ ...a, hardest: e.target.value })} className={`py-3 ${textFieldClass}`} />
              </div>
            </div>
            <footer className="flex items-center justify-between gap-4 border-t border-bm-line pt-5">
              <button type="button" onClick={() => setMode('intro')} className="h-[50px] rounded-full border border-bm-edge px-[22px] text-[15px] font-semibold">Back</button>
              <PrimaryButton onClick={submit} disabled={!ok || saving}>{saving ? 'Saving…' : 'See my progress report'}</PrimaryButton>
            </footer>
          </div>
        )}

        {mode === 'report' && latest && <ProgressReportView saved={latest} />}
      </main>
    </div>
  );
}
