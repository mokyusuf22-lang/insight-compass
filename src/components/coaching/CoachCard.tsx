import { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CoachProfile, PRIMARY_COACH, missingCoachDetails } from '@/lib/coachProfile';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="m-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      {children}
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
      {items.map((h) => (
        <li key={h} className="flex gap-2 text-sm">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
          <span>{h}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Who the coach is. `compact` shows the header and bio only; the full card shows
 * credentials, boundaries, formats and testimonials. Empty fields are never shown.
 */
export function CoachCard({
  coach = PRIMARY_COACH,
  compact = false,
  className,
}: {
  coach?: CoachProfile;
  compact?: boolean;
  className?: string;
}) {
  const missing = import.meta.env.DEV && !compact ? missingCoachDetails(coach) : [];
  return (
    <div className={cn('flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 text-left', className)}>
      <div className="flex items-center gap-4">
        {coach.photo ? (
          <img src={coach.photo} alt={`${coach.name}, ${coach.title}`} className="h-16 w-16 shrink-0 rounded-full object-cover" />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-accent text-2xl font-bold text-accent-foreground" aria-hidden>
            {coach.name[0]?.toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <p className="m-0 font-serif text-xl font-semibold leading-tight">{coach.name}</p>
          <p className="m-0 text-sm text-muted-foreground">{coach.title}</p>
        </div>
      </div>
      <p className="m-0 text-sm leading-relaxed text-foreground">{coach.bio}</p>

      {!compact && (
        <>
          {(coach.qualifications.length > 0 || coach.experience || coach.memberships.length > 0) && (
            <Section title="Qualifications and experience">
              <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
                {coach.qualifications.map((q) => <li key={q.name}>{q.name} <span className="text-muted-foreground">({q.body})</span></li>)}
                {coach.memberships.map((m) => <li key={m}>{m}</li>)}
                {coach.experience && <li>{coach.experience}</li>}
              </ul>
            </Section>
          )}
          <Section title="Areas of expertise"><Bullets items={coach.helpsWith} /></Section>
          <Section title="How coaching works"><p className="m-0 text-sm leading-relaxed">{coach.approach}</p></Section>
          <Section title="Format and availability">
            <p className="m-0 text-sm leading-relaxed">
              {coach.formats.join(', ')}{coach.location ? `. In person in ${coach.location}` : ''}. {coach.availability}
            </p>
          </Section>
          {(coach.safeguarding || coach.insurance) && (
            <Section title="Safeguarding and insurance">
              <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
                {coach.safeguarding && <li>{coach.safeguarding}</li>}
                {coach.insurance && <li>{coach.insurance}</li>}
              </ul>
            </Section>
          )}
          <Section title="Professional boundaries">
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm leading-relaxed">
              {coach.boundaries.map((b) => <li key={b}>{b}</li>)}
            </ul>
          </Section>
          {coach.testimonials.length > 0 && (
            <Section title="What clients say">
              <div className="flex flex-col gap-3">
                {coach.testimonials.map((t) => (
                  <figure key={t.quote} className="m-0 rounded-xl bg-secondary/40 p-4">
                    <blockquote className="m-0 text-sm italic leading-relaxed">“{t.quote}”</blockquote>
                    <figcaption className="mt-2 text-xs text-muted-foreground">{t.attribution}</figcaption>
                  </figure>
                ))}
              </div>
              <p className="m-0 text-xs text-muted-foreground">Shared with clients’ permission.</p>
            </Section>
          )}
          {missing.length > 0 && (
            <p className="m-0 rounded-lg border border-dashed border-amber-500 bg-amber-50 p-3 text-xs text-amber-900">
              Development only: the coach profile is missing {missing.join(', ')}. Fill these in src/lib/coachProfile.ts.
            </p>
          )}
        </>
      )}
    </div>
  );
}
