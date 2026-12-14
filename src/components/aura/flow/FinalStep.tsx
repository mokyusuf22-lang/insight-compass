import { useState } from 'react';
import { ArrowRight, Calendar, MessageSquare, RotateCcw } from 'lucide-react';
import { DISCOVERY_CALL, getCoach } from '@/lib/coachProfile';
import { useCoachDirectory } from '@/lib/coachDirectory';
import { CoachPicker } from '@/components/coaching/CoachPicker';
import { StepProps } from './types';
import { AnalysingScreen, StepFooter, StepHeader } from './ui';

/** Where the user goes once they've chosen how to continue. */
export type CoachOption = 'call' | 'message' | 'later';

interface FinalStepProps extends StepProps {
  findingsStatus: 'idle' | 'loading' | 'error';
  onRetryFindings: () => void;
  saving: boolean;
  onFinish: (option: CoachOption, coachId?: string) => void;
}

function Block({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section className="flex flex-col gap-2 rounded-[14px] border border-bm-line bg-bm-paper px-5 py-[18px]">
      <h2 className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">{title}</h2>
      <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-normal">
        {items.map((t) => <li key={t}>{t}</li>)}
      </ul>
    </section>
  );
}

export function FinalStep({ s, m, go, findingsStatus, onRetryFindings, saving, onFinish }: FinalStepProps) {
  const f = s.findings?.data;
  const loading = findingsStatus === 'loading' || !f;
  const [coachId, setCoachId] = useState<string | null>(null);
  const coaches = useCoachDirectory();
  const chosen = getCoach(coachId, coaches);
  const coach = chosen?.name ?? 'your coach';
  const noCoach = !chosen;

  if (loading && findingsStatus !== 'error') {
    return <AnalysingScreen title="Aura is bringing it all together…" detail={`Writing your final findings for “${m.title}”.`} />;
  }

  return (
    <div className="flex min-h-full flex-col gap-6">
      <StepHeader
        eyebrow="Step 5 of 5 · Final findings"
        title={f?.headline || <>Your findings for “{m.title}”</>}
        sub="Everything Aura has learned, brought together, with what to work on next. Your coach will see this too."
      />

      {findingsStatus === 'error' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-bm-amber px-5 py-3.5 text-[15px] text-bm-amber-ink">
          <span>Aura couldn’t write your full findings just now, so this summary is based on your answers.</span>
          <button type="button" onClick={onRetryFindings} className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-2">
            <RotateCcw className="h-4 w-4" aria-hidden /> Try again
          </button>
        </div>
      )}

      {loading || !f ? (
        <div role="status" aria-busy className="flex flex-col gap-3">
          <span className="text-[15px] text-bm-muted">Aura is bringing your findings together…</span>
          <div className="h-[140px] animate-pulse rounded-2xl bg-bm-track" aria-hidden />
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {[0, 1].map((k) => <div key={k} className="h-[160px] animate-pulse rounded-[14px] bg-bm-track" aria-hidden />)}
          </div>
        </div>
      ) : (
        <>
          <section aria-labelledby="bm-final-summary" className="flex flex-col gap-2">
            <h2 id="bm-final-summary" className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">Summary</h2>
            <p className="m-0 rounded-2xl border border-bm-line bg-bm-paper px-7 py-6 font-serif text-[20px] leading-[1.4] md:text-[22px]">
              {f.summary}
            </p>
          </section>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            <Block title="Key findings" items={f.keyFindings} />
            <Block title="What to work on with your coach" items={f.coachFocus} />
          </div>
          <section aria-labelledby="bm-final-rec" className="flex flex-col gap-2 rounded-[14px] bg-bm-orange-soft px-5 py-[18px]">
            <h2 id="bm-final-rec" className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-orange">Aura’s recommendation</h2>
            <p className="m-0 text-[16px] leading-normal">{f.recommendation}</p>
          </section>
        </>
      )}

      <section aria-labelledby="bm-coach-opts" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="bm-coach-opts" className="m-0 font-serif text-[28px] font-normal">Choose your coach</h2>
          <p className="m-0 text-[15px] text-bm-muted">Coaches who suit your goal and how you like to work. Choose one to continue.</p>
        </div>
        <CoachPicker
          coaches={coaches}
          requirements={{ category: m.goal?.cat, format: s.format }}
          selectedId={coachId}
          onSelect={setCoachId}
        />
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          <button
            type="button"
            disabled={saving || loading || noCoach}
            onClick={() => onFinish('call', coachId ?? undefined)}
            className="flex flex-col items-start gap-2 rounded-2xl bg-bm-orange p-5 text-left text-bm-paper disabled:opacity-60"
          >
            <Calendar className="h-5 w-5" aria-hidden />
            <span className="text-lg font-bold">Book a free discovery call{chosen ? ` with ${coach}` : ''}</span>
            <span className="text-sm leading-normal text-bm-orange-mist">
              {DISCOVERY_CALL.minutes} minutes · {DISCOVERY_CALL.cost} · {DISCOVERY_CALL.format}. Talk through your findings and
              decide whether coaching feels right. No obligation.
            </span>
            <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold">Recommended <ArrowRight className="h-4 w-4" aria-hidden /></span>
          </button>
          <button
            type="button"
            disabled={saving || loading || noCoach}
            onClick={() => onFinish('message', coachId ?? undefined)}
            className="flex flex-col items-start gap-2 rounded-2xl border border-bm-line bg-bm-paper p-5 text-left disabled:opacity-60"
          >
            <MessageSquare className="h-5 w-5 text-bm-orange" aria-hidden />
            <span className="text-lg font-bold">Message {chosen ? coach : 'your coach'} first</span>
            <span className="text-sm leading-normal text-bm-muted">
              Ask a question before booking. {chosen ? coach : 'Your coach'} will see your goal, your answers and these findings.
            </span>
          </button>
        </div>
        {noCoach && <p className="m-0 text-sm font-semibold text-bm-muted" aria-live="polite">Choose a coach above to book a call or send a message.</p>}
        <p className="m-0 text-sm text-bm-muted">
          Coaching is not a replacement for medical treatment, therapy or emergency support.
        </p>
      </section>

      <StepFooter onBack={() => go(4)}>
        <button
          type="button"
          disabled={saving || loading}
          onClick={() => onFinish('later')}
          className="h-[50px] rounded-full border border-bm-edge px-[22px] text-[15px] font-semibold disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Not right now'}
        </button>
      </StepFooter>
    </div>
  );
}
