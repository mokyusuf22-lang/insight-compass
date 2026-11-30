import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import {
  ABOUT_PARTS, AGE_RANGES, COMMITMENTS, ETHNICITIES, FORMATS, GENDERS, HOURS, LEVELS, OBSTACLES, Personal,
  SENSITIVE_WHEEL, STYLES, TIMELINES, VALUES, WHEEL_SKIPPED, aboutPartDone, emptyPersonal,
} from '@/lib/auraFlow';
import { STAGES } from '@/lib/journey';
import { getCountries, guessCountryCode } from '@/data/countries';
import { StepProps } from './types';
import { Chip, Field, PrimaryButton, SelectCard, StageInfo, StepFooter, StepHeader, textFieldClass } from './ui';

type NumKey = 'level' | 'timeline' | 'hours';

const selectClass =
  'h-[46px] rounded-full border border-bm-line bg-bm-paper px-5 text-[15px] text-bm-ink outline-none focus:outline-2 focus:outline-offset-1 focus:outline-bm-orange';

const TITLES = [
  'Where are you starting from?',
  'How balanced does life feel right now?',
  'How do you work best?',
  'What drives you?',
  'A little more about you',
];
const SUBS = [
  'So Aura understands your real life: your starting point, your time and what gets in the way.',
  'Rate each area from 1 (struggling) to 5 (going well). Aura uses this to spot what will support or squeeze your goal.',
  'Pick the one that sounds most like you. It helps Aura and your coach understand how you work best.',
  'Choose up to three. They help show what will keep you going.',
  'Every question here is optional. Skip any you’d rather not answer.',
];

