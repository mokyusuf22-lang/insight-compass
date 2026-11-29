-- Stage 5: Progress Assessment.
-- A user re-answers part of "About you" partway through their pathway. We keep the
-- starting point and the new answers side by side so the report can show what changed.
-- The skill path pages (/path, phase and task pages, coach path builder) were removed in the
-- same release; personal_paths stays as the read-only pathway, and total_progress is now
-- set from the latest progress assessment.

CREATE TABLE IF NOT EXISTS public.progress_assessments (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  path_id     uuid REFERENCES public.personal_paths(id) ON DELETE SET NULL,
  -- Snapshot of the Stage 2 answers this assessment is compared against.
  baseline    jsonb NOT NULL DEFAULT '{}',
  -- The new answers (level, confidence, life balance, barriers, reflections).
  answers     jsonb NOT NULL DEFAULT '{}',
  -- What the report showed: changes, remaining gaps, recommended next step.
  report      jsonb NOT NULL DEFAULT '{}',
  progress    integer NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS progress_assessments_user_idx ON public.progress_assessments (user_id, created_at DESC);

ALTER TABLE public.progress_assessments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own progress assessments" ON public.progress_assessments;
CREATE POLICY "Users manage own progress assessments" ON public.progress_assessments
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Coaches view assigned clients" ON public.progress_assessments;
CREATE POLICY "Coaches view assigned clients" ON public.progress_assessments
  FOR SELECT USING (public.is_coach_of(user_id));
