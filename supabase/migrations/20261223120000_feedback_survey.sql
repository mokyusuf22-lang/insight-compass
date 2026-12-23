-- Product Experience & Coaching Impact Survey. Safe to run more than once.
--
-- 1. feedback_responses: the answers, with NO user id, so responses stay anonymous.
--    Only admins can read them.
-- 2. feedback_status: per user, whether they've answered, dismissed the prompt or been
--    emailed about it. Kept apart from the answers so the two can't be joined.
-- 3. submit_feedback(): the only way to write a response. Works signed in or not
--    (people may open the survey from the email on another device).
-- 4. feedback_email_candidates(): who should get the one survey email. Server only.
-- 5. "feedback" can't be taken as a coach page address.

-- ── 1. Responses ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.feedback_responses (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  -- Where the person came from: 'app' (in-app prompt) or 'email'.
  source     text NOT NULL DEFAULT 'app' CHECK (source IN ('app', 'email')),
  -- Question 9, 0-10, kept as a column so it's easy to report on.
  nps        smallint CHECK (nps BETWEEN 0 AND 10),
  answers    jsonb NOT NULL CHECK (jsonb_typeof(answers) = 'object')
);

ALTER TABLE public.feedback_responses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read feedback" ON public.feedback_responses;
CREATE POLICY "Admins read feedback" ON public.feedback_responses
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- ── 2. Per-user status ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.feedback_status (
  user_id       uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  completed_at  timestamptz,
  dismissed_at  timestamptz,
  email_sent_at timestamptz
);

ALTER TABLE public.feedback_status ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own feedback status" ON public.feedback_status;
CREATE POLICY "Users read own feedback status" ON public.feedback_status
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- ── 3. Submit / dismiss ─────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.submit_feedback(p_answers jsonb, p_source text DEFAULT 'app')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_nps smallint;
BEGIN
  IF p_answers IS NULL OR jsonb_typeof(p_answers) <> 'object' THEN
    RAISE EXCEPTION 'answers must be an object';
  END IF;
  IF length(p_answers::text) > 20000 THEN
    RAISE EXCEPTION 'answers too long';
  END IF;
  -- One response per signed-in user.
  IF auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.feedback_status WHERE user_id = auth.uid() AND completed_at IS NOT NULL
  ) THEN
    RETURN;
  END IF;

  BEGIN
    v_nps := NULLIF(p_answers->>'q9', '')::smallint;
  EXCEPTION WHEN others THEN
    v_nps := NULL;
  END;
  IF v_nps IS NOT NULL AND (v_nps < 0 OR v_nps > 10) THEN v_nps := NULL; END IF;

  INSERT INTO public.feedback_responses (source, nps, answers)
  VALUES (CASE WHEN p_source = 'email' THEN 'email' ELSE 'app' END, v_nps, p_answers);

  IF auth.uid() IS NOT NULL THEN
    INSERT INTO public.feedback_status (user_id, completed_at)
    VALUES (auth.uid(), now())
    ON CONFLICT (user_id) DO UPDATE SET completed_at = now();
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_feedback(jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_feedback(jsonb, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.dismiss_feedback_prompt()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.feedback_status (user_id, dismissed_at)
  SELECT auth.uid(), now() WHERE auth.uid() IS NOT NULL
  ON CONFLICT (user_id) DO UPDATE SET dismissed_at = now();
$$;

REVOKE ALL ON FUNCTION public.dismiss_feedback_prompt() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.dismiss_feedback_prompt() TO authenticated;

-- ── 4. Who gets the survey email ────────────────────────────────────────────
-- Finished Aura at least p_delay ago, signed up with an email (not a guest), hasn't
-- answered, and hasn't been emailed before. Each person gets the email at most once.
CREATE OR REPLACE FUNCTION public.feedback_email_candidates(p_delay interval DEFAULT interval '24 hours', p_limit int DEFAULT 50)
RETURNS TABLE (user_id uuid, email text, name text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.id, u.email::text, NULLIF(u.raw_user_meta_data->>'display_name', '')
  FROM auth.users u
  JOIN LATERAL (
    SELECT s.current_step, s.updated_at FROM public.aura_sessions s
    WHERE s.user_id = u.id ORDER BY s.created_at DESC LIMIT 1
  ) a ON true
  LEFT JOIN public.feedback_status f ON f.user_id = u.id
  WHERE COALESCE(u.is_anonymous, false) = false
    AND u.email IS NOT NULL AND u.email <> ''
    AND a.current_step >= 8
    AND a.updated_at <= now() - p_delay
    AND f.completed_at IS NULL
    AND f.email_sent_at IS NULL
  ORDER BY a.updated_at
  LIMIT p_limit;
$$;

REVOKE ALL ON FUNCTION public.feedback_email_candidates(interval, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.feedback_email_candidates(interval, int) TO service_role;

-- ── 5. Reserve /feedback ────────────────────────────────────────────────────
ALTER TABLE public.coach_profiles DROP CONSTRAINT IF EXISTS coach_profiles_slug_format;
ALTER TABLE public.coach_profiles ADD CONSTRAINT coach_profiles_slug_format CHECK (
  slug IS NULL OR (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    AND length(slug) BETWEEN 2 AND 40
    AND slug NOT IN (
      'auth', 'privacy', 'terms', 'cookies', 'aura', 'welcome', 'progress', 'path', 'results', 'account',
      'assessment', 'my-coach', 'become-a-coach', 'coach', 'coaches', 'admin', 'api', 'assets', 'login',
      'signup', 'about', 'contact', 'help', 'support', 'blog', 'pricing', 'legal', 'community', 'dashboard',
      'feedback'
    )
  )
);
