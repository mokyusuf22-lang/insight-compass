import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { asJson } from '@/lib/json';
import {
  AURA_DONE_STEP, AuraFlowState, DeepDive, DeeperChoice, FLOW_VERSION, FinalFindings, GoalCheck, LAST_FLOW_STEP, Theme,
  auraSummary, buildInsights, fallbackFindings, fallbackQuestions, findingsRequest, freshFlowState,
  migrateFlowState, questionsRequest, requestKey, resolveGoal, themesRequest,
} from '@/lib/auraFlow';
import { assessmentSummaries } from '@/lib/assessmentSummary';
import { STAGES } from '@/lib/journey';
import { WelcomeStep } from '@/components/aura/flow/WelcomeStep';
import { GoalStep } from '@/components/aura/flow/GoalStep';
import { AboutStep } from '@/components/aura/flow/AboutStep';
import { InsightsStep } from '@/components/aura/flow/InsightsStep';
import { DeeperStep } from '@/components/aura/flow/DeeperStep';
import { CoachOption, FinalStep } from '@/components/aura/flow/FinalStep';
import { Wordmark } from '@/components/aura/flow/ui';
import { LoadingSpinner } from '@/components/assessment/LoadingSpinner';

const MIN_ANALYSE_MS = 1400;
const draftKey = (userId: string) => `aura_flow_v2:${userId}`;
type Status = 'idle' | 'loading' | 'error';
type DoneFlags = Partial<Record<DeepDive['flag'], boolean>>;

/** Log the edge function's { error, stage } body, not just "non-2xx status". */
async function logAiError(label: string, err: unknown) {
  let detail: unknown = err;
  const ctx = (err as { context?: Response })?.context;
  if (ctx && typeof ctx.json === 'function') {
    try { detail = await ctx.clone().json(); } catch { /* not JSON */ }
  }
  console.error(`${label}:`, detail);
}

