import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, LifeBuoy } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { UserHeader } from '@/components/UserHeader';
import { CoachCard } from '@/components/coaching/CoachCard';
import { DiscoveryCallBooking } from '@/components/coaching/DiscoveryCallBooking';
import { StageInfo, StepHeader } from '@/components/aura/flow/ui';
import { DISCOVERY_CALL, PRIMARY_COACH } from '@/lib/coachProfile';
import { STAGES } from '@/lib/journey';

const SUPPORT_FOR: Record<string, string> = {
  Confidence: 'Confidence-building, with encouragement and honest feedback as you stretch yourself',
  Motivation: 'Regular accountability, so you keep going when motivation dips',
  Time: 'Help prioritising, so your pathway fits the time you really have',
  Energy: 'A pace that protects your energy, with rest built into the plan',
  'Know-how': 'Guidance on where to start and what good looks like',
  Money: 'Making the most of free and low-cost options',
};

/** What kind of coaching support fits, from the user's Aura answers and latest progress report. */
function recommendedSupport(obstacles: string[], next: string | null): string[] {
  const out = obstacles.map((o) => SUPPORT_FOR[o]).filter(Boolean);
  if (next === 'coach') out.unshift('A review of your pathway to get things moving again');
  if (out.length === 0) out.push('A pathway review and regular check-ins to keep you on track');
  return out.slice(0, 3);
}

interface Props {
  user: { id: string; email?: string | null; is_anonymous?: boolean; user_metadata?: Record<string, unknown> };
  /** Already asked to message the coach and waiting to be connected. */
  queued: boolean;
  connecting: boolean;
  onMessageCoach: () => void;
  /** The user is now connected to the coach: reload to show the message thread. */
  onConnected: () => void;
}

