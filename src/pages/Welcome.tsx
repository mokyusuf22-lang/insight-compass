import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Clock, Flag, MapPin, MessageCircleQuestion, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { DeepDiveAssessments } from '@/components/DeepDiveAssessments';
import { findMyCoachAssignment, getCoachDisplayName } from '@/lib/coaching';
import { LoadingSpinner } from '@/components/assessment/LoadingSpinner';
import { UserHeader } from '@/components/UserHeader';
import { StageInfo } from '@/components/aura/flow/ui';
import { STAGES } from '@/lib/journey';
import { PRIMARY_COACH } from '@/lib/coachProfile';
import { AURA_COMMITTED_STEP, REFLECTION_PROMPT, StoredPhase, progressCheckWeek, type NextStep } from '@/lib/auraFlow';

interface Pathway {
  title: string;
  description: string | null;
  progress: number;
  phases: StoredPhase[];
  weeks: number;
}

interface LatestProgress { created_at: string; progress: number; next: NextStep | null }

const NEXT_LABEL: Record<NextStep, string> = {
  continue: 'Keep going independently',
  coach: 'Consider working with a coach',
  new_goal: 'Set your next goal',
};

const card = 'rounded-[18px] border border-bm-line bg-bm-paper p-6 md:p-7';
const eyebrow = 'text-xs font-bold uppercase tracking-[0.08em] text-bm-orange';
const darkBtn = 'inline-flex h-[46px] items-center gap-2 rounded-full bg-bm-ink px-6 text-[15px] font-semibold text-bm-paper hover:bg-black';
const lightBtn = 'inline-flex h-[46px] items-center gap-2 rounded-full border border-bm-edge px-6 text-[15px] font-semibold text-bm-ink hover:border-bm-ink';