export default function AuraFlow() {
  const { user, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const startNew = params.get('new') === '1';
  // Sent from an assessment's results page: 'coach' or 'assessments'.
  const next = params.get('next');

  const [s, setS] = useState<AuraFlowState>(() => freshFlowState());
  const [ready, setReady] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [questionsStatus, setQuestionsStatus] = useState<Status>('idle');
  const [findingsStatus, setFindingsStatus] = useState<Status>('idle');
  const [doneFlags, setDoneFlags] = useState<DoneFlags>({});

  const stateRef = useRef(s);
  stateRef.current = s;
  // Keys of the AI requests in flight (drops stale responses and duplicate calls).
  const questionsInFlight = useRef<string | null>(null);
  const findingsInFlight = useRef<string | null>(null);
  // Lets the themes-failed toast retry without a stale closure.
  const analyseRef = useRef<(() => void) | null>(null);
  // Set false if the flow_data column hasn't been migrated yet; we then save the core columns only.
  const flowDataSupported = useRef(true);

  const m = resolveGoal(s);

  const update = useCallback((patch: Partial<AuraFlowState>) => setS((prev) => ({ ...prev, ...patch })), []);

  const loadDoneFlags = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from('profiles')
      .select('disc_completed, wheel_of_life_complete, blob_tree_complete, value_map_complete, strengths_completed')
      .eq('user_id', user.id).maybeSingle();
    if (data) setDoneFlags(data as DoneFlags);
  }, [user]);

  // ── Load / resume ─────────────────────────────────────────
  useEffect(() => {
    if (loading) return;
    if (!user) { navigate('/auth', { state: { from: '/aura' } }); return; }

    const load = async () => {
      const { data: existing } = await supabase
        .from('aura_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      const row = existing;
      const fallbackName = row?.name || user.user_metadata?.display_name || '';

      if (row && !startNew) {
        const finished = (row.current_step ?? 0) >= AURA_DONE_STEP;
        // Sessions from the old 7-step flow have no flow_data; step 7 meant "finished".
        const legacyDone = !row.flow_data && (row.current_step ?? 0) >= 7;
        if (finished || legacyDone) { navigate(next === 'coach' ? '/my-coach' : '/welcome', { replace: true }); return; }

        let restored: AuraFlowState | null = null;
        try {
          const raw = localStorage.getItem(draftKey(user.id));
          if (raw) restored = migrateFlowState(JSON.parse(raw), fallbackName);
        } catch { /* ignore corrupt draft */ }
        if (!restored && row.flow_data) restored = migrateFlowState(row.flow_data, fallbackName);

        let state = restored ?? freshFlowState(fallbackName);
        if (next) {
          // Findings need the goal and answers from steps 1–3; before that, send them on directly.
          if (state.maxStep < 4) {
            if (next === 'coach') { navigate('/my-coach', { replace: true }); return; }
          } else {
            state = next === 'coach'
              ? { ...state, step: LAST_FLOW_STEP, maxStep: LAST_FLOW_STEP, deeper: state.deeper ?? 'assessment' }
              : { ...state, step: 4, deeper: 'assessment' };
          }
          navigate('/aura', { replace: true });
        }
        setSessionId(row.id);
        setS(state);
      } else {
        if (next) { navigate(next === 'coach' ? '/my-coach' : '/welcome', { replace: true }); return; }
        localStorage.removeItem(draftKey(user.id));
        const { data: created, error } = await supabase
          .from('aura_sessions')
          .insert({ user_id: user.id, name: fallbackName || null, email: user.email ?? null, current_step: 0 })
          .select('id')
          .single();
        if (error) console.error('Error creating aura session:', error);
        setSessionId(created?.id ?? null);
        setS(freshFlowState(fallbackName));
        if (startNew) navigate('/aura', { replace: true });
      }
      await loadDoneFlags();
      setReady(true);
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading]);

  // Coming back from an assessment in another tab: refresh which ones are done.
  useEffect(() => {
    const onFocus = () => { if (stateRef.current.step === 4) loadDoneFlags(); };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadDoneFlags]);

  // ── Persist: localStorage immediately, DB debounced ───────
  useEffect(() => {
    if (!ready || !user) return;
    const stored = { ...s, v: FLOW_VERSION };
    try { localStorage.setItem(draftKey(user.id), JSON.stringify(stored)); } catch { /* storage full or blocked */ }
    if (!sessionId) return;

    const t = setTimeout(async () => {
      const cur = resolveGoal(s);
      const core = {
        name: s.name.trim() || null,
        challenge_text: cur.has ? cur.title : null,
        identified_themes: cur.goal
          ? cur.goal.themes.map(([area, conf, explanation]) => ({ area, confidence: conf / 100, explanation }))
          : null,
        aura_summary: cur.has && s.level ? auraSummary(s, cur) : null,
        current_step: s.step,
      };
      const payload = flowDataSupported.current ? { ...core, flow_data: asJson(stored) } : core;
      const { error } = await supabase.from('aura_sessions').update(payload).eq('id', sessionId);
      if (error && flowDataSupported.current && /flow_data/.test(error.message)) {
        flowDataSupported.current = false;
        await supabase.from('aura_sessions').update(core).eq('id', sessionId);
      } else if (error) {
        console.error('Error saving aura session:', error);
      }
    }, 800);
    return () => clearTimeout(t);
  }, [s, ready, user, sessionId]);

  // ── Step 3: AI summary and suggested priorities ──────────────────────────
  // Cached by request payload, so going Back or reloading doesn't re-spend an AI call.
  const analyse = useCallback(async () => {
    const cur = stateRef.current;
    const goal = resolveGoal(cur);
    if (!goal.has) return;
    const payload = themesRequest(cur, goal);
    const key = requestKey(payload);
    if (cur.themesKey === key && cur.aiThemes && cur.aiSummary) return;

    setAnalysing(true);
    const started = Date.now();
    let aiThemes: Theme[] | null = null;
    let aiSummary: string | null = null;
    let goalCheck: GoalCheck | null = null;
    try {
      const { data, error } = await supabase.functions.invoke('aura-plan', { body: { mode: 'themes', ...payload } });
      if (error) throw error;
      aiSummary = typeof data?.summary === 'string' && data.summary.trim() ? data.summary.trim() : null;
      const gc = data?.goalCheck;
      goalCheck = gc && gc.realistic === false && typeof gc.concern === 'string' && gc.concern.trim()
        ? { realistic: false, concern: gc.concern.trim(), suggestion: typeof gc.suggestion === 'string' ? gc.suggestion.trim() : '' }
        : null;
      aiThemes = (data?.themes ?? []).map((t: { area: string; confidence: number; why: string }): Theme => [t.area, t.confidence, t.why]);
    } catch (err) {
      // Fall back to generic themes rather than blocking the flow, but tell the user and offer a retry.
      await logAiError('aura-plan themes failed, using defaults', err);
      toast.error('Aura couldn’t tailor your findings just now, so these are general ones.', {
        action: { label: 'Try again', onClick: () => analyseRef.current?.() },
      });
    }

    const wait = MIN_ANALYSE_MS - (Date.now() - started);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    const ok = !!aiThemes?.length;
    setS((prev) => ({ ...prev, aiThemes: ok ? aiThemes : null, aiSummary: ok ? aiSummary : null, themesKey: ok ? key : null, goalCheck: ok ? goalCheck : null }));
    setAnalysing(false);
  }, []);

  analyseRef.current = analyse;

  // ── Step 4: tailored questions ────────────────────────────
  const ensureQuestions = useCallback(async (force = false) => {
    const cur = stateRef.current;
    const goal = resolveGoal(cur);
    if (!goal.has) return;
    const key = requestKey(questionsRequest(cur, goal));
    if (!force && cur.tailored?.key === key) return;
    if (questionsInFlight.current === key) return;

    questionsInFlight.current = key;
    setQuestionsStatus('loading');
    let questions: string[] | null = null;
    try {
      const { data, error } = await supabase.functions.invoke('aura-plan', { body: { mode: 'questions', ...questionsRequest(cur, goal) } });
      if (error) throw error;
      if (Array.isArray(data?.questions) && data.questions.length) questions = data.questions as string[];
      else throw new Error('No questions');
    } catch (err) {
      await logAiError('aura-plan questions failed, using general ones', err);
    }
    if (questionsInFlight.current !== key) return;
    questionsInFlight.current = null;
    setS((prev) => ({
      ...prev,
      // Keep existing answers only if the questions are unchanged.
      tailoredAnswers: prev.tailored?.questions.join('|') === (questions ?? []).join('|') ? prev.tailoredAnswers : [],
      tailored: { key: questions ? key : '', questions: questions ?? fallbackQuestions(cur, goal) },
    }));
    setQuestionsStatus(questions ? 'idle' : 'error');
  }, []);

  // ── Step 5: final findings ────────────────────────────────
  const ensureFindings = useCallback(async (force = false) => {
    const cur = stateRef.current;
    const goal = resolveGoal(cur);
    if (!goal.has || !user) return;
    const assessments = await assessmentSummaries(user.id).catch(() => [] as string[]);
    const payload = findingsRequest(cur, goal, assessments);
    const key = requestKey(payload);
    if (!force && cur.findings?.key === key) return;
    if (findingsInFlight.current === key) return;

    findingsInFlight.current = key;
    setFindingsStatus('loading');
    let data: FinalFindings | null = null;
    try {
      const res = await supabase.functions.invoke('aura-plan', { body: { mode: 'findings', ...payload } });
      if (res.error) throw res.error;
      if (!res.data?.summary) throw new Error('Empty findings');
      data = res.data as FinalFindings;
    } catch (err) {
      await logAiError('aura-plan findings failed, using rule-based findings', err);
    }
    if (findingsInFlight.current !== key) return;
    findingsInFlight.current = null;
    setS((prev) => ({ ...prev, findings: { key: data ? key : '', data: data ?? fallbackFindings(cur, goal, assessments) } }));
    setFindingsStatus(data ? 'idle' : 'error');
  }, [user]);

  // Resuming part-way: make sure the AI content matches the saved answers.
  useEffect(() => {
    if (!ready) return;
    if (s.step === 3) analyse();
    if (s.step === 4 && s.deeper === 'questions') ensureQuestions();
    if (s.step === LAST_FLOW_STEP) ensureFindings();
    // Only on load; later changes go through go().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const go = useCallback((n: number) => {
    setS((prev) => ({ ...prev, step: n, maxStep: Math.max(prev.maxStep, n) }));
    if (n === 3) analyse();
    if (n === 4) loadDoneFlags();
    if (n === LAST_FLOW_STEP) setTimeout(() => ensureFindings(), 0);
    window.scrollTo({ top: 0 });
  }, [analyse, ensureFindings, loadDoneFlags]);

  const chooseDeeper = useCallback((choice: DeeperChoice) => {
    setS((prev) => ({ ...prev, deeper: choice }));
    if (choice === 'questions') setTimeout(() => ensureQuestions(), 0);
  }, [ensureQuestions]);

  const startAssessment = (d: DeepDive) => {
    // The draft is already saved; the dashboard sends them back here when they finish.
    navigate(d.route);
  };

  const resetDown = useCallback((): Partial<AuraFlowState> => ({
    aiThemes: null, aiSummary: null, themesKey: null, tailored: null, tailoredAnswers: [], findings: null,
    maxStep: Math.min(stateRef.current.maxStep, 1),
  }), []);

  const restart = () => {
    questionsInFlight.current = null;
    findingsInFlight.current = null;
    setAnalysing(false);
    setQuestionsStatus('idle');
    setFindingsStatus('idle');
    setS(freshFlowState(s.name));
  };

  // ── Finish: save the findings the coach and dashboard read ─
  const finish = async (option: CoachOption, coachId?: string) => {
    if (!user || !m.has || !s.findings) return;
    setSaving(true);
    try {
      const f = s.findings.data;
      const ins = buildInsights(s, m);
      const qs = s.deeper === 'questions' ? s.tailored?.questions ?? [] : [];
      const results = await Promise.all([
        supabase.from('reality_reports').insert({
          user_id: user.id,
          generated_summary: JSON.stringify({
            headline: f.headline || `Findings for “${m.title}”`,
            summary: f.summary,
            key_findings: f.keyFindings,
            coach_focus: f.coachFocus,
            recommendation: f.recommendation,
            initial_summary: ins.summary,
            constraints: ins.constraints,
            priorities: ins.priorities.map(([area, , why]) => ({ area, why })),
            tailored: qs.map((q, i) => ({ q, a: (s.tailoredAnswers[i] ?? '').trim() })).filter((x) => x.a),
            deeper: s.deeper,
            accurate: s.accurate,
            correction: s.correction.trim() || null,
            goal_concern: s.goalCheck && !s.goalCheck.realistic ? s.goalCheck.concern : null,
            source: 'aura',
          }),
          strengths: ins.strengths,
          risks: ins.barriers,
          key_constraints: ins.constraints,
        }),
        supabase.from('profiles').update({ reality_report_generated: true }).eq('user_id', user.id),
      ]);
      const failed = results.find((r) => r.error);
      if (failed?.error) throw failed.error;

      if (sessionId) {
        const done = { ...s, v: FLOW_VERSION, step: AURA_DONE_STEP };
        const core = { current_step: AURA_DONE_STEP, user_confirmed: s.accurate !== 'no' };
        await supabase.from('aura_sessions')
          .update((flowDataSupported.current ? { ...core, flow_data: asJson(done) } : core))
          .eq('id', sessionId);
      }
      localStorage.removeItem(draftKey(user.id));
      await refreshProfile();
      const chosen = coachId ? `coach=${encodeURIComponent(coachId)}` : '';
      navigate(option === 'call' ? `/my-coach?book=1${chosen ? `&${chosen}` : ''}` : option === 'message' ? `/my-coach${chosen ? `?${chosen}` : ''}` : '/welcome');
    } catch (err) {
      console.error('Error saving findings:', err);
      toast.error('We couldn’t save your findings. Please try again.');
      setSaving(false);
    }
  };

  if (loading || !ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bm-cream">
        <LoadingSpinner size="lg" text="Loading..." />
      </div>
    );
  }

  const stepProps = { s, m, update, go };
  const showRail = s.step >= 1 && s.step <= LAST_FLOW_STEP;

  return (
    <div className="relative flex min-h-screen bg-bm-cream font-sans text-bm-ink">
      {showRail && (
        // Outer div stretches with the page so the sand background runs full height; the rail itself stays sticky.
        <div className="hidden w-[260px] shrink-0 border-r border-bm-line bg-bm-sand lg:block">
        <aside className="sticky top-0 flex h-screen flex-col gap-9 px-[22px] py-8">
          <Wordmark />
          <nav aria-label="Progress" className="flex flex-col gap-1">
            {STAGES.map(({ n, short: label, by }) => {
              const cur = s.step === n;
              const done = !cur && n <= s.maxStep;
              const locked = n > s.maxStep;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => go(n)}
                  disabled={locked || analysing}
                  aria-current={cur ? 'step' : undefined}
                  className={cn(
                    'flex min-h-11 items-center gap-3 rounded-[10px] px-2.5 py-2 text-left text-[15px] disabled:cursor-not-allowed',
                    cur ? 'bg-bm-paper font-bold' : 'bg-transparent font-medium',
                    locked ? 'text-bm-muted' : 'text-bm-ink',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border-[1.5px] text-xs font-bold',
                      cur ? 'border-bm-ink bg-bm-ink text-bm-paper'
                        : done ? 'border-bm-orange bg-bm-orange text-bm-paper'
                        : 'border-bm-stone bg-transparent text-bm-muted',
                    )}
                  >
                    {n}
                  </span>
                  <span className="flex flex-col">
                    <span>{label}</span>
                    <span className="text-xs font-normal text-bm-muted">{by === 'Aura' ? 'From Aura' : 'From you'}</span>
                  </span>
                </button>
              );
            })}
            <div className="flex min-h-11 items-center gap-3 px-2.5 py-2 text-[15px] text-bm-muted">
              <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-dashed border-bm-stone text-xs" aria-hidden>→</span>
              Your coach
            </div>
          </nav>
          {m.has && (
            <div className="mt-auto flex flex-col gap-1.5 rounded-[14px] border border-bm-line bg-bm-paper p-4">
              <div className="text-xs font-bold uppercase tracking-[0.08em] text-bm-muted">Your goal</div>
              <div className="font-serif text-[22px] leading-[1.15]">{m.title}</div>
            </div>
          )}
        </aside>
        </div>
      )}

      <main className="relative flex min-w-0 flex-grow flex-col">
        <button
          type="button"
          onClick={restart}
          className="absolute right-4 top-3.5 z-10 flex h-8 items-center gap-1.5 rounded-full border border-bm-line bg-bm-paper px-3 text-xs font-semibold text-bm-muted"
        >
          <RotateCcw className="h-[13px] w-[13px]" aria-hidden />
          Start over
        </button>

        {showRail && (
          <div className="flex flex-col gap-3 border-b border-bm-line bg-bm-sand px-5 pb-4 pt-4 lg:hidden">
            <Wordmark className="text-2xl" />
            <div className="h-1.5 overflow-hidden rounded-full bg-bm-track" aria-hidden>
              <div className="h-1.5 rounded-full bg-bm-orange transition-all" style={{ width: `${(s.step / LAST_FLOW_STEP) * 100}%` }} />
            </div>
            <span className="text-xs font-semibold text-bm-muted">Step {s.step} of {LAST_FLOW_STEP} · {STAGES[s.step - 1]?.title}</span>
          </div>
        )}

        {s.step === 0 ? (
          <WelcomeStep {...stepProps} />
        ) : (
          <div className="mx-auto flex w-full max-w-[1100px] flex-grow flex-col px-5 pb-7 pt-8 md:px-14 md:pt-11">
            {s.step === 1 && <GoalStep {...stepProps} resetDown={resetDown} />}
            {s.step === 2 && <AboutStep {...stepProps} />}
            {s.step === 3 && <InsightsStep {...stepProps} analysing={analysing} onConfirm={() => go(4)} />}
            {s.step === 4 && (
              <DeeperStep
                {...stepProps}
                questionsStatus={questionsStatus}
                onRetryQuestions={() => ensureQuestions(true)}
                onChoose={chooseDeeper}
                done={doneFlags}
                onStartAssessment={startAssessment}
              />
            )}
            {s.step === LAST_FLOW_STEP && (
              <FinalStep
                {...stepProps}
                findingsStatus={findingsStatus}
                onRetryFindings={() => ensureFindings(true)}
                saving={saving}
                onFinish={finish}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
