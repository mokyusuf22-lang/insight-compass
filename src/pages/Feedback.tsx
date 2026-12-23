import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { BrandLogo } from '@/components/BrandLogo';
import { PrimaryButton, textFieldClass } from '@/components/aura/flow/ui';
import {
  SURVEY, SURVEY_INTRO, SURVEY_PRIVACY, SURVEY_TIME, SURVEY_TITLE, SurveyAnswers, SurveyQuestion, answeredCount,
} from '@/lib/feedbackSurvey';

const OTHER = 'Other';

/** Works signed in or not, so the link in the survey email opens on any device. */
export default function Feedback() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const source = params.get('from') === 'email' ? 'email' : 'app';
  const [a, setA] = useState<SurveyAnswers>({});
  const [other, setOther] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [alreadyDone, setAlreadyDone] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from('feedback_status' as never).select('completed_at').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => { if ((data as { completed_at?: string } | null)?.completed_at) setAlreadyDone(true); });
  }, [user]);

  const set = (id: string, v: SurveyAnswers[string]) => setA((prev) => ({ ...prev, [id]: v }));

  const submit = async () => {
    const answers: SurveyAnswers = { ...a };
    for (const [id, text] of Object.entries(other)) {
      const picked = answers[id];
      if (Array.isArray(picked) && picked.includes(OTHER)) {
        answers[id] = [...picked.filter((x) => x !== OTHER), `${OTHER}: ${text.trim()}`];
      }
    }
    setSending(true);
    const { error } = await supabase.rpc('submit_feedback' as never, { p_answers: answers, p_source: source } as never);
    setSending(false);
    if (error) {
      console.error('submit_feedback failed:', error);
      toast.error('We couldn’t send your feedback just now. Please try again.');
      return;
    }
    setDone(true);
    window.scrollTo({ top: 0 });
  };

  const sections = [...new Set(SURVEY.map((q) => q.section))];
  const count = answeredCount(a);

  return (
    <div className="min-h-screen bg-bm-cream font-sans text-bm-ink">
      <header className="border-b border-bm-line px-6 py-5 text-center">
        <Link to="/" aria-label="Be:More home" className="inline-flex"><BrandLogo /></Link>
      </header>
      <main className="mx-auto flex w-full max-w-[760px] flex-col gap-8 px-5 py-10 md:px-8">
        {done || alreadyDone ? (
          <section role="status" className="flex flex-col items-center gap-4 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-bm-orange text-bm-paper">
              <Check className="h-7 w-7" aria-hidden />
            </span>
            <h1 className="m-0 font-serif text-4xl font-normal">Thank you for sharing your feedback.</h1>
            <p className="m-0 max-w-[480px] text-[17px] text-bm-muted">
              {alreadyDone && !done ? 'You’ve already answered this survey. ' : ''}It helps us improve Be:More for everyone.
            </p>
            <Link to={user ? '/welcome' : '/'} className="mt-2 inline-flex h-[46px] items-center rounded-full bg-bm-ink px-6 text-[15px] font-semibold text-bm-paper hover:bg-black">
              {user ? 'Back to my dashboard' : 'Go to Be:More'}
            </Link>
          </section>
        ) : (
          <>
            <header className="flex flex-col gap-3">
              <div className="text-[13px] font-bold uppercase tracking-[0.08em] text-bm-orange">BeMore Coaching</div>
              <h1 className="m-0 font-serif text-4xl font-normal leading-[1.05] md:text-5xl">{SURVEY_TITLE}</h1>
              <p className="m-0 text-[17px] leading-normal text-bm-muted">{SURVEY_INTRO}</p>
              <p className="m-0 text-[15px] text-bm-muted">
                <strong className="text-bm-ink">About {SURVEY_TIME}.</strong> Every question is optional. {SURVEY_PRIVACY}
              </p>
            </header>

            <form className="flex flex-col gap-10" onSubmit={(e) => { e.preventDefault(); submit(); }}>
              {sections.map((section) => (
                <section key={section} aria-label={section} className="flex flex-col gap-6">
                  <h2 className="m-0 border-b border-bm-line pb-2 font-serif text-2xl font-normal">{section}</h2>
                  {SURVEY.filter((q) => q.section === section).map((q) => (
                    <Question
                      key={q.id}
                      q={q}
                      n={SURVEY.indexOf(q) + 1}
                      value={a[q.id]}
                      onChange={(v) => set(q.id, v)}
                      otherText={other[q.id] ?? ''}
                      onOther={(t) => setOther((prev) => ({ ...prev, [q.id]: t }))}
                    />
                  ))}
                </section>
              ))}
              <div className="flex flex-wrap items-center gap-4 border-t border-bm-line pt-6">
                <PrimaryButton type="submit" disabled={sending || count === 0}>
                  {sending ? 'Sending…' : 'Send my feedback'}
                </PrimaryButton>
                <span className="text-sm text-bm-muted">
                  {count === 0 ? 'Answer at least one question to send.' : `${count} of ${SURVEY.length} answered`}
                </span>
              </div>
            </form>
          </>
        )}
      </main>
    </div>
  );
}

