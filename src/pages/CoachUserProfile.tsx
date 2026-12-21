import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { stringArray } from '@/lib/json';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { LoadingSpinner } from '@/components/assessment/LoadingSpinner';
import { AuraBrief, AuraBriefData } from '@/components/coaching/AuraBrief';
import { coreValues } from '@/data/valueMapData';
import { findCoachClientAssignment } from '@/lib/coaching';
import { AURA_DONE_STEP } from '@/lib/auraFlow';
import {
  ArrowLeft,
  MessageSquare,
  BarChart3,
  Target,
  CheckCircle2,
  Clock,
  Zap,
  TreePine,
  Compass,
  Brain,
  Waypoints,
  Sparkles,
} from 'lucide-react';

interface UserProfile {
  email: string | null;
  disc_completed: boolean;
  value_map_complete: boolean;
  wheel_of_life_complete: boolean;
  blob_tree_complete: boolean;
  strengths_completed: boolean;
  path_committed: boolean;
  personal_path_generated: boolean;
  onboarding_complete: boolean;
  created_at: string;
}

interface AuraSession {
  name: string | null;
  challenge_text: string | null;
  identified_themes: unknown;
  aura_summary: string | null;
  current_step: number | null;
  flow_data: AuraBriefData | null;
}

type StrengthItem = string | { name?: string; strength?: string; description?: string };

/**
 * Assessment results JSON. Rows written by different app versions use different field
 * names, so every field is optional and the displays below try each known name in turn.
 */
interface StoredResults {
  scores?: Record<string, number>;
  ratings?: Record<string, number>;
  D?: number; I?: number; S?: number; C?: number;
  primaryStyle?: string; primaryType?: string; type?: string; summary?: string;
  selectedBlob?: number | string | null; desiredBlob?: number | string | null;
  blob?: number | string; position?: number | string;
  interpretation?: string; meaning?: string;
  topValues?: string[]; selectedValues?: string[]; values?: string[];
  ranked_strengths?: StrengthItem[]; topStrengths?: StrengthItem[]; strengths?: StrengthItem[];
}
type ResultsProps = { results: StoredResults | null };

interface AssessmentResult {
  assessment_type: string;
  completed_at: string | null;
  is_complete: boolean;
  results: StoredResults | null;
}

/** reality_reports.generated_summary: Aura's final findings (older reports hold initial insights only). */
interface FindingsReport {
  headline?: string;
  summary?: string;
  key_findings?: string[];
  coach_focus?: string[];
  recommendation?: string;
  tailored?: { q: string; a: string }[];
  working?: string;
  key_insight?: string;
  drives?: string;
  correction?: string | null;
}

const DISC_LABELS: Record<string, string> = {
  D: 'Dominance',
  I: 'Influence',
  S: 'Steadiness',
  C: 'Conscientiousness',
};

const DISC_COLORS: Record<string, string> = {
  D: 'bg-red-500',
  I: 'bg-yellow-400',
  S: 'bg-green-500',
  C: 'bg-blue-500',
};

