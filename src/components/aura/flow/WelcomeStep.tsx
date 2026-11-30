import { useState } from 'react';
import { Link } from 'react-router-dom';
import { recordConsents } from '@/lib/consent';
import { PROPOSITION, STAGES } from '@/lib/journey';
import { StepProps } from './types';
import { Wordmark } from './ui';

export function WelcomeStep({ s, update, go }: StepProps) {
  const [agreed, setAgreed] = useState(false);
  const [showError, setShowError] = useState(false);

  const start = () => {
    if (!agreed) { setShowError(true); return; }
    // Saved in the background; a failed save is logged and shouldn't block the user.
    void recordConsents([
      { type: 'ai_processing', granted: true },
      { type: 'sensitive_data', granted: true },
    ]);
    go(1);
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      <div className="flex flex-col justify-between gap-10 px-6 py-10 md:px-16 md:py-14">
        <Wordmark className="text-[34px]" />
        <div className="flex flex-col gap-6">
          <h1 className="m-0 font-serif text-[44px] font-normal leading-[1.02] tracking-[-0.015em] md:text-[60px]">
            Understand your goal. Then get the right coach for <em className="text-bm-orange">you</em>.
          </h1>
          <p className="m-0 max-w-[500px] text-lg leading-relaxed text-bm-muted">{PROPOSITION.who}</p>
          <ul className="m-0 flex max-w-[500px] list-none flex-col gap-2 p-0 text-[15px] leading-normal">
            <li><strong>How it works:</strong> {PROPOSITION.how}</li>
            <li><strong>What you receive:</strong> {PROPOSITION.receive}</li>
            <li><strong>Time needed:</strong> {PROPOSITION.commitment}</li>
          </ul>
          <form
            className="flex max-w-[500px] flex-col gap-2.5"
            onSubmit={(e) => { e.preventDefault(); start(); }}
          >
            <label htmlFor="bm-name" className="text-sm font-semibold">What should we call you?</label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                id="bm-name"
                value={s.name}
                onChange={(e) => update({ name: e.target.value })}
                placeholder="Your first name"
                autoComplete="given-name"
                className="h-[52px] min-w-0 flex-grow rounded-full border border-bm-edge bg-bm-paper px-[18px] text-base text-bm-ink outline-none focus:outline-2 focus:outline-offset-1 focus:outline-bm-orange"
              />
              <button type="submit" className="h-[52px] rounded-full bg-bm-ink px-[26px] text-base font-semibold text-bm-paper hover:bg-black">
                Let’s start
              </button>
            </div>
            <label className="mt-2 flex items-start gap-2.5 text-[13px] leading-snug text-bm-muted">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => { setAgreed(e.target.checked); setShowError(false); }}
                aria-invalid={showError}
                aria-describedby={showError ? 'bm-consent-error' : undefined}
                className="mt-0.5 h-4 w-4 flex-shrink-0 accent-[hsl(var(--accent))]"
              />
              <span>
                I agree that Aura can use my answers to prepare my findings, and that my coach can see them. That includes
                how I rate my health and any optional personal details I choose to share. Findings are written by AI (Claude, by Anthropic, or a backup
                AI provider if Claude is unavailable), so my answers are sent to them for that purpose only. My gender and
                ethnic group are never sent. <Link to="/privacy" target="_blank" className="underline hover:text-bm-ink">How we use your data</Link>
              </span>
            </label>
            {showError && (
              <p id="bm-consent-error" role="alert" className="m-0 text-sm text-red-700">
                Please tick the box to continue.
              </p>
            )}
          </form>
        </div>
        <p className="m-0 text-[13px] text-bm-muted">
          Be:More offers coaching and planning support. It is not a substitute for medical, psychological or emergency care.
        </p>
      </div>
      <div className="flex flex-col justify-center gap-7 bg-bm-orange px-6 py-12 text-bm-paper md:px-16 md:py-[72px]">
        <div className="text-[13px] font-bold uppercase tracking-[0.1em] text-bm-orange-pale">What happens</div>
        <ol className="m-0 flex list-none flex-col gap-5 p-0">
          {STAGES.map((st) => (
            <li key={st.n} className="flex items-baseline gap-5">
              <span className="w-8 shrink-0 font-serif text-[38px] leading-none text-bm-gold">{st.n}</span>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <span className="text-lg font-semibold">{st.title}</span>
                  <span className="text-[13px] text-bm-orange-pale">{st.by === 'Aura' ? 'From Aura' : 'From you'} · {st.duration}</span>
                </div>
                <div className="text-[15px] leading-normal text-bm-orange-mist">{st.receive}</div>
              </div>
            </li>
          ))}
        </ol>
        <p className="m-0 text-[15px] leading-normal text-bm-orange-mist">
          Then you’ll be ready to work with your coach, starting with a free discovery call. You can stop and come back at any point.
        </p>
      </div>
    </div>
  );
}
