import { Pencil } from 'lucide-react';
import { ABOUT_PARTS, buildInsights } from '@/lib/auraFlow';
import { STAGES } from '@/lib/journey';
import { StepProps } from './types';
import { PrimaryButton, StageInfo, StepFooter, StepHeader, textFieldClass } from './ui';

interface InsightsStepProps extends StepProps {
  /** Aura is still working out the suggested priorities. */
  analysing: boolean;
  /** Confirmed: move on to going deeper. */
  onConfirm: () => void;
}

function List({ title, items, tone }: { title: string; items: string[]; tone: 'good' | 'warn' | 'plain' }) {
  const box = tone === 'good' ? 'bg-bm-orange-soft' : tone === 'warn' ? 'bg-bm-amber' : 'border border-bm-line bg-bm-paper';
  const head = tone === 'good' ? 'text-bm-orange' : tone === 'warn' ? 'text-bm-amber-ink' : 'text-bm-muted';
  return (
    <section className={`flex flex-col gap-2 rounded-[14px] px-5 py-[18px] ${box}`}>
      <h2 className={`m-0 text-xs font-bold uppercase tracking-[0.08em] ${head}`}>{title}</h2>
      {items.length ? (
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-normal">
          {items.map((t) => <li key={t}>{t}</li>)}
        </ul>
      ) : (
        <p className="m-0 text-[15px] text-bm-muted">Nothing specific yet.</p>
      )}
    </section>
  );
}

export function InsightsStep({ s, m, update, go, analysing, onConfirm }: InsightsStepProps) {
  const ins = buildInsights(s, m);
  const changing = s.accurate === 'no';
  const edits: [string, () => void][] = [
    ['Your goal', () => go(1)],
    ...ABOUT_PARTS.map((label, i): [string, () => void] => [label, () => { update({ aboutIdx: i }); go(2); }]),
  ];

  return (
    <div className="flex min-h-full flex-col gap-[22px]">
      <StepHeader
        eyebrow="Step 3 of 5 · Aura’s findings"
        title="Here’s what Aura understood"
        sub="Your summary of findings and Aura’s recommendation. Check it carefully and tell us if anything is wrong or missing."
      />
      <StageInfo stage={STAGES[2]} compact />

      <section aria-labelledby="bm-summary-h" className="flex flex-col gap-2">
        <h2 id="bm-summary-h" className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">Your summary</h2>
        <p className="m-0 rounded-2xl border border-bm-line bg-bm-paper px-7 py-6 font-serif text-[21px] leading-[1.35] md:text-[24px]">
          {ins.summary}
        </p>
      </section>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        <List title="Strengths to build on" items={ins.strengths} tone="good" />
        <List title="Constraints to work around" items={ins.constraints} tone="plain" />
        <List title="Likely barriers" items={ins.barriers} tone="warn" />
      </div>

      <section aria-labelledby="bm-priorities-h" aria-busy={analysing} className="flex flex-col gap-2.5">
        <h2 id="bm-priorities-h" className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">
          Suggested priorities
        </h2>
        {analysing ? (
          <div role="status" className="flex flex-col gap-3">
            <span className="text-[15px] text-bm-muted">Aura is working out what matters most for “{m.title}”…</span>
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              {[0, 1, 2].map((k) => <div key={k} className="h-[120px] animate-pulse rounded-[14px] bg-bm-track" aria-hidden />)}
            </div>
          </div>
        ) : (
          <ol className="m-0 grid list-none grid-cols-1 gap-3.5 p-0 md:grid-cols-3">
            {ins.priorities.map(([area, , why], i) => (
              <li key={area} className="flex flex-col gap-1.5 rounded-[14px] border border-bm-line bg-bm-paper px-5 py-[18px]">
                <span className="text-[13px] font-bold text-bm-orange">Priority {i + 1}</span>
                <span className="text-base font-bold">{area}</span>
                <span className="text-sm leading-normal text-bm-muted">{why}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="bm-rec-h" className="flex flex-col gap-2 rounded-[14px] bg-bm-orange-soft px-5 py-[18px]">
        <h2 id="bm-rec-h" className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-orange">Aura’s recommendation</h2>
        <p className="m-0 text-[16px] leading-normal">{ins.recommendation}</p>
        <p className="m-0 text-sm text-bm-muted">Next, you can go deeper to sharpen this picture, or go straight to a coach.</p>
      </section>

      {changing && (
        <section aria-labelledby="bm-change-h" className="flex flex-col gap-3 rounded-[14px] border border-bm-line bg-bm-paper px-5 py-[18px]">
          <h2 id="bm-change-h" className="m-0 text-base font-semibold">What would you like to change?</h2>
          <p className="m-0 text-sm text-bm-muted">Go back to any section to change your answers. You’ll come back here afterwards.</p>
          <div className="flex flex-wrap gap-2">
            {edits.map(([label, fn]) => (
              <button
                key={label}
                type="button"
                onClick={fn}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-bm-line px-4 text-sm font-semibold hover:border-bm-stone"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden /> {label}
              </button>
            ))}
          </div>
          <label htmlFor="bm-correction" className="mt-1 text-base font-semibold">
            Or tell Aura what it got wrong or missed
          </label>
          <textarea
            id="bm-correction"
            value={s.correction}
            onChange={(e) => update({ correction: e.target.value })}
            maxLength={500}
            rows={3}
            placeholder="For example: I work nights, so weekday evenings don’t work for me"
            className={`py-3 ${textFieldClass}`}
          />
        </section>
      )}

      <StepFooter onBack={() => go(2)}>
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {changing ? (
            <PrimaryButton onClick={onConfirm} disabled={analysing}>
              {s.correction.trim() ? 'Use my correction and continue' : 'Continue'}
            </PrimaryButton>
          ) : (
            <>
              <button
                type="button"
                onClick={() => update({ accurate: 'no' })}
                className="h-[50px] rounded-full border border-bm-edge px-[22px] text-[15px] font-semibold"
              >
                I would like to change something
              </button>
              <PrimaryButton onClick={() => { update({ accurate: 'yes' }); onConfirm(); }} disabled={analysing}>
                Yes, this reflects my situation
              </PrimaryButton>
            </>
          )}
        </div>
      </StepFooter>
    </div>
  );
}
