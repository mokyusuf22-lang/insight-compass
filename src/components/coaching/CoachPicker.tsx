import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Clock, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CoachProfile, CoachRequirements, matchCoaches } from '@/lib/coachProfile';
import { CoachAvatar } from './CoachAvatar';

/**
 * Coaches who meet the client's requirements. Only live coaches can be chosen; the rest show
 * as "Coming soon". Arrow keys aren't wired up, so each option is a normal button in tab order.
 */
export function CoachPicker({
  coaches,
  requirements,
  selectedId,
  onSelect,
  className,
}: {
  /** Everyone who could be listed (from useCoachDirectory). */
  coaches: CoachProfile[];
  requirements: CoachRequirements;
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
}) {
  const matches = matchCoaches(requirements, coaches);
  return (
    <div role="radiogroup" aria-label="Coaches who suit your goal" className={cn('grid grid-cols-1 gap-3 md:grid-cols-2', className)}>
      {matches.map(({ coach, reasons, note }) => {
        const on = selectedId === coach.id;
        return (
          <div key={coach.id} className="flex flex-col">
          <button
            type="button"
            role="radio"
            aria-checked={on}
            aria-disabled={!coach.live}
            onClick={() => coach.live && onSelect(coach.id)}
            className={cn(
              'relative flex gap-4 rounded-2xl border bg-bm-paper p-4 text-left transition-colors',
              coach.live ? 'border-bm-line hover:border-bm-stone' : 'cursor-not-allowed border-dashed border-bm-line opacity-75',
              on && 'border-bm-ink ring-2 ring-bm-ink',
            )}
          >
            <CoachAvatar coach={coach} />
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-serif text-xl leading-tight">{coach.name}</span>
                {coach.live ? (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">Available now</span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-bm-sand px-2 py-0.5 text-xs font-semibold text-bm-muted">
                    <Clock className="h-3 w-3" aria-hidden /> Coming soon
                  </span>
                )}
              </span>
              <span className="text-sm text-bm-muted">{coach.title}</span>
              <span className="text-sm leading-snug">{coach.bio}</span>
              <span className="flex flex-wrap gap-1.5 pt-0.5">
                {reasons.map((r) => (
                  <span key={r} className="inline-flex items-center gap-1 rounded-full bg-bm-orange-soft px-2.5 py-1 text-xs font-semibold text-bm-ink">
                    {/in person/i.test(r) ? <MapPin className="h-3 w-3" aria-hidden /> : <Check className="h-3 w-3" aria-hidden />} {r}
                  </span>
                ))}
                {note && <span className="rounded-full bg-bm-amber px-2.5 py-1 text-xs font-semibold text-bm-amber-ink">{note}</span>}
              </span>
            </span>
            {on && (
              <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-bm-ink text-bm-paper" aria-hidden>
                <Check className="h-4 w-4" />
              </span>
            )}
          </button>
          {coach.slug && coach.live && (
            <Link
              to={`/${coach.slug}`}
              target="_blank"
              className="mt-1.5 inline-flex w-fit items-center gap-1 self-end px-2 text-sm font-semibold text-bm-muted underline underline-offset-2 hover:text-bm-ink"
            >
              Learn more about {coach.name} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </Link>
          )}
          </div>
        );
      })}
    </div>
  );
}
