import { ArrowRight, Check, ClipboardList, MessageCircleQuestion, RotateCcw, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DEEP_DIVES, DeepDive, DeeperChoice, topDeepDive } from '@/lib/auraFlow';
import { STAGES } from '@/lib/journey';
import { PRIMARY_COACH } from '@/lib/coachProfile';
import { StepProps } from './types';
import { PrimaryButton, StageInfo, StepFooter, StepHeader, textFieldClass } from './ui';

interface DeeperStepProps extends StepProps {
  questionsStatus: 'idle' | 'loading' | 'error';
  onRetryQuestions: () => void;
  onChoose: (choice: DeeperChoice) => void;
  /** Which deep-dive assessments the user has completed (profile flags). */
  done: Partial<Record<DeepDive['flag'], boolean>>;
  onStartAssessment: (d: DeepDive) => void;
}

const OPTIONS: { k: DeeperChoice; title: string; desc: string; time: string; icon: typeof ClipboardList }[] = [
  {
    k: 'questions',
    title: 'Answer a few tailored questions',
    desc: 'Aura asks five questions written for you, to fill the gaps in what it knows about you and your goal.',
    time: 'About 5–10 minutes',
    icon: MessageCircleQuestion,
  },
  {
    k: 'assessment',
    title: 'Take the assessment Aura recommends',
    desc: 'A short, structured assessment, such as your working style, strengths or values, that gives you and your coach a fuller picture.',
    time: 'About 10–20 minutes',
    icon: ClipboardList,
  },
  {
    k: 'coach',
    title: `Go straight to ${PRIMARY_COACH.name}, your coach`,
    desc: 'Skip this step. Aura will put together your final findings from what you’ve told it so far.',
    time: 'No extra time',
    icon: UserRound,
  },
];

