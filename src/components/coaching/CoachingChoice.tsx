import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, LifeBuoy } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { UserHeader } from '@/components/UserHeader';
import { CoachCard } from '@/components/coaching/CoachCard';
import { DiscoveryCallBooking } from '@/components/coaching/DiscoveryCallBooking';
import { StepHeader } from '@/components/aura/flow/ui';
import { CoachPicker } from '@/components/coaching/CoachPicker';
import { DISCOVERY_CALL, getCoach } from '@/lib/coachProfile';
import { useCoachDirectory } from '@/lib/coachDirectory';

const SUPPORT_FOR: Record<string, string> = {
  Confidence: 'Confidence-building, with encouragement and honest feedback as you stretch yourself',
  Motivation: 'Regular accountability, so you keep going when motivation dips',
  Time: 'Help prioritising, so your goal fits the time you really have',
  Energy: 'A pace that protects your energy, with rest built into the plan',
  'Know-how': 'Guidance on where to start and what good looks like',
  Money: 'Making the most of free and low-cost options',
};

/** What to work on with a coach: Aura's final findings, or failing that the user's obstacles. */
function recommendedSupport(obstacles: string[], focus: string[]): string[] {
  if (focus.length) return focus.slice(0, 3);
  const out = obstacles.map((o) => SUPPORT_FOR[o]).filter(Boolean);
  if (out.length === 0) out.push('Turning your goal into clear next steps, with regular check-ins to keep you on track');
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
  /** Open the discovery call booking straight away (from Aura's final findings). */
  startBooking?: boolean;
  /** Coach already chosen on Aura's final findings (?coach=…). */
  initialCoachId?: string | null;
}

/** Stage 6 before the user has a coach: continue independently, or explore coaching and book a discovery call. */
export function CoachingChoice({ user, queued, connecting, onMessageCoach, onConnected, startBooking = false, initialCoachId = null }: Props) {
  const coaches = useCoachDirectory();
  const [coachId, setCoachId] = useState<string | null>(initialCoachId);
  const found = getCoach(coachId, coaches);
  const chosen = found?.live ? found : null;
  const coachName = chosen?.name ?? 'your coach';
  const [booking, setBooking] = useState(startBooking);
  const [ctx, setCtx] = useState<{ goal: string; obstacles: string[]; focus: string[]; category: string; format: string }>(
    { goal: '', obstacles: [], focus: [], category: '', format: '' },
  );
  const bookingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const [auraRes, progressRes] = await Promise.all([
        supabase.from('aura_sessions').select('challenge_text, flow_data').eq('user_id', user.id)
          .order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('reality_reports' as any).select('generated_summary').eq('user_id', user.id)
          .order('created_at', { ascending: false }).limit(1).maybeSingle(),
      ]);
      const flow = auraRes.data?.flow_data as { obstacles?: unknown; goal?: { category?: unknown } | null; format?: unknown } | null | undefined;
      let focus: string[] = [];
      try {
        const raw = (progressRes.data as any)?.generated_summary;
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(parsed?.coach_focus)) focus = parsed.coach_focus.map(String);
      } catch { /* not JSON */ }
      setCtx({
        goal: auraRes.data?.challenge_text ?? '',
        obstacles: Array.isArray(flow?.obstacles) ? (flow.obstacles as string[]) : [],
        focus,
        category: typeof flow?.goal?.category === 'string' ? flow.goal.category : '',
        format: typeof flow?.format === 'string' ? flow.format : '',
      });
    })();
  }, [user.id]);

  useEffect(() => {
    if (startBooking && chosen) setTimeout(() => bookingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
  }, [startBooking, chosen]);

  const openBooking = () => {
    setBooking(true);
    setTimeout(() => bookingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  return (
    <div className="min-h-screen bg-bm-cream font-sans text-bm-ink">
      <UserHeader showHomeLink />
      <main className="mx-auto flex w-full max-w-[1000px] flex-col gap-7 px-5 py-10 md:px-10">
        <StepHeader
          eyebrow="Your coach"
          title={chosen ? `Work with ${coachName}` : 'Choose your coach'}
          sub="A professional coach helps you act on your findings when real life gets in the way. Start with a free discovery call, with no obligation to continue."
        />

        <section aria-labelledby="choose-coach" className="flex flex-col gap-3">
          <h2 id="choose-coach" className="m-0 font-serif text-2xl font-normal">Coaches who suit your goal</h2>
          <p className="m-0 text-[15px] text-bm-muted">
            Matched to {ctx.goal ? `“${ctx.goal}”` : 'your goal'} and how you like to work. Choose a coach to book a call or send a message.
          </p>
          <CoachPicker
            coaches={coaches}
            requirements={{ category: ctx.category, format: (ctx.format || null) as 'online' | 'in_person' | 'hybrid' | null }}
            selectedId={coachId}
            onSelect={setCoachId}
          />
        </section>

        {chosen && (<>
        <div className="grid grid-cols-1 gap-4">
          <section className="flex flex-col gap-3 rounded-[18px] bg-bm-orange p-6 text-bm-paper">
            <h2 className="m-0 font-serif text-2xl font-normal">Book your discovery call</h2>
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
            Aura helps you understand your goal. A coach helps you act on it when real life gets in the way. That means
            someone to think out loud with, who notices patterns, helps you decide what to do next and keeps you accountable.
          </p>
          <div>
            <p className="m-0 mb-1.5 text-xs font-bold uppercase tracking-[0.08em] text-bm-orange">What to work on together</p>
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-[15px] leading-normal">
              {recommendedSupport(ctx.obstacles, ctx.focus).map((r) => <li key={r}>{r}</li>)}
            </ul>
            <p className="m-0 mt-1.5 text-sm text-bm-muted">Based on {ctx.focus.length ? 'your final findings from Aura' : 'what you told Aura'}.</p>
          </div>
        </section>

        <section aria-labelledby="your-coach" className="flex flex-col gap-3">
          <h2 id="your-coach" className="m-0 font-serif text-2xl font-normal">Why {coachName} may suit you</h2>
          <p className="m-0 text-[15px] text-bm-muted">
            {coachName} works with people on goals like {ctx.goal ? `“${ctx.goal}”` : 'yours'}, helping them turn a goal into steady progress.
          </p>
          <CoachCard coach={chosen} className="border-bm-line bg-bm-paper" />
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
                Send {coachName} a message. {coachName} will be able to see your goal, your Aura answers, your findings and your messages.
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

        </>)}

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