function DISCResultsDisplay({ results }: ResultsProps) {
  if (!results) return <p className="text-sm text-muted-foreground">No results data.</p>;
  const scores: Record<string, number> = results.scores
    || Object.fromEntries((['D', 'I', 'S', 'C'] as const).filter((k) => typeof results[k] === 'number').map((k) => [k, Number(results[k])]));
  const primaryType: string = results.primaryStyle || results.primaryType || results.type || '';
  return (
    <div className="space-y-3">
      {primaryType && (
        <p className="text-sm font-medium text-foreground mb-4">
          Primary style: <span className="text-accent font-semibold">{DISC_LABELS[primaryType] ? `${primaryType} — ${DISC_LABELS[primaryType]}` : primaryType}</span>
        </p>
      )}
      {results.summary && <p className="text-sm text-muted-foreground leading-relaxed">{results.summary}</p>}
      {Object.entries(scores).map(([key, val]) => (
        <div key={key}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-medium text-foreground">{key} — {DISC_LABELS[key] || key}</span>
            <span className="text-muted-foreground">{Math.round(Number(val))}%</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${DISC_COLORS[key] || 'bg-accent'}`}
              style={{ width: `${Math.min(100, Math.round(Number(val)))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function WheelOfLifeDisplay({ results }: ResultsProps) {
  if (!results) return <p className="text-sm text-muted-foreground">No results data.</p>;
  const scores: Record<string, number> = results.scores || results.ratings || {};
  return (
    <div className="space-y-3">
      {Object.entries(scores).map(([area, score]) => (
        <div key={area}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-medium text-foreground">{area}</span>
            <span className="text-muted-foreground">{score}/10</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-accent rounded-full"
              style={{ width: `${(Number(score) / 10) * 100}%` }}
            />
          </div>
        </div>
      ))}
      {Object.keys(scores).length === 0 && (
        <p className="text-sm text-muted-foreground">Results stored but no score breakdown available.</p>
      )}
    </div>
  );
}

function BlobTreeDisplay({ results }: ResultsProps) {
  if (!results) return <p className="text-sm text-muted-foreground">No results data.</p>;
  const blob = results.selectedBlob ?? results.blob ?? results.position ?? null;
  const interpretation = results.interpretation || results.meaning || null;
  return (
    <div className="space-y-2">
      {blob !== null && (
        <p className="text-sm text-foreground">
          Selected position: <span className="font-semibold text-accent">#{blob}</span>
        </p>
      )}
      {interpretation && (
        <p className="text-sm text-muted-foreground leading-relaxed">{interpretation}</p>
      )}
      {blob === null && !interpretation && (
        <p className="text-sm text-muted-foreground">Results stored but no position data available.</p>
      )}
    </div>
  );
}

function ValueMapDisplay({ results }: ResultsProps) {
  if (!results) return <p className="text-sm text-muted-foreground">No results data.</p>;
  const raw: string[] = results.topValues || results.selectedValues || results.values || [];
  const values = raw.map((id) => coreValues.find((v) => v.id === id)?.name ?? id);
  if (values.length === 0) return <p className="text-sm text-muted-foreground">Results stored but no values list available.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {values.map((v: string, i: number) => (
        <span key={i} className="text-xs bg-accent/10 text-accent px-2.5 py-1 rounded-full font-medium">
          {v}
        </span>
      ))}
    </div>
  );
}

function StrengthsDisplay({ results }: ResultsProps) {
  if (!results) return <p className="text-sm text-muted-foreground">No results data.</p>;
  const strengths: StrengthItem[] = (results.ranked_strengths || results.topStrengths || results.strengths || []).slice(0, 5);
  if (strengths.length === 0) return <p className="text-sm text-muted-foreground">Results stored but no strengths data available.</p>;
  return (
    <div className="space-y-3">
      {strengths.map((s, i) => (
        <div key={i} className="flex items-start gap-3">
          <div className="w-6 h-6 rounded-full bg-bm-orange-dark text-white text-xs flex items-center justify-center font-bold flex-shrink-0 mt-0.5">
            {i + 1}
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{typeof s === 'string' ? s : s.name || s.strength}</p>
            {typeof s !== 'string' && s.description && <p className="text-xs text-muted-foreground mt-0.5">{s.description}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

const ASSESSMENT_META: Record<string, { label: string; icon: React.ReactNode; component: React.FC<ResultsProps> }> = {
  disc: { label: 'DISC Profile', icon: <BarChart3 className="w-4 h-4" />, component: DISCResultsDisplay },
  wheel_of_life: { label: 'Wheel of Life', icon: <Target className="w-4 h-4" />, component: WheelOfLifeDisplay },
  blob_tree: { label: 'Blob Tree', icon: <TreePine className="w-4 h-4" />, component: BlobTreeDisplay },
  value_map: { label: 'Value Map', icon: <Compass className="w-4 h-4" />, component: ValueMapDisplay },
  strengths: { label: 'Strengths', icon: <Zap className="w-4 h-4" />, component: StrengthsDisplay },
  mbti: { label: 'MBTI', icon: <Brain className="w-4 h-4" />, component: ({ results }) => (
    <p className="text-sm text-foreground">{results?.type || 'Result stored'}</p>
  )},
};

export default function CoachUserProfile() {
  const { userId } = useParams<{ userId: string }>();
  const { user, loading: authLoading, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [auraSession, setAuraSession] = useState<AuraSession | null>(null);
  const [assessments, setAssessments] = useState<AssessmentResult[]>([]);
  const [report, setReport] = useState<FindingsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
  }, [user, authLoading, navigate]);

  useEffect(() => {
    const load = async () => {
      if (!user || !userId) return;

      const assignment = await findCoachClientAssignment(user.id, userId);
      if (!assignment && !isAdmin) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const [profileRes, auraRes, discRes, valuesRes, wheelRes, blobRes, strengthsRes, reportRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle(),
        supabase
          .from('aura_sessions')
          .select('name, challenge_text, identified_themes, aura_summary, current_step, flow_data')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.from('disc_assessments').select('result, created_at, is_complete').eq('user_id', userId).eq('is_complete', true).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('value_map_assessments').select('ranked_values, is_complete, created_at').eq('user_id', userId).eq('is_complete', true).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('wheel_of_life_assessments').select('scores, is_complete, created_at').eq('user_id', userId).eq('is_complete', true).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('blob_tree_assessments').select('current_blob, desired_blob, is_complete, created_at').eq('user_id', userId).eq('is_complete', true).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('strengths_assessments').select('result, is_complete, created_at').eq('user_id', userId).eq('is_complete', true).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase
          .from('reality_reports')
          .select('generated_summary')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      try {
        setReport(reportRes.data?.generated_summary ? JSON.parse(reportRes.data.generated_summary) : null);
      } catch { setReport(null); }
      setProfile(profileRes.data as UserProfile | null);
      setAuraSession(auraRes.data as AuraSession | null);

      const builtAssessments: AssessmentResult[] = [];
      if (discRes.data?.is_complete) builtAssessments.push({ assessment_type: 'disc', completed_at: discRes.data.created_at, is_complete: true, results: discRes.data.result as StoredResults | null });
      if (valuesRes.data?.is_complete) builtAssessments.push({ assessment_type: 'value_map', completed_at: valuesRes.data.created_at, is_complete: true, results: { topValues: stringArray(valuesRes.data.ranked_values) } });
      if (wheelRes.data?.is_complete) builtAssessments.push({ assessment_type: 'wheel_of_life', completed_at: wheelRes.data.created_at, is_complete: true, results: { scores: wheelRes.data.scores as Record<string, number> } });
      if (blobRes.data?.is_complete) builtAssessments.push({ assessment_type: 'blob_tree', completed_at: blobRes.data.created_at, is_complete: true, results: { selectedBlob: blobRes.data.current_blob, desiredBlob: blobRes.data.desired_blob } });
      if (strengthsRes.data?.is_complete) builtAssessments.push({ assessment_type: 'strengths', completed_at: strengthsRes.data.created_at, is_complete: true, results: strengthsRes.data.result as StoredResults | null });
      setAssessments(builtAssessments);

      setLoading(false);
    };

    if (!authLoading && user) load();
  }, [user, authLoading, userId, isAdmin]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background flex-col gap-4">
        <p className="text-muted-foreground">Client not found or access denied.</p>
        <Button onClick={() => navigate('/coach')} variant="outline">Back to Dashboard</Button>
      </div>
    );
  }

  const displayName = auraSession?.name || profile?.email || userId;

  const completionItems = [
    { label: 'DISC Profile', done: profile?.disc_completed },
    { label: 'Wheel of Life', done: profile?.wheel_of_life_complete },
    { label: 'Blob Tree', done: profile?.blob_tree_complete },
    { label: 'Value Map', done: profile?.value_map_complete },
    { label: 'Strengths', done: profile?.strengths_completed },
    { label: 'Aura findings', done: (auraSession?.current_step ?? 0) >= AURA_DONE_STEP },
  ];

  const doneCount = completionItems.filter(i => i.done).length;

  // Older sessions stored themes as plain strings; newer ones as { area, confidence, explanation }.
  const themes: (string | { area?: string })[] = Array.isArray(auraSession?.identified_themes)
    ? auraSession.identified_themes
    : [];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border px-4 md:px-6 py-4 flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/coach')} className="rounded-full flex-shrink-0">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="font-semibold text-base truncate">{displayName}</h1>
          {profile?.email && (
            <p className="text-xs text-muted-foreground truncate">{profile.email}</p>
          )}
        </div>
        <Button
          size="sm"
          className="rounded-full bg-bm-orange-dark hover:bg-bm-orange-dark/90 text-white shadow-accent btn-lift gap-2 flex-shrink-0"
          onClick={() => navigate(`/coach/messages/${userId}`)}
        >
          <MessageSquare className="w-4 h-4" />
          <span className="hidden sm:inline">Message</span>
        </Button>
      </header>

      <main className="max-w-3xl mx-auto px-4 md:px-6 py-8">

        <div className="bg-card border border-border/70 rounded-2xl p-5 shadow-card mb-6 flex items-center gap-4">
          <div className="w-14 h-14 chamfer bg-secondary flex items-center justify-center text-xl font-bold text-foreground flex-shrink-0">
            {(String(displayName || '?'))[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-lg leading-tight truncate">{displayName}</p>
            {profile?.email && (
              <p className="text-sm text-muted-foreground truncate">{profile.email}</p>
            )}
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-2xl font-bold text-accent">{doneCount}<span className="text-sm text-muted-foreground font-normal">/{completionItems.length}</span></p>
            <p className="text-xs text-muted-foreground">steps done</p>
          </div>
        </div>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="w-full mb-6 bg-muted/50 rounded-xl p-1 h-auto">
            <TabsTrigger value="overview" className="flex-1 rounded-lg py-2">Overview</TabsTrigger>
            <TabsTrigger value="assessments" className="flex-1 rounded-lg py-2">Assessments</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-5 mt-0">
            {auraSession?.flow_data && <AuraBrief data={auraSession.flow_data} goal={auraSession.challenge_text} />}

            {report?.summary && (
              <div className="bg-card border border-border/70 rounded-2xl p-6 shadow-card">
                <h2 className="font-semibold mb-3 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-accent" />
                  {report.coach_focus ? 'Aura’s final findings' : 'Initial insights'}
                </h2>
                {report.headline && report.coach_focus && <p className="font-semibold mb-2">{report.headline}</p>}
                <p className="text-sm text-foreground leading-relaxed mb-4">{report.summary}</p>
                {report.coach_focus && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm mb-3">
                    {!!report.key_findings?.length && (
                      <div className="bg-secondary/40 rounded-xl p-3">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Key findings</p>
                        <ul className="list-disc pl-5 space-y-1">{report.key_findings.map((t) => <li key={t}>{t}</li>)}</ul>
                      </div>
                    )}
                    <div className="bg-secondary/40 rounded-xl p-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Work on together</p>
                      <ul className="list-disc pl-5 space-y-1">{report.coach_focus.map((t) => <li key={t}>{t}</li>)}</ul>
                    </div>
                  </div>
                )}
                {report.recommendation && <p className="text-sm text-muted-foreground mb-3">{report.recommendation}</p>}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  {report.working && <div className="bg-secondary/40 rounded-xl p-3"><p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Strengths</p>{report.working}</div>}
                  {report.key_insight && <div className="bg-secondary/40 rounded-xl p-3"><p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Barriers</p>{report.key_insight}</div>}
                  {report.correction && <div className="bg-secondary/40 rounded-xl p-3"><p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Client’s correction</p>{report.correction}</div>}
                  {report.drives && <div className="bg-secondary/40 rounded-xl p-3"><p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Drives</p>{report.drives}</div>}
                </div>
                {!!report.tailored?.length && (
                  <div className="mt-4 text-sm">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Answers to Aura’s tailored questions</p>
                    <dl className="space-y-3">
                      {report.tailored.map((t) => (
                        <div key={t.q}>
                          <dt className="font-medium">{t.q}</dt>
                          <dd className="text-muted-foreground whitespace-pre-line">{t.a}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            )}

            {auraSession && (
              <div className="bg-card border border-border/70 rounded-2xl p-6 shadow-card">
                <h2 className="font-semibold mb-4 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-accent" />
                  Aura Session
                </h2>

                {auraSession.challenge_text && (
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Goal</p>
                    <p className="text-sm text-foreground leading-relaxed bg-secondary/40 rounded-xl p-3">
                      {auraSession.challenge_text}
                    </p>
                  </div>
                )}

                {themes.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Identified Themes</p>
                    <div className="flex flex-wrap gap-2">
                      {themes.map((t, i) => (
                        <span key={i} className="text-xs bg-accent/10 text-accent px-2.5 py-1 rounded-full font-medium">
                          {typeof t === 'string' ? t : t?.area ?? ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {auraSession.aura_summary && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Aura Summary</p>
                    <p className="text-sm text-foreground leading-relaxed">{auraSession.aura_summary}</p>
                  </div>
                )}
              </div>
            )}

            <div className="bg-card border border-border/70 rounded-2xl p-6 shadow-card">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-accent" />
                Flow Progress
              </h2>
              <div className="mb-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                  <span>Completion</span>
                  <span>{doneCount}/{completionItems.length}</span>
                </div>
                <Progress value={(doneCount / completionItems.length) * 100} className="h-2" />
              </div>
              <div className="space-y-2.5">
                {completionItems.map((item) => (
                  <div key={item.label} className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                      item.done ? 'bg-bm-orange-dark text-white' : 'bg-muted text-muted-foreground'
                    }`}>
                      {item.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3 h-3" />}
                    </div>
                    <span className={`text-sm ${item.done ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="assessments" className="space-y-5 mt-0">
            {assessments.length === 0 ? (
              <div className="bg-card border border-border/70 rounded-2xl p-10 text-center shadow-card">
                <BarChart3 className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-muted-foreground">No completed assessments yet.</p>
              </div>
            ) : (
              assessments.map((a) => {
                const meta = ASSESSMENT_META[a.assessment_type];
                const label = meta?.label || a.assessment_type.replace(/_/g, ' ');
                const icon = meta?.icon || <BarChart3 className="w-4 h-4" />;
                const ResultComponent = meta?.component;
                return (
                  <div key={a.assessment_type} className="bg-card border border-border/70 rounded-2xl p-6 shadow-card">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 chamfer-sm bg-accent/10 text-accent flex items-center justify-center flex-shrink-0">
                        {icon}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-sm capitalize">{label}</h3>
                        {a.completed_at && (
                          <p className="text-xs text-muted-foreground">
                            Completed {new Date(a.completed_at).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <span className="text-xs bg-accent/10 text-accent px-2.5 py-1 rounded-full font-medium">
                        Complete
                      </span>
                    </div>
                    {ResultComponent && <ResultComponent results={a.results} />}
                  </div>
                );
              })
            )}
          </TabsContent>

        </Tabs>
      </main>
    </div>
  );
}