/** Stage 6 before the user has a coach: continue independently, or explore coaching and book a discovery call. */
export function CoachingChoice({ user, queued, connecting, onMessageCoach, onConnected }: Props) {
  const coachName = PRIMARY_COACH.name;
  const [booking, setBooking] = useState(false);
  const [ctx, setCtx] = useState<{ goal: string; obstacles: string[]; next: string | null }>({ goal: '', obstacles: [], next: null });
  const bookingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const [auraRes, progressRes] = await Promise.all([
        supabase.from('aura_sessions').select('challenge_text, flow_data').eq('user_id', user.id)
          .order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('progress_assessments').select('report').eq('user_id', user.id)
          .order('created_at', { ascending: false }).limit(1).maybeSingle(),
      ]);
      const flow = auraRes.data?.flow_data as { obstacles?: unknown } | null | undefined;
      const report = progressRes.data?.report as { next?: string } | null | undefined;
      setCtx({
        goal: auraRes.data?.challenge_text ?? '',
        obstacles: Array.isArray(flow?.obstacles) ? (flow.obstacles as string[]) : [],
        next: report?.next ?? null,
      });
    })();
  }, [user.id]);

  const openBooking = () => {
    setBooking(true);
    setTimeout(() => bookingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  return (
    <div className="min-h-screen bg-bm-cream font-sans text-bm-ink">
      <UserHeader showHomeLink />
      <main className="mx-auto flex w-full max-w-[1000px] flex-col gap-7 px-5 py-10 md:px-10">
        <StepHeader
          eyebrow="Stage 6 of 6 · Continue or work with a coach"
          title="What would help you most now?"
          sub="You can carry on independently with your pathway, or work with a professional coach. Either is a good choice, and you can change your mind at any time."
        />
        <StageInfo stage={STAGES[5]} compact />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <section className="flex flex-col gap-3 rounded-[18px] border border-bm-line bg-bm-paper p-6">
            <h2 className="m-0 font-serif text-2xl font-normal">Continue independently</h2>
            <p className="m-0 text-[15px] leading-normal text-bm-muted">
              Keep following your pathway at your own pace, and take a progress assessment every few weeks to see how far
              you’ve come. Free, and always available.
            </p>
            <Link to="/welcome" className="mt-auto inline-flex h-[46px] w-fit items-center gap-2 rounded-full border border-bm-edge px-6 text-[15px] font-semibold">
              Back to my pathway
            </Link>
          </section>
          <section className="flex flex-col gap-3 rounded-[18px] bg-bm-orange p-6 text-bm-paper">
            <h2 className="m-0 font-serif text-2xl font-normal">Work with a coach</h2>
            <p className="m-0 text-[15px] leading-normal text-bm-orange-mist">
              Start with a free {DISCOVERY_CALL.minutes}-minute discovery call with {coachName}. There’s no obligation to continue.
            </p>
            <button type="button" onClick={openBooking} className="mt-auto inline-flex h-[46px] w-fit items-center gap-2 rounded-full bg-bm-paper px-6 text-[15px] font-semibold text-bm-ink">
              Book a discovery call <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </section>
        </div>

        <section aria-labelledby="why-coaching" className="flex flex-col gap-4 rounded-[18px] border border-bm-line bg-bm-paper p-6 md:p-7">
          <h2 id="why-coaching" className="m-0 font-serif text-2xl font-normal">Why coaching may help</h2>
          <p className="m-0 text-[15px] leading-normal">
            Aura gives you the plan. A coach helps you follow it when real life gets in the way. That means someone to
            think out loud with, who notices patterns, adjusts the plan with you and keeps you accountable.
          </p>
          <div>
            <p className="m-0 mb-1.5 text-xs font-bold uppercase tracking-[0.08em] text-bm-orange">Support we’d suggest for you</p>
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-[15px] leading-normal">
              {recommendedSupport(ctx.obstacles, ctx.next).map((r) => <li key={r}>{r}</li>)}
            </ul>
            <p className="m-0 mt-1.5 text-sm text-bm-muted">Based on what you told Aura{ctx.next ? ' and your latest progress report' : ''}.</p>
          </div>
        </section>

        <section aria-labelledby="your-coach" className="flex flex-col gap-3">
          <h2 id="your-coach" className="m-0 font-serif text-2xl font-normal">Why {coachName} may suit you</h2>
          <p className="m-0 text-[15px] text-bm-muted">
            {coachName} works with people on goals like {ctx.goal ? `“${ctx.goal}”` : 'yours'}, turning them into steady weekly progress.
          </p>
          <CoachCard className="border-bm-line bg-bm-paper" />
        </section>

        <section aria-labelledby="first-call" className="flex flex-col gap-3 rounded-[18px] border border-bm-line bg-bm-paper p-6 md:p-7">
          <h2 id="first-call" className="m-0 font-serif text-2xl font-normal">Your first conversation</h2>
          <p className="m-0 text-[15px] leading-normal">{DISCOVERY_CALL.purpose}</p>
          <p className="m-0 text-[15px]">
            <strong>{DISCOVERY_CALL.minutes} minutes · {DISCOVERY_CALL.cost} · {DISCOVERY_CALL.format}.</strong> If you
            decide to work together, {coachName} will explain any costs before anything is agreed. There’s no obligation to
            continue.
          </p>
          {!booking && (
            <button type="button" onClick={openBooking} className="inline-flex h-[50px] w-fit items-center gap-2 rounded-full bg-bm-ink px-7 text-base font-semibold text-bm-paper hover:bg-black">
              Book a discovery call <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          )}
        </section>

        <div ref={bookingRef} className="scroll-mt-6">
          {booking && (
            <DiscoveryCallBooking
              userId={user.id}
              name={String(user.user_metadata?.display_name ?? '')}
              email={user.is_anonymous ? '' : user.email ?? ''}
              goal={ctx.goal}
              onCancel={() => setBooking(false)}
              onDone={onConnected}
            />
          )}
        </div>

        <section className="flex flex-col gap-2 rounded-[14px] bg-bm-sand px-5 py-4 text-[15px] leading-normal">
          <p className="m-0 font-semibold">Prefer to ask a question first?</p>
          {queued ? (
            <p className="m-0 flex items-start gap-2 text-bm-muted">
              <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              You’re on {coachName}’s list. They’ll message you here as soon as you’re connected.
            </p>
          ) : (
            <>
              <p className="m-0 text-bm-muted">
                Send {coachName} a message. {coachName} will be able to see your goal, Aura answers, pathway, progress and messages.
              </p>
              <button
                type="button"
                onClick={onMessageCoach}
                disabled={connecting}
                className="h-11 w-fit rounded-full border border-bm-edge bg-bm-paper px-5 text-[15px] font-semibold disabled:opacity-60"
              >
                {connecting ? 'Connecting…' : `Message ${coachName}`}
              </button>
            </>
          )}
        </section>

        <aside className="flex gap-3 rounded-[14px] border border-bm-line bg-bm-paper px-5 py-4 text-sm leading-relaxed">
          <LifeBuoy className="mt-0.5 h-5 w-5 shrink-0 text-bm-orange" aria-hidden />
          <p className="m-0">
            <strong>Coaching is not a replacement for medical treatment, therapy or emergency support.</strong> If you’re in
            crisis or worried about your safety, contact your local emergency services. In the UK, call 999 in an
            emergency, 111 for urgent medical help, or Samaritans free on 116 123, any time.{' '}
            <Link to="/privacy" className="underline">How we use your data</Link>.
          </p>
        </aside>

        <Link to="/welcome" className="inline-flex w-fit items-center gap-2 text-[15px] font-semibold text-bm-muted hover:text-bm-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to dashboard
        </Link>
      </main>
    </div>
  );
}