function Question({ q, n, value, onChange, otherText, onOther }: {
  q: SurveyQuestion; n: number; value: SurveyAnswers[string] | undefined;
  onChange: (v: SurveyAnswers[string]) => void; otherText: string; onOther: (t: string) => void;
}) {
  const labelId = `fb-${q.id}`;
  const head = (
    <div className="flex flex-col gap-1">
      <span id={labelId} className="text-[17px] font-semibold leading-snug">{n}. {q.text}</span>
      <span className="text-sm text-bm-muted">{q.hint}</span>
    </div>
  );
  const pill = (on: boolean) => cn(
    'rounded-full border px-4 py-2.5 text-left text-[15px] transition-colors',
    on ? 'border-bm-ink bg-bm-ink text-bm-paper' : 'border-bm-line bg-bm-paper hover:border-bm-stone',
  );

  if (q.kind === 'single') {
    return (
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-col gap-3">
        {head}
        <div className="flex flex-wrap gap-2">
          {q.options.map((o) => (
            <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(value === o ? '' : o)} className={pill(value === o)}>
              {o}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (q.kind === 'multi') {
    const picked = Array.isArray(value) ? value : [];
    const toggle = (o: string) => onChange(picked.includes(o) ? picked.filter((x) => x !== o) : [...picked, o]);
    const options = q.other ? [...q.options, OTHER] : q.options;
    return (
      <div role="group" aria-labelledby={labelId} className="flex flex-col gap-3">
        {head}
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <button key={o} type="button" aria-pressed={picked.includes(o)} onClick={() => toggle(o)} className={pill(picked.includes(o))}>
              {o === OTHER ? 'Other (please specify)' : o}
            </button>
          ))}
        </div>
        {picked.includes(OTHER) && (
          <input
            aria-label="Other: please specify"
            value={otherText}
            onChange={(e) => onOther(e.target.value)}
            maxLength={200}
            placeholder="Please specify"
            className={`h-12 ${textFieldClass}`}
          />
        )}
      </div>
    );
  }

  if (q.kind === 'grid') {
    const rows = (value && !Array.isArray(value) && typeof value === 'object') ? value : {};
    const setRow = (r: string, c: string) => onChange({ ...rows, [r]: c });
    return (
      <div role="group" aria-labelledby={labelId} className="flex flex-col gap-3">
        {head}
        <div className="overflow-x-auto rounded-[14px] border border-bm-line bg-bm-paper">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr>
                <th scope="col" className="p-3 text-left font-semibold">Development area</th>
                {q.columns.map((c) => <th key={c} scope="col" className="p-2 text-center font-semibold">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {q.rows.map((r) => (
                <tr key={r} className="border-t border-bm-line">
                  <th scope="row" className="p-3 text-left font-normal">{r}</th>
                  {q.columns.map((c) => (
                    <td key={c} className="p-2 text-center">
                      <input
                        type="radio"
                        name={`${q.id}-${r}`}
                        aria-label={`${r}: ${c}`}
                        checked={rows[r] === c}
                        onChange={() => setRow(r, c)}
                        className="h-4 w-4 accent-[hsl(var(--accent))]"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (q.kind === 'scale') {
    const nums = Array.from({ length: q.max - q.min + 1 }, (_, i) => String(q.min + i));
    return (
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-col gap-3">
        {head}
        <div className="flex flex-wrap gap-1.5">
          {nums.map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={value === v}
              onClick={() => onChange(value === v ? '' : v)}
              className={cn('h-11 w-11 rounded-full border text-[15px] font-semibold transition-colors',
                value === v ? 'border-bm-orange bg-bm-orange text-bm-paper' : 'border-bm-line bg-bm-paper hover:border-bm-stone')}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="flex max-w-[560px] justify-between text-xs text-bm-muted">
          <span>{q.min} = {q.minLabel}</span><span>{q.max} = {q.maxLabel}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={labelId + '-t'} className="flex flex-col gap-1">
        <span id={labelId} className="text-[17px] font-semibold leading-snug">{n}. {q.text}</span>
        <span className="text-sm text-bm-muted">{q.hint}</span>
      </label>
      <textarea
        id={labelId + '-t'}
        rows={4}
        maxLength={2000}
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(e.target.value)}
        className={`py-3 ${textFieldClass}`}
      />
    </div>
  );
}
