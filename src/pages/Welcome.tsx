import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, Check, Clock, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { DeepDiveAssessments } from '@/components/DeepDiveAssessments';
import { findMyCoachAssignment, getCoachDisplayName } from '@/lib/coaching';
import { LoadingSpinner } from '@/components/assessment/LoadingSpinner';
import { UserHeader } from '@/components/UserHeader';
import { STAGES } from '@/lib/journey';
import { PRIMARY_COACH } from '@/lib/coachProfile';
import { AURA_DONE_STEP } from '@/lib/auraFlow';

/** The final findings saved by Aura (reality_reports.generated_summary). */
interface Findings {
  headline?: string;
  summary?: string;
  key_findings?: string[];
  coach_focus?: string[];
  recommendation?: string;
}

const card = 'rounded-[18px] border border-bm-line bg-bm-paper p-6 md:p-7';
const eyebrow = 'text-xs font-bold uppercase tracking-[0.08em] text-bm-orange';
const darkBtn = 'inline-flex h-[46px] items-center gap-2 rounded-full bg-bm-ink px-6 text-[15px] font-semibold text-bm-paper hover:bg-black';
const lightBtn = 'inline-flex h-[46px] items-center gap-2 rounded-full border border-bm-edge px-6 text-[15px] font-semibold text-bm-ink hover:border-bm-ink';

