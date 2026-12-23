import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Calendar, Check, LifeBuoy, MapPin, Video } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserHeader } from '@/components/UserHeader';
import { CoachAvatar } from '@/components/coaching/CoachAvatar';
import { LoadingSpinner } from '@/components/assessment/LoadingSpinner';
import { CoachProfile, DISCOVERY_CALL } from '@/lib/coachProfile';
import { fetchCoachBySlug } from '@/lib/coachDirectory';
import NotFound from './NotFound';
import { categoryLabel } from '@/lib/goalCategories';
import { BrandLogo } from '@/components/BrandLogo';

/** A coach's public page: bemorecoaching.com/<slug>. Readable without signing in. */
export default function CoachPublicProfile() {
  const { slug = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [coach, setCoach] = useState<CoachProfile | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    setCoach(undefined);
    fetchCoachBySlug(slug).then((c) => { if (alive) setCoach(c); });
    return () => { alive = false; };
  }, [slug]);

  useEffect(() => {
    if (!coach) return;
    const prev = document.title;
    document.title = `${coach.name}, ${coach.title} · Be:More`;
    return () => { document.title = prev; };
  }, [coach]);

  if (coach === undefined) {
    return <div className="flex min-h-screen items-center justify-center bg-bm-cream"><LoadingSpinner size="lg" /></div>;
  }
  if (coach === null) return <NotFound />;

  const next = `/my-coach?coach=${encodeURIComponent(coach.id)}`;
  const go = (path: string) => (user ? navigate(path) : navigate('/auth', { state: { from: path } }));
  const areas = coach.goalCategories.length
    ? coach.goalCategories.map(categoryLabel)
    : ['Every kind of goal'];

  return (
    <div className="min-h-screen bg-bm-cream font-sans text-bm-ink">
      {user ? <UserHeader showHomeLink /> : (
        <header className="border-b border-bm-line bg-bm-paper">
          <div className="mx-auto flex max-w-[900px] items-center justify-between px-5 py-3.5 md:px-10">
            <Link to="/" aria-label="Be:More home" className="inline-flex"><BrandLogo /></Link>
            <Link to="/auth" state={{ from: `/${coach.slug ?? ''}` }} className="text-[15px] font-semibold underline underline-offset-2">Sign in</Link>
          </div>
        </header>
      )}
      <main className="mx-auto flex w-full max-w-[900px] flex-col gap-8 px-5 py-10 md:px-10">
        <section className="flex flex-col items-start gap-6 md:flex-row md:items-center">
          <CoachAvatar coach={coach} className="h-32 w-32 text-5xl md:h-40 md:w-40" />
          <div className="flex flex-col gap-2">
            <p className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-orange">Be:More coach</p>
            <h1 className="m-0 font-serif text-[40px] font-normal leading-tight md:text-[52px]">{coach.name}</h1>
            <p className="m-0 text-lg text-bm-muted">{coach.title}</p>
            <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-bm-muted">
              <span className="inline-flex items-center gap-1.5"><Video className="h-4 w-4" aria-hidden /> {coach.formats.join(', ')}</span>
              {coach.location && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden /> {coach.location}</span>}
            </p>
          </div>
        </section>

        {coach.bio && (
          <p className="m-0 rounded-2xl border border-bm-line bg-bm-paper px-7 py-6 font-serif text-[20px] leading-[1.5]">{coach.bio}</p>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {coach.helpsWith.length > 0 && (
            <section aria-labelledby="cp-skills" className="flex flex-col gap-3 rounded-2xl border border-bm-line bg-bm-paper p-6">
              <h2 id="cp-skills" className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">Skills and expertise</h2>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {coach.helpsWith.map((s) => (
                  <li key={s} className="flex gap-2 text-[15px] leading-normal">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-bm-orange" aria-hidden /> {s}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="cp-areas" className="flex flex-col gap-3 rounded-2xl border border-bm-line bg-bm-paper p-6">
            <h2 id="cp-areas" className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">Coaches</h2>
            <ul className="m-0 flex flex-wrap gap-2 p-0">
              {areas.map((a) => <li key={a} className="list-none rounded-full bg-bm-orange-soft px-3 py-1.5 text-sm font-semibold">{a}</li>)}
            </ul>
            {coach.availability && <p className="m-0 text-[15px] text-bm-muted">{coach.availability}</p>}
          </section>
        </div>

        {(coach.qualifications.length > 0 || coach.memberships.length > 0 || coach.experience) && (
          <section aria-labelledby="cp-quals" className="flex flex-col gap-3 rounded-2xl border border-bm-line bg-bm-paper p-6">
            <h2 id="cp-quals" className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">Qualifications and experience</h2>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {[...coach.qualifications.map((q) => `${q.name} (${q.body})`), ...coach.memberships, ...(coach.experience ? [coach.experience] : [])].map((t) => (
                <li key={t} className="flex gap-2 text-[15px] leading-normal">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-bm-orange" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </section>
        )}

        {coach.approach && (
          <section aria-labelledby="cp-approach" className="flex flex-col gap-2">
            <h2 id="cp-approach" className="m-0 font-serif text-2xl font-normal">How coaching with {coach.name} works</h2>
            <p className="m-0 text-[16px] leading-relaxed">{coach.approach}</p>
          </section>
        )}

        <section className="flex flex-col gap-3 rounded-[18px] bg-bm-orange p-6 text-bm-paper md:p-8">
          <h2 className="m-0 font-serif text-[28px] font-normal">Book a free discovery call with {coach.name}</h2>
          <p className="m-0 text-[15px] leading-normal text-bm-orange-mist">
            {DISCOVERY_CALL.minutes} minutes · {DISCOVERY_CALL.cost} · {DISCOVERY_CALL.format}. Talk through your goal and decide
            whether coaching feels right. There’s no obligation to continue.
          </p>
          <div className="mt-1 flex flex-wrap gap-2.5">
            <button type="button" onClick={() => go(`${next}&book=1`)} className="inline-flex h-[48px] items-center gap-2 rounded-full bg-bm-paper px-6 text-[15px] font-semibold text-bm-ink">
              <Calendar className="h-4 w-4" aria-hidden /> Book a discovery call
            </button>
            <button type="button" onClick={() => go(next)} className="inline-flex h-[48px] items-center gap-2 rounded-full border border-bm-paper/60 px-6 text-[15px] font-semibold text-bm-paper">
              Message {coach.name} first <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
          {!user && <p className="m-0 text-sm text-bm-orange-mist">You’ll be asked to sign in or continue as a guest first.</p>}
        </section>

        {coach.boundaries.length > 0 && (
          <aside className="flex gap-3 rounded-[14px] border border-bm-line bg-bm-paper px-5 py-4 text-sm leading-relaxed">
            <LifeBuoy className="mt-0.5 h-5 w-5 shrink-0 text-bm-orange" aria-hidden />
            <div className="flex flex-col gap-1">
              {coach.boundaries.map((b) => <p key={b} className="m-0">{b}</p>)}
            </div>
          </aside>
        )}

        <Link to="/" className="w-fit text-[15px] font-semibold text-bm-muted underline underline-offset-2 hover:text-bm-ink">
          About Be:More
        </Link>
      </main>
    </div>
  );
}
