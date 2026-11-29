import { Flag, MapPin, MessageCircleQuestion, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  REFLECTION_PROMPT, START_OPTIONS, buildPaths, formatLabel, locationLabel, progressCheckWeek, recommendedPathIdx,
} from '@/lib/auraFlow';
import { STAGES } from '@/lib/journey';
import { StepProps } from './types';
import { Chip, PrimaryButton, StageInfo, StepFooter, StepHeader, textFieldClass } from './ui';

interface PathwayStepProps extends StepProps {
  planStatus: 'idle' | 'loading' | 'error';
  onRetryPlan: () => void;
  saving: boolean;
  onCommit: () => void;
}

export function PathwayStep({ s, m, update, go, planStatus, onRetryPlan, saving, onCommit }: PathwayStepProps) {
  const paths = buildPaths(s, m);
  const rec = recommendedPathIdx(s);
  const idx = s.pathIdx ?? rec;
  const chosen = paths[idx];
  const loading = planStatus === 'loading';
  const where = locationLabel(s.location);
  const phases = m.goal?.phases ?? [];
  const ok = s.pathIdx !== null && !!s.start;

  return (
    <div className="flex min-h-full flex-col gap-6">
      <StepHeader
        eyebrow="Stage 4 of 6 · Your Personal Pathway"
        title={<>Your pathway to “{m.title}”</>}
        sub="Three phases, each with short weekly activities, a milestone and a moment to reflect. Choose the pace that fits your weeks."
      />
      <StageInfo
        stage={{ ...STAGES[3], duration: `${chosen.weeks} weeks at ${chosen.name.toLowerCase()}`, format: s.format === 'online' ? 'Online' : STAGES[3].format }}
        compact
      />

      {loading && (
        <div role="status" className="flex items-center gap-3 rounded-[14px] bg-bm-orange-soft px-5 py-3.5 text-[15px] text-bm-orange">
          <span className="h-3 w-3 animate-pulse rounded-full bg-bm-orange" aria-hidden />
          Aura is writing your step-by-step pathway{where ? ` for ${where}` : ''}…
        </div>
      )}
      {planStatus === 'error' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-bm-amber px-5 py-3.5 text-[15px] text-bm-amber-ink">
          <span>We couldn’t tailor your activities just now, so this is a general pathway.</span>
          <button type="button" onClick={onRetryPlan} className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-2">
            <RotateCcw className="h-4 w-4" aria-hidden /> Try again
          </button>
        </div>
      )}

      <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
        <legend className="mb-2.5 text-base font-semibold">Choose your pace</legend>
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {paths.map((p, i) => {
            const on = s.pathIdx === i;
            return (
              <button
                key={p.name}
                type="button"
                aria-pressed={on}
                onClick={() => update({ pathIdx: i })}
                className={cn(
                  'flex flex-col items-start gap-2 rounded-[18px] border p-5 text-left',
                  on ? 'border-bm-orange bg-bm-orange-soft shadow-[0_0_0_2px_#D9591C]' : 'border-bm-line bg-bm-paper hover:border-bm-stone',
                )}
              >
                <span className="flex w-full flex-wrap items-center justify-between gap-2">
                  <span className="font-serif text-[28px] leading-none">{p.name}</span>
                  {i === rec && <span className="rounded-full bg-bm-gold px-2.5 py-1 text-xs font-bold text-bm-gold-ink">Recommended for you</span>}
                </span>
                <span className="text-[17px] font-bold">{p.weeks} weeks · <span className="font-normal text-bm-muted">{p.cadence}</span></span>
                <span className="text-sm leading-normal text-bm-muted">{p.desc}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <section aria-labelledby="bm-phases-h" aria-busy={loading} className="flex flex-col gap-3">
        <h2 id="bm-phases-h" className="m-0 text-[13px] font-bold uppercase tracking-[0.08em] text-bm-muted">What your pathway looks like</h2>
        <ol className="m-0 flex list-none flex-col gap-3.5 p-0">
          {phases.map((ph, pi) => {
            const last = ph.tasks[ph.tasks.length - 1];
            return (
              <li key={`${ph.title}-${pi}`} className="flex flex-col gap-3 rounded-[16px] border border-bm-line bg-bm-paper px-5 py-[18px]">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-serif text-2xl">Phase {pi + 1}: {ph.title}</span>
                  <span className="text-sm font-semibold text-bm-muted">{chosen.phases[pi]?.range}</span>
                </div>
                {loading ? (
                  <div className="flex flex-col gap-2">{[0, 1, 2].map((k) => <div key={k} className="h-5 animate-pulse rounded bg-bm-track" aria-hidden />)}</div>
                ) : (
                  <ul className="m-0 grid list-none grid-cols-1 gap-2.5 p-0 md:grid-cols-2">
                    {ph.tasks.map((t) => (
                      <li key={t.title} className="flex flex-col gap-1 rounded-xl bg-bm-cream px-4 py-3">
                        <span className="text-[15px] font-semibold">{t.title}</span>
                        {t.description && <span className="text-sm leading-normal text-bm-muted">{t.description}</span>}
                        {t.where && (
                          <span className="flex gap-1.5 text-sm leading-normal text-bm-orange">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                            <span>{t.where}</span>
                          </span>
                        )}
                        {t.costNote && <span className="text-xs text-bm-muted">Typical cost: {t.costNote}</span>}
                      </li>
                    ))}
                  </ul>
                )}
                {!loading && last && (
                  <div className="flex flex-col gap-1.5 border-t border-bm-line pt-3 text-sm">
                    <span className="flex gap-2"><Flag className="mt-0.5 h-4 w-4 shrink-0 text-bm-orange" aria-hidden /><span><strong>Milestone:</strong> {last.successCriteria || last.title}</span></span>
                    <span className="flex gap-2"><MessageCircleQuestion className="mt-0.5 h-4 w-4 shrink-0 text-bm-orange" aria-hidden /><span><strong>Reflection point:</strong> {REFLECTION_PROMPT}</span></span>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="bm-next-h" className="flex flex-col gap-2 rounded-[14px] bg-bm-sand px-5 py-4 text-[15px] leading-normal">
        <h2 id="bm-next-h" className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">After you start</h2>
        <p className="m-0">
          <strong>Stage 5, around week {progressCheckWeek(chosen.weeks)}:</strong> a 10–15 minute progress assessment compares
          where you are with where you started and recommends what to do next.
        </p>
        <p className="m-0">
          <strong>Stage 6:</strong> carry on independently, or explore working with a professional coach. You can book a
          free, no-obligation discovery call from your dashboard at any time.
        </p>
        {s.format && <p className="m-0 text-sm text-bm-muted">Format: {formatLabel(s.format)}{s.format !== 'online' ? ', with in-person activities where they help' : ''}.</p>}
      </section>

      <div className="flex flex-col gap-[22px]">
        <div className="flex flex-col gap-2.5">
          <div className="text-base font-semibold">When will you start?</div>
          <div className="flex flex-wrap gap-2.5">
            {START_OPTIONS.map((o) => (
              <Chip key={o} on={s.start === o} onClick={() => update({ start: o })}>{o}</Chip>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="bm-why" className="text-base font-semibold">
            Why does this matter to you? <span className="font-normal text-bm-muted">Optional, one line</span>
          </label>
          <input
            id="bm-why"
            value={s.pledge}
            onChange={(e) => update({ pledge: e.target.value })}
            maxLength={200}
            placeholder="For example: to prove to myself I can do hard things"
            className={`h-[50px] ${textFieldClass}`}
          />
        </div>
      </div>

      <StepFooter onBack={() => go(3)}>
        <PrimaryButton onClick={onCommit} disabled={!ok || saving || loading}>
          {saving ? 'Saving your pathway…' : loading ? 'Finishing your pathway…' : s.pathIdx === null ? 'Choose a pace to continue' : 'Start my pathway'}
        </PrimaryButton>
      </StepFooter>
    </div>
  );
}
