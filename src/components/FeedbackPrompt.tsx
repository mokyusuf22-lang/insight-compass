import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageSquareHeart, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { SURVEY_TIME } from '@/lib/feedbackSurvey';

/** Asks people who've finished Aura to review the product. Hidden once they answer or dismiss it. */
export function FeedbackPrompt({ userId }: { userId: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    supabase.from('feedback_status' as never).select('completed_at, dismissed_at').eq('user_id', userId).maybeSingle()
      .then(({ data, error }) => {
        if (error) return; // e.g. the table isn't set up yet: say nothing rather than show a broken prompt
        const s = data as { completed_at?: string | null; dismissed_at?: string | null } | null;
        setShow(!s?.completed_at && !s?.dismissed_at);
      });
  }, [userId]);

  if (!show) return null;

  const dismiss = () => {
    setShow(false);
    void supabase.rpc('dismiss_feedback_prompt' as never);
  };

  return (
    <section aria-labelledby="dash-feedback" className="relative flex flex-col gap-3 rounded-[18px] bg-bm-orange p-6 text-bm-paper md:p-7">
      <button
        type="button"
        onClick={dismiss}
        aria-label="Not now"
        className="absolute right-4 top-4 rounded-full p-1.5 text-bm-orange-pale hover:bg-white/10 hover:text-bm-paper"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
      <MessageSquareHeart className="h-6 w-6" aria-hidden />
      <h2 id="dash-feedback" className="m-0 pr-8 font-serif text-2xl font-normal">How was Be:More for you?</h2>
      <p className="m-0 max-w-[560px] text-[15px] leading-normal text-bm-orange-mist">
        Tell us what worked and what didn’t in a short, anonymous survey. It takes about {SURVEY_TIME} and helps us decide what to improve.
      </p>
      <Link
        to="/feedback"
        className="mt-1 inline-flex h-[46px] w-fit items-center gap-2 rounded-full bg-bm-paper px-6 text-[15px] font-semibold text-bm-ink"
      >
        Take the survey <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </section>
  );
}
