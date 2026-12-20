import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Info } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/assessment/LoadingSpinner';
import { CoachingChoice } from '@/components/coaching/CoachingChoice';
import { MessageThread } from '@/components/coaching/MessageThread';
import { useCoachThread } from '@/hooks/useCoachThread';
import { findMyCoachAssignment, getCoachDisplayName } from '@/lib/coaching';
import { CoachCard } from '@/components/coaching/CoachCard';
import { CoachAvatar } from '@/components/coaching/CoachAvatar';
import { CoachProfile, PRIMARY_COACH } from '@/lib/coachProfile';
import { fetchCoachByUserId } from '@/lib/coachDirectory';
import { recordConsents } from '@/lib/consent';

interface CoachInfo {
  assignmentId: string;
  displayName: string;
  bio: string | null;
  /** The coach's own saved profile (photo, skills…), if they have one. */
  profile: CoachProfile | null;
}

export default function MyCoach() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [coach, setCoach] = useState<CoachInfo | null>(null);
  const [queued, setQueued] = useState(false);
  const [checking, setChecking] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [showAbout, setShowAbout] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth', { state: { from: '/my-coach' } });
  }, [user, authLoading, navigate]);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const assignment = await findMyCoachAssignment(user.id);
      if (assignment) {
        const [{ displayName, bio }, profile] = await Promise.all([
          getCoachDisplayName(assignment.coach_id),
          fetchCoachByUserId(assignment.coach_id),
        ]);
        // The DB may not have the coach's name/bio filled in yet; fall back to the profile copy.
        setCoach({
          assignmentId: assignment.id,
          displayName: displayName === 'Your coach' ? PRIMARY_COACH.name : displayName,
          bio,
          profile,
        });
      } else {
        const { data: request } = await supabase
          .from('coach_requests')
          .select('status')
          .eq('user_id', user.id)
          .maybeSingle();
        setQueued(request?.status === 'open');
      }
      setChecking(false);
    };
    if (!authLoading && user) load();
  }, [user, authLoading, reloadKey]);

  // request_coach assigns the primary coach (the only live one; see the single_coach migration),
  // or queues the user if no coach account exists yet.
  const connect = async () => {
    setConnecting(true);
    void recordConsents([{ type: 'coach_access', granted: true }]);
    const { error } = await supabase.rpc('request_coach', {});
    setConnecting(false);
    if (error) {
      console.error('request_coach failed:', error);
      toast.error('We couldn’t connect you just now. Please try again.');
      return;
    }
    setChecking(true);
    setReloadKey((k) => k + 1);
  };

  const { messages, loading, sending, send } = useCoachThread(coach?.assignmentId ?? null, user?.id);

  if (authLoading || checking || (coach && loading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) return null;

  // Stage 6 before a coach is connected: continue independently or explore coaching.
  if (!coach) {
    return (
      <CoachingChoice
        user={user}
        queued={queued}
        connecting={connecting}
        onMessageCoach={connect}
        onConnected={() => { setChecking(true); setReloadKey((k) => k + 1); }}
        startBooking={params.get('book') === '1'}
        initialCoachId={params.get('coach')}
      />
    );
  }

  // The profile copy describes the primary coach. If the assigned coach account has a different
  // name, show that account's own name and bio instead of someone else's description.
  const cardCoach: CoachProfile = coach.profile ?? (coach.displayName === PRIMARY_COACH.name
    ? { ...PRIMARY_COACH, bio: coach.bio || PRIMARY_COACH.bio }
    : { ...PRIMARY_COACH, id: 'assigned', photo: null, name: coach.displayName, title: 'Your coach', bio: coach.bio || `${coach.displayName} is your Be:More coach.` });

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-3 flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/welcome')}
          className="rounded-full flex-shrink-0"
          aria-label="Back to dashboard"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <CoachAvatar coach={cardCoach} className="h-9 w-9 text-sm" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate">{coach.displayName}</p>
          <p className="text-xs text-muted-foreground">Your coach</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAbout((v) => !v)}
          aria-expanded={showAbout}
          className="rounded-full gap-1.5 text-muted-foreground"
        >
          <Info className="w-4 h-4" aria-hidden />
          About
        </Button>
      </header>
      {showAbout && (
        <div className="border-b border-border bg-background px-4 py-4">
          <CoachCard coach={cardCoach} className="max-w-3xl mx-auto" />
        </div>
      )}

      <MessageThread
        messages={messages}
        myId={user.id}
        sending={sending}
        onSend={send}
        placeholder={`Message ${coach.displayName}… (Enter to send)`}
        emptyHint="Say hello to start your coaching conversation."
        intro={<CoachCard compact coach={cardCoach} />}
      />
    </div>
  );
}
