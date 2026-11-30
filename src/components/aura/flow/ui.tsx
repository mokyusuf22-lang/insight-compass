import { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { Stage } from '@/lib/journey';

/** Duration, commitment, what happens, what you receive and format for one stage. */
export function StageInfo({ stage, className, compact = false }: { stage: Stage; className?: string; compact?: boolean }) {
  const facts: [string, string][] = [
    ['Duration', stage.duration],
    ['Your commitment', stage.commitment],
    ...(compact ? [] : [['What happens', stage.happens] as [string, string]]),
    ['What you receive', stage.receive],
    ['Format', stage.format],
  ];
  return (
    <dl
      className={cn(
        'm-0 grid grid-cols-1 gap-x-6 gap-y-3 rounded-[14px] border border-bm-line bg-bm-sand px-5 py-4 text-sm sm:grid-cols-2',
        compact ? 'lg:grid-cols-4' : 'lg:grid-cols-5',
        className,
      )}
    >
      {facts.map(([k, v]) => (
        <div key={k} className="flex flex-col gap-0.5">
          <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-bm-muted">{k}</dt>
          <dd className="m-0 leading-snug text-bm-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A labelled group of answers. `hint` sits next to the label in muted text. */
export function Field({ label, hint, children, id }: { label: ReactNode; hint?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <div className="flex flex-col gap-2.5" role="group" aria-labelledby={id}>
      <div id={id} className="text-base font-semibold">
        {label} {hint && <span className="font-normal text-bm-muted">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export const textFieldClass =
  'rounded-xl border border-bm-edge bg-bm-paper px-4 text-base text-bm-ink outline-none focus:outline-2 focus:outline-offset-1 focus:outline-bm-orange';

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('text-[13px] font-bold uppercase tracking-[0.08em] text-bm-orange', className)}>
      {children}
    </div>
  );
}

export function StepHeader({ eyebrow, title, sub }: { eyebrow: ReactNode; title: ReactNode; sub?: ReactNode }) {
  return (
    <header className="flex flex-col gap-2.5">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className="m-0 font-serif text-4xl font-normal leading-[1.02] md:text-5xl">{title}</h1>
      {sub && <p className="m-0 text-[17px] leading-normal text-bm-muted">{sub}</p>}
    </header>
  );
}

export function StepFooter({ onBack, children }: { onBack?: () => void; children: ReactNode }) {
  return (
    <footer className="mt-auto flex items-center justify-between gap-4 border-t border-bm-line pt-5">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="h-[50px] rounded-full border border-bm-edge bg-transparent px-[22px] text-[15px] font-semibold text-bm-ink"
        >
          Back
        </button>
      ) : <span />}
      {children}
    </footer>
  );
}

export function PrimaryButton({ className, disabled, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={cn(
        'h-[50px] shrink-0 rounded-full border-0 px-7 text-base font-semibold transition-colors',
        disabled ? 'cursor-not-allowed bg-bm-disabled text-bm-disabled-ink' : 'bg-bm-ink text-bm-paper hover:bg-black',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Pill toggle used for single- and multi-select answers. */
export function Chip({ on, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(
        'h-[46px] rounded-full border px-5 text-[15px] font-medium transition-colors',
        on ? 'border-bm-ink bg-bm-ink text-bm-paper' : 'border-bm-line bg-bm-paper text-bm-ink hover:border-bm-stone',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Larger selectable card (goals, working styles, support options). */
export function SelectCard({ on, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(
        'flex flex-col items-start rounded-2xl border text-left transition-colors',
        on ? 'border-bm-orange bg-bm-orange text-bm-paper' : 'border-bm-line bg-bm-paper text-bm-ink hover:border-bm-stone',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <div className={cn('font-serif text-[32px] leading-none', className)}>
      Be<span className="text-bm-orange">:</span>More
    </div>
  );
}

/** Full-screen pulse while Aura's AI is writing something. */
export function AnalysingScreen({ title, detail }: { title: string; detail: string }) {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[70vh] flex-col items-center justify-center gap-8 text-center">
      <div className="relative flex h-28 w-28 items-center justify-center" aria-hidden>
        <span className="absolute inset-0 animate-ping rounded-full bg-bm-orange opacity-20" />
        <span className="absolute inset-3 animate-pulse rounded-full bg-bm-orange opacity-40" />
        <span className="relative h-12 w-12 rounded-full bg-bm-orange" />
      </div>
      <div className="flex max-w-[520px] flex-col gap-2">
        <h1 className="m-0 font-serif text-3xl font-normal md:text-4xl">{title}</h1>
        <p className="m-0 text-[17px] text-bm-muted">{detail} This can take up to a minute.</p>
      </div>
    </div>
  );
}
