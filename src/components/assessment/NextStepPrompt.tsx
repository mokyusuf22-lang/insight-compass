import { useNavigate } from 'react-router-dom';
import { ArrowRight, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PRIMARY_COACH } from '@/lib/coachProfile';

/** Shown at the end of every assessment's results: take another one, or go to the coach. */
export function NextStepPrompt({ retakeRoute }: { retakeRoute?: string }) {
  const navigate = useNavigate();
  const coach = PRIMARY_COACH.name;
  return (
    <section aria-labelledby="next-step-h" className="flex flex-col gap-4 rounded-2xl border bg-card p-6 text-center">
      <h2 id="next-step-h" className="m-0 font-serif text-2xl font-normal">
        Do you want to do more assessments, or go to {coach}?
      </h2>
      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <Button variant="outline" className="rounded-full" onClick={() => navigate('/aura?next=assessments')}>
          <ClipboardList className="mr-2 h-4 w-4" aria-hidden /> More assessments
        </Button>
        <Button className="rounded-full px-8" onClick={() => navigate('/aura?next=coach')}>
          Go to {coach} <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
        </Button>
      </div>
      {retakeRoute && (
        <button type="button" onClick={() => navigate(retakeRoute)} className="text-sm text-muted-foreground underline">
          Retake this assessment
        </button>
      )}
    </section>
  );
}