export function DeeperStep({ s, m, update, go, questionsStatus, onRetryQuestions, onChoose, done, onStartAssessment }: DeeperStepProps) {
  const themeAreas = (m.goal?.themes ?? []).map(([area]) => area);
  const rec = topDeepDive(themeAreas, s.obstacles, done);
  const anyDone = DEEP_DIVES.some((d) => done[d.flag]);
  const questions = s.tailored?.questions ?? [];
  const answered = s.tailoredAnswers.filter((a) => a.trim()).length;

  const canContinue =
    s.deeper === 'coach'
    || (s.deeper === 'questions' && questionsStatus !== 'loading' && answered > 0)
    || (s.deeper === 'assessment' && anyDone);

  const setAnswer = (i: number, v: string) => {
    const next = [...s.tailoredAnswers];
    while (next.length < questions.length) next.push('');
    next[i] = v;
    update({ tailoredAnswers: next });
  };

  return (
    <div className="flex min-h-full flex-col gap-6">
      <StepHeader
        eyebrow="Step 4 of 5 · Go deeper, or go to a coach"
        title="Would you like to go deeper first?"
        sub="Going deeper helps you, your coach and Aura understand your goal better. It’s optional: you can go straight to a coach instead."
      />
      <StageInfo stage={STAGES[3]} compact />

      <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
        <legend className="mb-2.5 text-base font-semibold">Choose one</legend>
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {OPTIONS.map(({ k, title, desc, time, icon: Icon }) => {
            const on = s.deeper === k;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={on}
                onClick={() => onChoose(k)}
                className={cn(
                  'flex flex-col items-start gap-2 rounded-2xl border p-5 text-left transition-colors',
                  on ? 'border-bm-orange bg-bm-orange text-bm-paper' : 'border-bm-line bg-bm-paper text-bm-ink hover:border-bm-stone',
                )}
              >
                <Icon className={cn('h-5 w-5', on ? 'text-bm-paper' : 'text-bm-orange')} aria-hidden />
                <span className="text-base font-bold">{title}</span>
                <span className={cn('text-sm leading-normal', on ? 'text-bm-orange-mist' : 'text-bm-muted')}>{desc}</span>
                <span className={cn('mt-auto text-xs font-semibold', on ? 'text-bm-orange-pale' : 'text-bm-muted')}>{time}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {s.deeper === 'questions' && (
        <section aria-labelledby="bm-tailored-h" aria-busy={questionsStatus === 'loading'} className="flex flex-col gap-4">
          <div>
            <h2 id="bm-tailored-h" className="m-0 font-serif text-2xl font-normal">Your tailored questions</h2>
            <p className="m-0 mt-1 text-[15px] text-bm-muted">
              Answer as many as you like, in a few lines each. Skip any you’d rather not answer. Your coach will see your answers.
            </p>
          </div>
          {questionsStatus === 'loading' && (
            <div role="status" className="flex flex-col gap-3">
              <span className="text-[15px] text-bm-muted">Aura is writing questions for “{m.title}”…</span>
              {[0, 1, 2].map((k) => <div key={k} className="h-[96px] animate-pulse rounded-[14px] bg-bm-track" aria-hidden />)}
            </div>
          )}
          {questionsStatus === 'error' && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-bm-amber px-5 py-3.5 text-[15px] text-bm-amber-ink">
              <span>Aura couldn’t tailor the questions just now, so these are general ones.</span>
              <button type="button" onClick={onRetryQuestions} className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-2">
                <RotateCcw className="h-4 w-4" aria-hidden /> Try again
              </button>
            </div>
          )}
          {questionsStatus !== 'loading' && (
            <ol className="m-0 flex list-none flex-col gap-4 p-0">
              {questions.map((q, i) => (
                <li key={q} className="flex flex-col gap-2">
                  <label htmlFor={`bm-tq-${i}`} className="text-base font-semibold">
                    <span className="mr-2 text-bm-orange">{i + 1}.</span>{q}
                  </label>
                  <textarea
                    id={`bm-tq-${i}`}
                    value={s.tailoredAnswers[i] ?? ''}
                    onChange={(e) => setAnswer(i, e.target.value)}
                    maxLength={1000}
                    rows={3}
                    className={`py-3 ${textFieldClass}`}
                  />
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {s.deeper === 'assessment' && (
        <section aria-labelledby="bm-assess-h" className="flex flex-col gap-4">
          <h2 id="bm-assess-h" className="m-0 font-serif text-2xl font-normal">Recommended for you</h2>
          <div className="flex flex-col gap-3 rounded-2xl border border-bm-orange bg-bm-paper p-5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-base font-bold">{rec.name}</span>
              <span className="text-sm leading-normal text-bm-muted">{rec.description}</span>
            </div>
            {done[rec.flag] ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-bm-orange"><Check className="h-4 w-4" aria-hidden /> Done</span>
            ) : (
              <button
                type="button"
                onClick={() => onStartAssessment(rec)}
                className="inline-flex h-[46px] shrink-0 items-center gap-2 rounded-full bg-bm-ink px-6 text-[15px] font-semibold text-bm-paper hover:bg-black"
              >
                Start assessment <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
          <p className="m-0 text-sm text-bm-muted">
            When you finish, come back to Aura from your dashboard and your answers will be here. Your other options:
          </p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {DEEP_DIVES.filter((d) => d.id !== rec.id).map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 rounded-[14px] border border-bm-line bg-bm-paper px-4 py-3">
                <span className="flex flex-col">
                  <span className="text-[15px] font-semibold">{d.name}</span>
                  <span className="text-sm text-bm-muted">{d.description}</span>
                </span>
                {done[d.flag] ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-bm-orange"><Check className="h-4 w-4" aria-hidden /> Done</span>
                ) : (
                  <button type="button" onClick={() => onStartAssessment(d)} className="h-10 shrink-0 rounded-full border border-bm-edge px-4 text-sm font-semibold hover:border-bm-ink">
                    Start
                  </button>
                )}
              </li>
            ))}
          </ul>
          {!anyDone && <p className="m-0 text-sm text-bm-muted">Finish an assessment to continue, or choose another option above.</p>}
        </section>
      )}

      <StepFooter onBack={() => go(3)}>
        <PrimaryButton onClick={() => go(5)} disabled={!canContinue}>
          {s.deeper === 'coach' ? 'See my findings' : 'Continue to my final findings'}
        </PrimaryButton>
      </StepFooter>
    </div>
  );
}