export default function Welcome() {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const [loadingData, setLoadingData] = useState(true);
  const [pathway, setPathway] = useState<Pathway | null>(null);
  const [auraStep, setAuraStep] = useState(0);
  const [latest, setLatest] = useState<LatestProgress | null>(null);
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
        const [pathRes, assignment, appRes, auraRes, flagsRes, progressRes, commitRes] = await Promise.all([
          supabase.from('personal_paths').select('title, description, total_progress, phases')
            .eq('user_id', user.id).eq('is_active', true).order('created_at', { ascending: false }).limit(1).maybeSingle(),
          findMyCoachAssignment(user.id),
          supabase.from('coach_applications' as any).select('status').eq('user_id', user.id).maybeSingle(),
          supabase.from('aura_sessions').select('current_step, identified_themes, flow_data')
            .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
          supabase.from('profiles')
            .select('disc_completed, wheel_of_life_complete, blob_tree_complete, value_map_complete, strengths_completed')
            .eq('user_id', user.id).maybeSingle(),
          supabase.from('progress_assessments').select('created_at, progress, report')
            .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
          supabase.from('path_commitments' as any).select('chosen_path')
            .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        ]);

        const aura = auraRes.data as any;
        if (aura) {
          setAuraStep(aura.current_step ?? 0);
          const themes = Array.isArray(aura.identified_themes) ? aura.identified_themes : [];
          setThemeAreas(themes.map((t: any) => String(t.area ?? '')));
          setObstacles(Array.isArray(aura.flow_data?.obstacles) ? aura.flow_data.obstacles : []);
        }
        if (flagsRes.data) setAssessmentsDone(flagsRes.data as Record<string, boolean>);
        if (pathRes.error) console.error('Error loading pathway:', pathRes.error);
        if (appRes.error) console.error('Error loading coach application:', appRes.error);
        if ((appRes.data as any)?.status === 'pending') setCoachAppPending(true);

        if (pathRes.data) {
          const weeks = Number((commitRes.data as any)?.chosen_path?.weeks) || 12;
          setPathway({
            title: pathRes.data.title,
            description: pathRes.data.description,
            progress: pathRes.data.total_progress,
            phases: Array.isArray(pathRes.data.phases) ? (pathRes.data.phases as unknown as StoredPhase[]) : [],
            weeks,
          });
        }
        const p = progressRes.data as any;
        if (p) setLatest({ created_at: p.created_at, progress: p.progress, next: p.report?.next ?? null });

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
  }, [user, loading]);

  if (loading || loadingData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bm-cream">
        <LoadingSpinner size="lg" text="Loading your dashboard..." />
      </div>
    );
  }

  const userName = user?.user_metadata?.display_name || (user?.is_anonymous ? '' : user?.email?.split('@')[0]) || '';
  const started = !!pathway || !!profile?.path_committed;

  // Where the user is in the six stages.
  const stageDone = (n: number) =>
    n <= 4 ? started || (n < Math.min(auraStep, AURA_COMMITTED_STEP)) : n === 5 ? !!latest : false;
  const current = !started ? Math.max(1, Math.min(auraStep || 1, 4)) : latest ? 6 : 4;

  return (
    <div className="min-h-screen bg-bm-cream font-sans text-bm-ink">
      <UserHeader showHomeLink={false} />

      <main className="mx-auto flex w-full max-w-[1000px] flex-col gap-7 px-5 py-10 md:px-10">
        <header className="flex flex-col gap-2">
          <h1 className="m-0 font-serif text-4xl font-normal md:text-5xl">Welcome back{userName ? `, ${userName}` : ''}</h1>
          <p className="m-0 text-[17px] text-bm-muted">
            {started && pathway ? <>Your goal: <strong className="text-bm-ink">{pathway.title}</strong></> : 'Set a goal with Aura to get your personal pathway.'}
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
            {STAGES.map((st) => {
              const done = stageDone(st.n) && st.n !== current;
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
                    {done ? <Check className="h-3.5 w-3.5 text-bm-orange" aria-label="Done" /> : `Stage ${st.n}`}
                    {done && <span className="text-bm-orange">Stage {st.n}</span>}
                  </span>
                  <span className="font-semibold leading-tight">{st.title}</span>
                </li>
              );
            })}
          </ol>
        </nav>

        {!started && (
          <section className={card}>
            <div className={eyebrow}>Stage {current} of 6</div>
            <h2 className="mb-2 mt-1 font-serif text-3xl font-normal">Continue with Aura</h2>
            <p className="mb-4 mt-0 text-[15px] text-bm-muted">
              Choose your goal, tell Aura about yourself, check your initial insights and get your personal pathway.
              It takes about 15–20 minutes.
            </p>
            <button type="button" onClick={() => navigate('/aura')} className={darkBtn}>
              {auraStep > 0 ? 'Carry on where I left off' : 'Start with Aura'} <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </section>
        )}

        {/* Stage 4: read-only pathway */}
        {pathway && (
          <section aria-labelledby="dash-pathway" className={cn(card, 'flex flex-col gap-5')}>
            <div className="flex flex-col gap-1">
              <div className={eyebrow}>Stage 4 · Your Personal Pathway</div>
              <h2 id="dash-pathway" className="m-0 font-serif text-3xl font-normal">{pathway.title}</h2>
              {pathway.description && <p className="m-0 text-[15px] text-bm-muted">{pathway.description}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-bm-muted">Progress</span>
                <span className="font-semibold">{pathway.progress}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-bm-track" role="progressbar" aria-valuenow={pathway.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Pathway progress">
                <div className="h-2 rounded-full bg-bm-orange" style={{ width: `${pathway.progress}%` }} />
              </div>
              <p className="m-0 text-xs text-bm-muted">
                {latest
                  ? `From your progress assessment on ${new Date(latest.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.`
                  : 'Updated when you complete a progress assessment.'}
              </p>
            </div>

            <ol className="m-0 flex list-none flex-col gap-3 p-0">
              {pathway.phases.map((ph, pi) => {
                const tasks = ph.tasks ?? [];
                const milestone = ph.milestone || tasks[tasks.length - 1]?.successCriteria || tasks[tasks.length - 1]?.title;
                return (
                  <li key={ph.id ?? pi}>
                    <details open={pi === 0} className="group rounded-[14px] border border-bm-line bg-bm-cream">
                      <summary className="flex cursor-pointer list-none flex-wrap items-baseline justify-between gap-2 px-5 py-4">
                        <span className="font-serif text-xl">Phase {pi + 1}: {ph.title}</span>
                        <span className="text-sm text-bm-muted">{ph.duration} · {tasks.length} activities</span>
                      </summary>
                      <div className="flex flex-col gap-3 px-5 pb-5">
                        <ul className="m-0 flex list-none flex-col gap-2 p-0">
                          {tasks.map((t, ti) => (
                            <li key={t.id ?? ti} className="flex flex-col gap-1 rounded-xl bg-bm-paper px-4 py-3">
                              <span className="text-[15px] font-semibold">{t.title}</span>
                              {t.description && <span className="text-sm leading-normal text-bm-muted">{t.description}</span>}
                              {t.instructions && t.instructions.length > 0 && (
                                <ol className="m-0 mt-1 list-decimal pl-5 text-sm leading-normal">
                                  {t.instructions.map((step) => <li key={step}>{step}</li>)}
                                </ol>
                              )}
                              {t.where && (
                                <span className="flex gap-1.5 text-sm leading-normal text-bm-orange">
                                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span>{t.where}</span>
                                </span>
                              )}
                              {(t.estimatedMinutes || t.costNote) && (
                                <span className="text-xs text-bm-muted">
                                  {[t.estimatedMinutes && `About ${t.estimatedMinutes} minutes`, t.costNote && `Typical cost: ${t.costNote}`].filter(Boolean).join(' · ')}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                        <div className="flex flex-col gap-1.5 text-sm">
                          {milestone && <span className="flex gap-2"><Flag className="mt-0.5 h-4 w-4 shrink-0 text-bm-orange" aria-hidden /><span><strong>Milestone:</strong> {milestone}</span></span>}
                          <span className="flex gap-2"><MessageCircleQuestion className="mt-0.5 h-4 w-4 shrink-0 text-bm-orange" aria-hidden /><span><strong>Reflection point:</strong> {ph.reflection || REFLECTION_PROMPT}</span></span>
                        </div>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ol>
            <p className="m-0 text-sm text-bm-muted">Format: {STAGES[3].format}.</p>
          </section>
        )}

        {/* Stage 5 and 6 */}
        {pathway && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section aria-labelledby="dash-progress" className={cn(card, 'flex flex-col gap-4')}>
              <div>
                <div className={eyebrow}>Stage 5 · Progress Assessment</div>
                <h2 id="dash-progress" className="mb-0 mt-1 font-serif text-2xl font-normal">
                  {latest ? 'Your last progress report' : `Check your progress around week ${progressCheckWeek(pathway.weeks)}`}
                </h2>
              </div>
              {latest?.next ? (
                <p className="m-0 text-[15px]">
                  Recommended next step: <strong>{NEXT_LABEL[latest.next]}</strong>
                </p>
              ) : (
                <p className="m-0 text-[15px] text-bm-muted">{STAGES[4].happens} {STAGES[4].receive}</p>
              )}
              <p className="m-0 text-sm text-bm-muted">{STAGES[4].duration} · {STAGES[4].format}</p>
              <div className="mt-auto">
                <Link to="/progress" className={latest ? lightBtn : darkBtn}>
                  {latest ? 'See report or take it again' : 'Take the progress assessment'} <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </section>

            <section aria-labelledby="dash-next" className={cn(card, 'flex flex-col gap-4')}>
              <div>
                <div className={eyebrow}>Stage 6 · Continue or work with a coach</div>
                <h2 id="dash-next" className="mb-0 mt-1 font-serif text-2xl font-normal">
                  {coachName ? `You’re working with ${coachName}` : 'Choose your support'}
                </h2>
              </div>
              <p className="m-0 text-[15px] text-bm-muted">
                {coachName
                  ? `Message ${coachName} about your pathway, your progress or anything that’s getting in the way.`
                  : 'Carry on independently with your pathway, or find out how a professional coach could help. Discovery calls are free, with no obligation.'}
              </p>
              <div className="mt-auto flex flex-wrap gap-2.5">
                {coachName ? (
                  <Link to="/my-coach" className={darkBtn}><MessageSquare className="h-4 w-4" aria-hidden /> Message {coachName}</Link>
                ) : (
                  <Link to="/my-coach" className={latest?.next === 'coach' ? darkBtn : lightBtn}>
                    Explore coaching <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                )}
              </div>
            </section>
          </div>
        )}

        {started && (
          <details className={card}>
            <summary className="cursor-pointer list-none font-semibold">How each stage works</summary>
            <div className="mt-4 flex flex-col gap-4">
              {STAGES.map((st) => (
                <div key={st.n} className="flex flex-col gap-2">
                  <div className="font-semibold">Stage {st.n}: {st.title}</div>
                  <StageInfo stage={st} />
                </div>
              ))}
            </div>
          </details>
        )}

        {started && <DeepDiveAssessments themeAreas={themeAreas} obstacles={obstacles} completed={assessmentsDone} />}
      </main>
    </div>
  );
}
