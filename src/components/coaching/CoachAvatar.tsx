import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { CoachProfile } from '@/lib/coachProfile';

/** The coach's photo, or their initial if there's no photo (or the file is missing). */
export function CoachAvatar({ coach, className }: { coach: Pick<CoachProfile, 'name' | 'title' | 'photo'>; className?: string }) {
  const [failed, setFailed] = useState(false);
  const base = cn('h-16 w-16 shrink-0 rounded-full', className);
  if (coach.photo && !failed) {
    return (
      <img
        src={coach.photo}
        alt={`${coach.name}, ${coach.title}`}
        onError={() => setFailed(true)}
        className={cn(base, 'object-cover')}
      />
    );
  }
  return (
    <div className={cn(base, 'flex items-center justify-center bg-accent text-2xl font-bold text-accent-foreground')} aria-hidden>
      {coach.name[0]?.toUpperCase()}
    </div>
  );
}
