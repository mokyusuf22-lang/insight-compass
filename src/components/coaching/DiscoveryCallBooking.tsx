import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { recordConsents } from '@/lib/consent';
import { findMyCoachAssignment } from '@/lib/coaching';
import { postCoachMessage } from '@/hooks/useCoachThread';
import { DISCOVERY_CALL, PRIMARY_COACH, discoveryCallEmbed, discoveryCallLink } from '@/lib/coachProfile';
import { CalendarEmbed } from '@/components/coaching/CalendarEmbed';
import { LEGAL } from '@/lib/legal';
import { PrimaryButton, textFieldClass } from '@/components/aura/flow/ui';

const STEPS = ['About the call', 'Privacy', 'Choose a time', 'Prepare', 'Confirmed'];

interface Props {
  userId: string;
  name: string;
  email: string;
  goal: string;
  /** Called once the user is connected to the coach, so the page can show the message thread. */
  onDone: () => void;
  onCancel: () => void;
}

export function DiscoveryCallBooking({ userId, name, email, goal, onDone, onCancel }: Props) {
  const online = !!DISCOVERY_CALL.url;
  const embed = discoveryCallEmbed();
  const [step, setStep] = useState(0);
  const [agreed, setAgreed] = useState(false);
  const [opened, setOpened] = useState(false);
  const [prep, setPrep] = useState({ want: '', tried: '', success: '', adjustments: '', times: '' });
  const [sending, setSending] = useState(false);
  const coach = PRIMARY_COACH.name;

  const sectionRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // The booking sits part-way down the coach page, so on each step bring the top of this card into
  // view rather than jumping to the top of the whole page.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    const el = sectionRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [step]);

  const next = () => setStep((n) => n + 1);
  const prepOk = prep.want.trim().length > 0 && (online || prep.times.trim().length > 0);

  const submitPrep = async () => {
    setSending(true);
    void recordConsents([{ type: 'coach_access', granted: true }]);
    const { error } = await supabase.rpc('request_coach', { p_goal: goal || undefined });
    if (error) {
      console.error('request_coach failed:', error);
      toast.error('We couldn’t send your answers just now. Please try again.');
      setSending(false);
      return;
    }
    const assignment = await findMyCoachAssignment(userId);
    if (assignment) {
      const lines = [
        `Discovery call ${online ? 'booked' : 'request'}: preparation answers`,
        goal && `Goal: ${goal}`,
        !online && `Times that suit me: ${prep.times.trim()}`,
        `What I’d most like from the call: ${prep.want.trim()}`,
        prep.tried.trim() && `What I’ve tried so far: ${prep.tried.trim()}`,
        prep.success.trim() && `The call will be a success if: ${prep.success.trim()}`,
        prep.adjustments.trim() && `Adjustments I’d like: ${prep.adjustments.trim()}`,
      ].filter(Boolean);
      await postCoachMessage(assignment.id, userId, lines.join('\n'));
    } else {
      toast.message(`You’re on ${coach}’s list. Bring your answers to the call.`);
    }
    setSending(false);
    next();
  };

  return (
    <section ref={sectionRef} aria-labelledby="dc-title" className="scroll-mt-6 flex flex-col gap-5 rounded-[18px] border border-bm-line bg-bm-paper p-6 md:p-8">
      <div className="flex flex-col gap-3">
        <h2 id="dc-title" className="m-0 font-serif text-3xl font-normal">Book a discovery call</h2>
        <ol className="m-0 flex list-none flex-wrap gap-2 p-0 text-xs font-semibold" aria-label="Booking steps">
          {STEPS.map((label, i) => (
            <li
              key={label}
              aria-current={i === step ? 'step' : undefined}
              className={cn('rounded-full px-3 py-1.5', i === step ? 'bg-bm-ink text-bm-paper' : i < step ? 'bg-bm-orange-soft text-bm-orange' : 'bg-bm-sand text-bm-muted')}
            >
              {i + 1}. {label}
            </li>
          ))}
        </ol>
      </div>

      {step === 0 && (
        <div className="flex flex-col gap-4 text-[15px] leading-normal">
          <p className="m-0">{DISCOVERY_CALL.purpose}</p>
          <dl className="m-0 grid grid-cols-1 gap-3 rounded-[14px] bg-bm-sand px-5 py-4 sm:grid-cols-3">
            <div><dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-bm-muted">Duration</dt><dd className="m-0">{DISCOVERY_CALL.minutes} minutes</dd></div>
            <div><dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-bm-muted">Cost</dt><dd className="m-0">{DISCOVERY_CALL.cost}</dd></div>
            <div><dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-bm-muted">Format</dt><dd className="m-0">{DISCOVERY_CALL.format} with {coach}</dd></div>
          </dl>
          <div>
            <p className="m-0 mb-1.5 font-semibold">What happens on the call</p>
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
              {DISCOVERY_CALL.agenda.map((a) => <li key={a}>{a}</li>)}
            </ul>
          </div>
          <p className="m-0 text-sm text-bm-muted">{DISCOVERY_CALL.cancellation}</p>
          <div className="flex flex-wrap gap-2.5">
            <PrimaryButton onClick={next}>Continue</PrimaryButton>
            <button type="button" onClick={onCancel} className="h-[50px] rounded-full border border-bm-edge px-[22px] text-[15px] font-semibold">Not now</button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-4 text-[15px] leading-normal">
          <p className="m-0 font-semibold">Before you book, here’s what happens to your information.</p>
          <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5">
            <li>
              {online ? 'Our booking page' : coach} receives the name, email and short goal description you give, to arrange the
              call{online ? ' and send your calendar invitation' : ''}.
            </li>
            <li>{coach} will be able to see your goal, your answers to Aura, Aura’s findings, any assessments you’ve taken, your preparation answers and your messages, so the call can focus on you.</li>
            <li>You can stop coaching at any time, and ask us to delete your data from your account page.</li>
          </ul>
          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--accent))]" />
            <span>
              I’ve read the <Link to="/privacy" target="_blank" className="underline">privacy notice</Link> and I’m happy for my
              information to be shared as described above.
            </span>
          </label>
          <div className="flex flex-wrap gap-2.5">
            <PrimaryButton onClick={next} disabled={!agreed}>Continue</PrimaryButton>
            <button type="button" onClick={() => setStep(0)} className="h-[50px] rounded-full border border-bm-edge px-[22px] text-[15px] font-semibold">Back</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-4 text-[15px] leading-normal">
          {embed ? (
            <>
              <p className="m-0">
                Choose a date and time below. We’ve filled in your name, email and goal: check them and add anything else
                you’d like {coach} to know. You’ll get a confirmation email with a calendar invitation.
              </p>
              <CalendarEmbed
                calLink={embed.calLink}
                name={name}
                email={email}
                notes={goal ? `Goal: ${goal}` : ''}
                onBooked={() => { setOpened(true); next(); }}
              />
              <p className="m-0 text-sm text-bm-muted">
                Calendar not loading?{' '}
                <a href={discoveryCallLink({ name, email, goal })} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)} className="underline">
                  Open the booking page in a new tab
                </a>
                , then come back here once you’ve booked.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <PrimaryButton onClick={next}>I’ve booked my call</PrimaryButton>
                <button type="button" onClick={() => setStep(1)} className="h-[50px] rounded-full border border-bm-edge px-[22px] text-[15px] font-semibold">Back</button>
              </div>
            </>
          ) : online ? (
            <>
              <p className="m-0">
                Choose a date and time on our booking page. We’ve filled in your name, email and goal: check them and add
                anything else you’d like {coach} to know. You’ll get a confirmation email with a calendar invitation.
              </p>
              <a
                href={discoveryCallLink({ name, email, goal })}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpened(true)}
                className="inline-flex h-[50px] w-fit items-center gap-2 rounded-full bg-bm-ink px-7 text-base font-semibold text-bm-paper hover:bg-black"
              >
                Choose a date and time <ExternalLink className="h-4 w-4" aria-hidden />
              </a>
              <p className="m-0 text-sm text-bm-muted">Opens in a new tab. Come back here once you’ve booked.</p>
              <div className="flex flex-wrap gap-2.5">
                <PrimaryButton onClick={next} disabled={!opened}>I’ve booked my call</PrimaryButton>
                <button type="button" onClick={() => setStep(1)} className="h-[50px] rounded-full border border-bm-edge px-[22px] text-[15px] font-semibold">Back</button>
              </div>
            </>
          ) : (
            <>
              <p className="m-0">
                Online booking isn’t open yet, so {coach} will arrange a time with you by message. On the next screen, tell
                {' '}{coach} which days and times suit you, along with a few preparation questions.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <PrimaryButton onClick={next}>Continue</PrimaryButton>
                <button type="button" onClick={() => setStep(1)} className="h-[50px] rounded-full border border-bm-edge px-[22px] text-[15px] font-semibold">Back</button>
              </div>
            </>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-4">
          <p className="m-0 text-[15px] leading-normal">
            A few short questions so {coach} can prepare. Your answers are sent to {coach} as a message.
          </p>
          {!online && (
            <div className="flex flex-col gap-2">
              <label htmlFor="dc-times" className="font-semibold">Which days and times suit you?</label>
              <textarea id="dc-times" rows={2} maxLength={300} value={prep.times} onChange={(e) => setPrep({ ...prep, times: e.target.value })}
                placeholder="For example: weekday evenings after 6pm, or Saturday mornings" className={`py-3 ${textFieldClass}`} />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <label htmlFor="dc-want" className="font-semibold">What would you most like to get from the call?</label>
            <textarea id="dc-want" rows={2} maxLength={600} value={prep.want} onChange={(e) => setPrep({ ...prep, want: e.target.value })} className={`py-3 ${textFieldClass}`} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="dc-tried" className="font-semibold">What have you tried so far? <span className="font-normal text-bm-muted">Optional</span></label>
            <textarea id="dc-tried" rows={2} maxLength={600} value={prep.tried} onChange={(e) => setPrep({ ...prep, tried: e.target.value })} className={`py-3 ${textFieldClass}`} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="dc-success" className="font-semibold">What would make the call worthwhile for you? <span className="font-normal text-bm-muted">Optional</span></label>
            <textarea id="dc-success" rows={2} maxLength={600} value={prep.success} onChange={(e) => setPrep({ ...prep, success: e.target.value })} className={`py-3 ${textFieldClass}`} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="dc-adjust" className="font-semibold">Is there anything we can adjust to make the call work for you? <span className="font-normal text-bm-muted">Optional</span></label>
            <textarea id="dc-adjust" rows={2} maxLength={600} value={prep.adjustments} onChange={(e) => setPrep({ ...prep, adjustments: e.target.value })}
              placeholder="For example: captions, a phone call instead of video, extra time, or a particular time of day" className={`py-3 ${textFieldClass}`} />
          </div>
          <div className="flex flex-wrap gap-2.5">
            <PrimaryButton onClick={submitPrep} disabled={!prepOk || sending}>{sending ? 'Sending…' : `Send to ${coach}`}</PrimaryButton>
            <button type="button" onClick={() => setStep(2)} className="h-[50px] rounded-full border border-bm-edge px-[22px] text-[15px] font-semibold">Back</button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="flex flex-col gap-4 text-[15px] leading-normal">
          <p className="m-0 flex items-center gap-2 text-lg font-semibold">
            <CalendarCheck className="h-5 w-5 text-bm-orange" aria-hidden />
            {online ? 'You’re booked in.' : `${coach} will be in touch to confirm a time.`}
          </p>
          <dl className="m-0 flex flex-col gap-3">
            <div>
              <dt className="font-semibold">{online ? 'Confirmation and calendar invitation' : 'Confirming your time'}</dt>
              <dd className="m-0 text-bm-muted">
                {online
                  ? 'Check your email for a confirmation with a calendar invitation. If it hasn’t arrived in a few minutes, look in your spam folder.'
                  : `${coach} usually replies within one working day. You’ll see the message in the app.`}
              </dd>
            </div>
            <div><dt className="font-semibold">How to join</dt><dd className="m-0 text-bm-muted">{DISCOVERY_CALL.format}. {DISCOVERY_CALL.joining}</dd></div>
            <div><dt className="font-semibold">Rescheduling or cancelling</dt><dd className="m-0 text-bm-muted">{online ? DISCOVERY_CALL.cancellation : `Just message ${coach}. There’s no charge.`}</dd></div>
            <div><dt className="font-semibold">How to prepare</dt><dd className="m-0 text-bm-muted">Have a quick look at your findings from Aura, and think about one thing you’d most like help with.</dd></div>
            <div>
              <dt className="font-semibold">Need an adjustment?</dt>
              <dd className="m-0 text-bm-muted">
                Message {coach} or email <a href={`mailto:${LEGAL.supportEmail}`} className="underline">{LEGAL.supportEmail}</a> and
                we’ll do our best to make the call work for you.
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2.5">
            <PrimaryButton onClick={onDone}>Go to my messages</PrimaryButton>
            <Link to="/welcome" className="inline-flex h-[50px] items-center rounded-full border border-bm-edge px-[22px] text-[15px] font-semibold">Back to dashboard</Link>
          </div>
          <p className="m-0 text-sm text-bm-muted">
            Got a few minutes? <Link to="/feedback" className="font-semibold text-bm-ink underline">Tell us how Be:More has been so far</Link> in a short, anonymous survey.
          </p>
        </div>
      )}
    </section>
  );
}
