import { AlertTriangle, Pencil } from 'lucide-react';
import { ABOUT_PARTS, buildInsights } from '@/lib/auraFlow';
import { StepProps } from './types';
import { AnalysingScreen, PrimaryButton, StepFooter, StepHeader, textFieldClass } from './ui';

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

  // Aura thinks the goal isn't realistic or safe: ask them to refine it, or keep it knowingly.
  const concern = s.goalCheck && !s.goalCheck.realistic ? s.goalCheck : null;
  const mustDecide = !!concern && s.goalCheckKept !== s.themesKey;

  if (analysing) return <AnalysingScreen title="Aura is reading your answers…" detail={`Writing your summary and priorities for “${m.title}”.`} />;

  return (
    <div className="flex min-h-full flex-col gap-[22px]">
      <StepHeader
        eyebrow="Step 3 of 5 · Aura’s findings"
        title="Here’s what Aura understood"
        sub="Check it and tell us if anything is wrong or missing."
      />

      {concern && (
        <section
          aria-labelledby="bm-goalcheck-h"
          role={mustDecide ? 'alert' : undefined}
          className="flex flex-col gap-3 rounded-2xl border-2 border-bm-amber-ink/30 bg-bm-amber px-6 py-5 text-bm-ink"
        >
          <h2 id="bm-goalcheck-h" className="m-0 flex items-center gap-2 text-lg font-bold text-bm-amber-ink">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden /> Aura has a concern about this goal
          </h2>
          <p className="m-0 text-[16px] leading-normal">{concern.concern}</p>
          {concern.suggestion && (
            <p className="m-0 rounded-xl bg-bm-paper px-4 py-3 text-[15px] leading-normal">
              <span className="font-semibold">A more realistic version: </span>{concern.suggestion}
            </p>
          )}
          {mustDecide ? (
            <>
              <p className="m-0 text-[15px] font-semibold">Would you like to refine your goal?</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => go(1)} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-bm-ink px-5 text-[15px] font-semibold text-bm-paper">
                  <Pencil className="h-4 w-4" aria-hidden /> Refine my goal
                </button>
                <button type="button" onClick={() => { update({ aboutIdx: 0 }); go(2); }} className="inline-flex h-11 items-center gap-1.5 rounded-full border border-bm-edge bg-bm-paper px-5 text-[15px] font-semibold">
                  Change my timeline or time
                </button>
                <button type="button" onClick={() => update({ goalCheckKept: s.themesKey })} className="inline-flex h-11 items-center rounded-full px-4 text-[15px] font-semibold underline underline-offset-2">
                  Keep my goal as it is
                </button>
              </div>
            </>
          ) : (
            <p className="m-0 text-sm text-bm-amber-ink">You chose to keep your goal as it is. You can talk it through with your coach.</p>
          )}
        </section>
      )}

      <section aria-labelledby="bm-summary-h" className="flex flex-col gap-2">
        <h2 id="bm-summary-h" className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">Your summary</h2>
        <p className="m-0 rounded-2xl border border-bm-line bg-bm-paper px-7 py-6 font-serif text-[18px] leading-[1.5] md:text-[20px]">
          {ins.summary}
        </p>
      </section>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        <List title="Strengths to build on" items={ins.strengths} tone="good" />
        <List title="Constraints to work around" items={ins.constraints} tone="plain" />
        <List title="Likely barriers" items={ins.barriers} tone="warn" />
      </div>

      <section aria-labelledby="bm-priorities-h" className="flex flex-col gap-2.5">
        <h2 id="bm-priorities-h" className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">
          Suggested priorities
        </h2>
        <ol className="m-0 grid list-none grid-cols-1 gap-3.5 p-0 md:grid-cols-3">
            {ins.priorities.map(([area, , why], i) => (
              <li key={area} className="flex flex-col gap-1.5 rounded-[14px] border border-bm-line bg-bm-paper px-5 py-[18px]">
                <span className="text-[13px] font-bold text-bm-orange">Priority {i + 1}</span>
                <span className="text-base font-bold">{area}</span>
                <span className="text-sm leading-normal text-bm-muted">{why}</span>
              </li>
            ))}
          </ol>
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
            <PrimaryButton onClick={onConfirm} disabled={analysing || mustDecide}>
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
              <PrimaryButton onClick={() => { update({ accurate: 'yes' }); onConfirm(); }} disabled={analysing || mustDecide}>
                Yes, this reflects my situation
              </PrimaryButton>
            </>
          )}
        </div>
      </StepFooter>
    </div>
  );
}