export function AboutStep({ s, update, go }: StepProps) {
  const countries = useMemo(getCountries, []);
  // Offer the browser's locale as a suggestion at the top of the list, but never pre-fill it.
  const suggested = useMemo(() => {
    const code = guessCountryCode();
    return code ? countries.find((c) => c.code === code) ?? null : null;
  }, [countries]);

  const idx = s.aboutIdx;
  const done = ABOUT_PARTS.map((_, i) => aboutPartDone(s, i));
  const unlocked = ABOUT_PARTS.map((_, i) => done.slice(0, i).every(Boolean));
  const setIdx = (i: number) => { update({ aboutIdx: i }); window.scrollTo({ top: 0 }); };
  const setPersonal = (patch: Partial<Personal>) => update({ personal: { ...s.personal, ...patch } });

  const numGroup = (label: string, key: NumKey, opts: { v: number; label: string }[]) => (
    <Field label={label} id={`bm-${key}`}>
      <div className="flex flex-wrap gap-2.5">
        {opts.map((o) => (
          <Chip key={o.v} on={s[key] === o.v} onClick={() => update({ [key]: o.v })}>{o.label}</Chip>
        ))}
      </div>
    </Field>
  );

  const multi = (list: string[], value: string[], set: (v: string[]) => void) => (
    <div className="flex flex-wrap gap-2.5">
      {list.map((o) => {
        const on = value.includes(o);
        return <Chip key={o} on={on} onClick={() => set(on ? value.filter((x) => x !== o) : [...value, o])}>{o}</Chip>;
      })}
    </div>
  );

  const single = (list: string[], value: string, set: (v: string) => void) => (
    <div className="flex flex-wrap gap-2.5">
      {list.map((o) => (
        <Chip key={o} on={value === o} onClick={() => set(value === o ? '' : o)}>{o}</Chip>
      ))}
    </div>
  );

  const setCountry = (code: string) => {
    const c = countries.find((x) => x.code === code);
    update({ location: c ? { countryCode: c.code, country: c.name, city: s.location?.city ?? '' } : null });
  };

  const last = idx === ABOUT_PARTS.length - 1;

  return (
    <div className="flex min-h-full flex-col gap-6">
      <StepHeader
        eyebrow={`Step 2 of 5 · Understanding You · Part ${idx + 1} of ${ABOUT_PARTS.length}`}
        title={TITLES[idx]}
        sub={SUBS[idx]}
      />
      {idx === 0 && <StageInfo stage={STAGES[1]} compact />}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="About you">
        {ABOUT_PARTS.map((label, i) => {
          const cur = idx === i;
          const complete = done[i] && !cur && (i < 4 || s.maxStep > 2);
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={cur}
              disabled={!unlocked[i]}
              onClick={() => setIdx(i)}
              className={cn(
                'flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold disabled:cursor-not-allowed',
                cur ? 'border-bm-ink bg-bm-ink text-bm-paper'
                  : complete ? 'border-bm-orange-soft bg-bm-orange-soft text-bm-orange'
                  : unlocked[i] ? 'border-bm-line bg-transparent text-bm-ink' : 'border-bm-line bg-transparent text-bm-muted',
              )}
            >
              {i + 1} · {label}
            </button>
          );
        })}
      </div>

      {idx === 0 && (
        <div className="flex flex-col gap-[26px]">
          <Field label="Where are you based?" id="bm-where">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <label htmlFor="bm-country" className="sr-only">Country</label>
              <select
                id="bm-country"
                value={s.location?.countryCode ?? ''}
                onChange={(e) => setCountry(e.target.value)}
                className={`${selectClass} sm:w-72 ${s.location ? '' : 'text-bm-muted'}`}
              >
                <option value="" disabled>Choose your country</option>
                {suggested && <option value={suggested.code}>{suggested.name} (suggested)</option>}
                {countries.filter((c) => c.code !== suggested?.code).map((c) => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
              <label htmlFor="bm-city" className="sr-only">Town or city (optional)</label>
              <input
                id="bm-city"
                value={s.location?.city ?? ''}
                disabled={!s.location}
                maxLength={80}
                autoComplete="address-level2"
                placeholder="Town or city (optional)"
                onChange={(e) => s.location && update({ location: { ...s.location, city: e.target.value } })}
                className={`${selectClass} sm:w-72 disabled:opacity-50`}
              />
            </div>
            <p className="m-0 text-sm text-bm-muted">Used to point you to the right official bodies and how to find local options. Aura never names businesses.</p>
          </Field>
          {numGroup('How much experience do you have with this goal?', 'level', LEVELS)}
          {numGroup('When do you want to get there?', 'timeline', TIMELINES)}
          {numGroup('How much time can you give it each week?', 'hours', HOURS)}

          <Field label="How confident do you feel about reaching this goal?" hint="1 = not at all, 10 = completely" id="bm-confidence">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="bm-confidence">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={s.confidence === n}
                  aria-label={`Confidence ${n} out of 10`}
                  onClick={() => update({ confidence: n })}
                  className={cn(
                    'h-11 w-11 rounded-full border-[1.5px] text-sm font-bold',
                    s.confidence === n ? 'border-bm-orange bg-bm-orange text-bm-paper' : 'border-bm-line bg-bm-paper text-bm-ink',
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          </Field>

          <Field label="How would you prefer to work on it?" id="bm-format">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {FORMATS.map((f) => {
                const on = s.format === f.k;
                return (
                  <SelectCard key={f.k} on={on} onClick={() => update({ format: f.k })} className="gap-1 px-[18px] py-3.5">
                    <span className="text-base font-bold">{f.label}</span>
                    <span className={cn('text-sm leading-snug', on ? 'text-bm-orange-mist' : 'text-bm-muted')}>{f.desc}</span>
                  </SelectCard>
                );
              })}
            </div>
          </Field>

          <Field label="What else is on your plate at the moment?" hint="Optional, pick any" id="bm-commitments">
            {multi(COMMITMENTS, s.commitments, (v) => update({ commitments: v }))}
          </Field>

          <Field label="What usually gets in the way?" hint="Optional, pick any" id="bm-obstacles">
            {multi(OBSTACLES, s.obstacles, (v) => update({ obstacles: v }))}
          </Field>
        </div>
      )}

      {idx === 1 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-x-10">
          {Object.keys(s.wheel).map((d) => {
            const v = s.wheel[d];
            const skipped = v === WHEEL_SKIPPED;
            return (
              <div key={d} className="flex flex-col gap-2.5 rounded-[14px] border border-bm-line bg-bm-paper px-[18px] py-4">
                <div className="flex justify-between text-base font-semibold">
                  <span>{d}</span>
                  <span className="text-bm-orange">{skipped ? 'Skipped' : v ? `${v} / 5` : 'Not rated'}</span>
                </div>
                <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={d}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={v === n}
                      aria-label={`${d}: ${n} out of 5`}
                      onClick={() => update({ wheel: { ...s.wheel, [d]: n } })}
                      className={cn(
                        'h-11 w-11 rounded-full border-[1.5px] text-sm font-bold',
                        n <= v ? 'border-bm-orange bg-bm-orange text-bm-paper' : 'border-bm-line bg-bm-paper text-bm-ink',
                      )}
                    >
                      {n}
                    </button>
                  ))}
                  {SENSITIVE_WHEEL.has(d) && (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={skipped}
                      onClick={() => update({ wheel: { ...s.wheel, [d]: WHEEL_SKIPPED } })}
                      className={cn(
                        'h-11 rounded-full border-[1.5px] px-4 text-sm font-semibold',
                        skipped ? 'border-bm-ink bg-bm-ink text-bm-paper' : 'border-bm-line bg-bm-paper text-bm-muted',
                      )}
                    >
                      Prefer not to say
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {idx === 2 && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {STYLES.map((c) => {
            const on = s.style === c.k;
            return (
              <SelectCard key={c.k} on={on} onClick={() => update({ style: c.k })} className="gap-2 px-6 py-[22px]">
                <span className="font-serif text-[32px] leading-none">{c.name}</span>
                <span className={cn('text-base leading-normal', on ? 'text-bm-orange-mist' : 'text-bm-muted')}>“{c.desc}”</span>
              </SelectCard>
            );
          })}
        </div>
      )}

      {idx === 3 && (
        <div className="flex flex-col gap-3.5">
          <div className="text-[15px] font-semibold text-bm-muted">Pick up to 3 · {s.values.length} of 3 chosen</div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {VALUES.map((v) => {
              const on = s.values.includes(v);
              const full = !on && s.values.length >= 3;
              return (
                <button
                  key={v}
                  type="button"
                  aria-pressed={on}
                  aria-disabled={full}
                  onClick={() => {
                    if (on) update({ values: s.values.filter((x) => x !== v) });
                    else if (!full) update({ values: [...s.values, v] });
                  }}
                  className={cn(
                    'h-16 rounded-[14px] border font-serif text-2xl',
                    on ? 'border-bm-orange bg-bm-orange text-bm-paper'
                      : full ? 'cursor-not-allowed border-bm-line bg-bm-paper text-bm-muted'
                      : 'border-bm-line bg-bm-paper text-bm-ink hover:border-bm-stone',
                  )}
                >
                  {v}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {idx === 4 && (
        <div className="flex flex-col gap-[26px]">
          <div className="rounded-[14px] bg-bm-orange-soft px-5 py-4 text-[15px] leading-normal">
            <strong>Why we ask.</strong> Your age range and anything you’d like us to adapt for help Aura and your
            coach support you well. Your gender and ethnic group are <strong>never used in your findings</strong> and
            never sent to an AI provider. We only use them, in anonymous totals, to check Be:More works fairly for
            everyone.
          </div>
          <Field label="Age range" hint="Optional" id="bm-age">
            {single(AGE_RANGES, s.personal.ageRange, (v) => setPersonal({ ageRange: v }))}
          </Field>
          <Field label="Gender" hint="Optional" id="bm-gender">
            {single(GENDERS, s.personal.gender, (v) => setPersonal({ gender: v, genderSelf: v === GENDERS[3] ? s.personal.genderSelf : '' }))}
            {s.personal.gender === GENDERS[3] && (
              <>
                <label htmlFor="bm-gender-self" className="sr-only">Describe your gender</label>
                <input
                  id="bm-gender-self"
                  value={s.personal.genderSelf}
                  onChange={(e) => setPersonal({ genderSelf: e.target.value })}
                  maxLength={60}
                  placeholder="In your own words"
                  className={`h-[46px] sm:w-80 ${textFieldClass}`}
                />
              </>
            )}
          </Field>
          <Field label="Ethnic group" hint="Optional" id="bm-ethnicity">
            {single(ETHNICITIES, s.personal.ethnicity, (v) => setPersonal({ ethnicity: v }))}
          </Field>
          <div className="flex flex-col gap-2.5">
            <label htmlFor="bm-access" className="text-base font-semibold">
              Is there anything you’d like Aura and your coach to take into account? <span className="font-normal text-bm-muted">Optional</span>
            </label>
            <textarea
              id="bm-access"
              value={s.personal.accessNeeds}
              onChange={(e) => setPersonal({ accessNeeds: e.target.value })}
              maxLength={400}
              rows={3}
              placeholder="For example a disability, a long-term health condition, neurodivergence, or needing activities you can do at home"
              className={`py-3 ${textFieldClass}`}
            />
          </div>
        </div>
      )}

      <StepFooter onBack={() => (idx > 0 ? setIdx(idx - 1) : go(1))}>
        <div className="flex flex-wrap items-center justify-end gap-3">
          {!last && s.maxStep >= 3 && done.slice(0, 4).every(Boolean) && (
            <button type="button" onClick={() => go(3)} className="text-[15px] font-semibold text-bm-muted underline underline-offset-2">
              Back to my findings
            </button>
          )}
          {last && (
            <button type="button" onClick={() => { update({ personal: emptyPersonal() }); go(3); }} className="text-[15px] font-semibold text-bm-muted underline underline-offset-2">
              Skip this part
            </button>
          )}
          <PrimaryButton
            disabled={!done[idx]}
            onClick={() => (last ? go(3) : setIdx(idx + 1))}
          >
            {last ? 'See Aura’s findings' : 'Next'}
          </PrimaryButton>
        </div>
      </StepFooter>
    </div>
  );
}