export default function Welcome() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [loadingData, setLoadingData] = useState(true);
  const [auraStep, setAuraStep] = useState(0);
  const [goal, setGoal] = useState<string | null>(null);
  const [findings, setFindings] = useState<Findings | null>(null);
  const [coachName, setCoachName] = useState<string | null>(null);
  const [coachAppPending, setCoachAppPending] = useState(false);
  const [themeAreas, setThemeAreas] = useState<string[]>([]);
  const [obstacles, setObstacles] = useState<string[]>([]);
  const [assessmentsDone, setAssessmentsDone] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
  }, [user, loading, navigate]);

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      try {
        const [assignment, appRes, auraRes, flagsRes, reportRes] = await Promise.all([
          findMyCoachAssignment(user.id),
          supabase.from('coach_applications' as any).select('status').eq('user_id', user.id).maybeSingle(),
          supabase.from('aura_sessions').select('current_step, challenge_text, identified_themes, flow_data')
            .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
          supabase.from('profiles')
            .select('disc_completed, wheel_of_life_complete, blob_tree_complete, value_map_complete, strengths_completed')
            .eq('user_id', user.id).maybeSingle(),
          supabase.from('reality_reports' as any).select('generated_summary')
            .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        ]);

        const aura = auraRes.data as any;
        if (aura) {
          const step = aura.current_step ?? 0;
          // Left Aura at step 4 to take an assessment: take them straight back to it.
          if (step === 4 && aura.flow_data?.deeper === 'assessment') {
            navigate('/aura', { replace: true });
            return;
          }
          setAuraStep(step);
          setGoal(aura.challenge_text ?? null);
          const themes = Array.isArray(aura.identified_themes) ? aura.identified_themes : [];
          setThemeAreas(themes.map((t: any) => String(t.area ?? '')));
          setObstacles(Array.isArray(aura.flow_data?.obstacles) ? aura.flow_data.obstacles : []);
        }
        if (flagsRes.data) setAssessmentsDone(flagsRes.data as Record<string, boolean>);
        if (appRes.error) console.error('Error loading coach application:', appRes.error);
        if ((appRes.data as any)?.status === 'pending') setCoachAppPending(true);

        const raw = (reportRes.data as any)?.generated_summary;
        if (raw) {
          try { setFindings(typeof raw === 'string' ? JSON.parse(raw) : raw); } catch { /* not JSON */ }
        }

        if (assignment) {
          const { displayName } = await getCoachDisplayName(assignment.coach_id);
          setCoachName(displayName === 'Your coach' ? PRIMARY_COACH.name : displayName);
        }
      } catch (err) {
        console.error('Error loading dashboard:', err);
      } finally {
        setLoadingData(false);
      }
    };
    if (!loading && user) loadData();
  }, [user, loading, navigate]);

  if (loading || loadingData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bm-cream">
        <LoadingSpinner size="lg" text="Loading your dashboard..." />
      </div>
    );
  }

  const userName = user?.user_metadata?.display_name || (user?.is_anonymous ? '' : user?.email?.split('@')[0]) || '';
  const finished = auraStep >= AURA_DONE_STEP;
  const current = finished ? STAGES.length + 1 : Math.max(1, Math.min(auraStep || 1, STAGES.length));
  const coach = coachName ?? PRIMARY_COACH.name;

  return (
    <div className="min-h-screen bg-bm-cream font-sans text-bm-ink">
      <UserHeader showHomeLink={false} />

      <main className="mx-auto flex w-full max-w-[1000px] flex-col gap-7 px-5 py-10 md:px-10">
        <header className="flex flex-col gap-2">
          <h1 className="m-0 font-serif text-4xl font-normal md:text-5xl">Welcome back{userName ? `, ${userName}` : ''}</h1>
          <p className="m-0 text-[17px] text-bm-muted">
            {goal ? <>Your goal: <strong className="text-bm-ink">{goal}</strong></> : 'Tell Aura about your goal to get your findings and meet your coach.'}
          </p>
        </header>

        {coachAppPending && (
          <div className="flex items-center gap-3 rounded-[14px] border border-bm-line bg-bm-paper px-5 py-4 text-sm">
            <Clock className="h-4 w-4 shrink-0 text-bm-orange" aria-hidden />
            <span>Your coach application is under review. <Link to="/become-a-coach" className="font-semibold underline underline-offset-2">View status</Link></span>
          </div>
        )}

        {/* Journey tracker */}
        <nav aria-label="Your journey" className="flex flex-col gap-3">
          <h2 className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">Your journey</h2>
          <ol className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 lg:grid-cols-6">
            {[...STAGES.map((st) => ({ n: st.n, title: st.title })), { n: STAGES.length + 1, title: 'Your coach' }].map((st) => {
              const done = st.n < current;
              const cur = st.n === current;
              return (
                <li
                  key={st.n}
                  aria-current={cur ? 'step' : undefined}
                  className={cn(
                    'flex flex-col gap-1 rounded-[12px] border px-3 py-2.5 text-sm',
                    cur ? 'border-bm-ink bg-bm-ink text-bm-paper' : done ? 'border-bm-orange-soft bg-bm-orange-soft' : 'border-bm-line bg-bm-paper text-bm-muted',
                  )}
                >
                  <span className="flex items-center gap-1.5 text-xs font-bold">
                    {done && <Check className="h-3.5 w-3.5 text-bm-orange" aria-label="Done" />}
                    <span className={done ? 'text-bm-orange' : undefined}>{st.n <= STAGES.length ? `Step ${st.n}` : 'Then'}</span>
                  </span>
                  <span className="font-semibold leading-tight">{st.title}</span>
                </li>
              );
            })}
          </ol>
        </nav>

        {!finished && (
          <section className={card}>
            <div className={eyebrow}>Step {current} of {STAGES.length}</div>
            <h2 className="mb-2 mt-1 font-serif text-3xl font-normal">Continue with Aura</h2>
            <p className="mb-4 mt-0 text-[15px] text-bm-muted">
              Choose your goal, help Aura understand you, check its findings, go deeper if you’d like, and get your final
              findings and coaching options. It takes about 15–25 minutes.
            </p>
            <button type="button" onClick={() => navigate('/aura')} className={darkBtn}>
              {auraStep > 0 ? 'Carry on where I left off' : 'Start with Aura'} <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </section>
        )}

        {finished && findings && (
          <section aria-labelledby="dash-findings" className={cn(card, 'flex flex-col gap-5')}>
            <div className="flex flex-col gap-1">
              <div className={eyebrow}>Your final findings</div>
              <h2 id="dash-findings" className="m-0 font-serif text-3xl font-normal">{findings.headline || goal}</h2>
            </div>
            {findings.summary && <p className="m-0 text-[16px] leading-relaxed">{findings.summary}</p>}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {!!findings.key_findings?.length && (
                <div className="flex flex-col gap-2">
                  <h3 className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">Key findings</h3>
                  <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-normal">
                    {findings.key_findings.map((t) => <li key={t}>{t}</li>)}
                  </ul>
                </div>
              )}
              {!!findings.coach_focus?.length && (
                <div className="flex flex-col gap-2">
                  <h3 className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">What to work on with {coach}</h3>
                  <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-normal">
                    {findings.coach_focus.map((t) => <li key={t}>{t}</li>)}
                  </ul>
                </div>
              )}
            </div>
            {findings.recommendation && (
              <p className="m-0 rounded-[14px] bg-bm-orange-soft px-5 py-4 text-[15px] leading-normal">
                <strong>Aura’s recommendation:</strong> {findings.recommendation}
              </p>
            )}
          </section>
        )}

        {finished && (
          <section aria-labelledby="dash-coach" className={cn(card, 'flex flex-col gap-4')}>
            <div>
              <div className={eyebrow}>Your coach</div>
              <h2 id="dash-coach" className="mb-0 mt-1 font-serif text-2xl font-normal">
                {coachName ? `You’re working with ${coachName}` : `Work with ${coach}`}
              </h2>
            </div>
            <p className="m-0 text-[15px] text-bm-muted">
              {coachName
                ? `Message ${coachName} about your goal, your findings or anything that’s getting in the way.`
                : 'Start with a free, no-obligation discovery call to talk through your findings, or send a message first.'}
            </p>
            <div className="flex flex-wrap gap-2.5">
              {coachName ? (
                <Link to="/my-coach" className={darkBtn}><MessageSquare className="h-4 w-4" aria-hidden /> Message {coachName}</Link>
              ) : (
                <>
                  <Link to="/my-coach?book=1" className={darkBtn}><Calendar className="h-4 w-4" aria-hidden /> Book a free discovery call</Link>
                  <Link to="/my-coach" className={lightBtn}>Message {coach} first</Link>
                </>
              )}
            </div>
          </section>
        )}

        {finished && <DeepDiveAssessments themeAreas={themeAreas} obstacles={obstacles} completed={assessmentsDone} />}
      </main>
    </div>
  );
}
