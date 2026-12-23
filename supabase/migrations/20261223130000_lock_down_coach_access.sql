-- Security fixes from the 23 Dec 2026 review. Safe to run more than once.
--
-- 1. upsert_coach_profile had no permission check and could be called by anyone, even
--    signed out: they could rewrite any coach's name and bio. Now admins only.
-- 2. assign_demo_to_all_coaches had no permission check: anyone could attach any user to
--    every coach, which would let coaches read that user's data. Now admins only.
-- 3. coach_loads (coach ids and client counts) was callable by anyone. Now admins only
--    (admin_coaching_overview still uses it internally).
-- 4. Every coach profile, including unlisted test/demo coaches and internal fields, was
--    readable by anyone. Now: listed coaches are public; otherwise only the coach,
--    their own clients and admins can see a profile.
-- 5. Users could edit their own payment fields (has_paid, subscription_*). Now only
--    admins and the server can change them.

-- ── 1. upsert_coach_profile ─────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.upsert_coach_profile(p_bio text, p_display_name text, target_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;
  INSERT INTO public.coach_profiles (user_id, bio, display_name)
  VALUES (target_user_id, p_bio, p_display_name)
  ON CONFLICT (user_id) DO UPDATE
    SET bio = EXCLUDED.bio, display_name = EXCLUDED.display_name, updated_at = now();
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.upsert_coach_profile(text, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.upsert_coach_profile(text, text, uuid) TO authenticated;

-- ── 2. assign_demo_to_all_coaches ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.assign_demo_to_all_coaches(p_demo_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer := 0;
  v_coach_id uuid;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;
  FOR v_coach_id IN SELECT user_id FROM public.user_roles WHERE role = 'coach' LOOP
    INSERT INTO public.coach_assignments (user_id, coach_id, is_demo, status)
    VALUES (p_demo_user_id, v_coach_id, true, 'active')
    ON CONFLICT DO NOTHING;
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.assign_demo_to_all_coaches(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_demo_to_all_coaches(uuid) TO authenticated;

-- ── 3. coach_loads ──────────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION public.coach_loads() FROM PUBLIC, anon, authenticated;

-- Admin-only functions already check is_admin inside; signed-out visitors don't need them at all.
REVOKE EXECUTE ON FUNCTION public.admin_assign_coach(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.admin_coaching_overview() FROM anon;
REVOKE EXECUTE ON FUNCTION public.admin_end_assignment(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.admin_set_max_clients(uuid, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.grant_coach_role(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.request_coach(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.dismiss_feedback_prompt() FROM anon;

-- ── 4. Who can read coach profiles ──────────────────────────────────────────
DROP POLICY IF EXISTS "Everyone can view coach profiles" ON public.coach_profiles;
DROP POLICY IF EXISTS "Anyone can view coach profiles" ON public.coach_profiles;
DROP POLICY IF EXISTS "Public can view listed coaches" ON public.coach_profiles;
DROP POLICY IF EXISTS "Coach, clients and admins view profile" ON public.coach_profiles;

CREATE POLICY "Public can view listed coaches" ON public.coach_profiles
  FOR SELECT TO anon, authenticated USING (is_listed = true);

CREATE POLICY "Coach, clients and admins view profile" ON public.coach_profiles
  FOR SELECT TO authenticated USING (
    user_id = auth.uid()
    OR public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.coach_assignments ca
      WHERE ca.coach_id = coach_profiles.user_id AND ca.user_id = auth.uid()
    )
  );

-- ── 5. Payment fields ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.protect_profile_payment_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- auth.uid() is NULL for the server (service role) and SQL editor, which may change anything.
  IF auth.uid() IS NULL OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.has_paid := false;
    NEW.subscription_tier := NULL;
    NEW.subscription_end_date := NULL;
    NEW.last_payment_date := NULL;
  ELSE
    NEW.has_paid := OLD.has_paid;
    NEW.subscription_tier := OLD.subscription_tier;
    NEW.subscription_end_date := OLD.subscription_end_date;
    NEW.last_payment_date := OLD.last_payment_date;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_payment_fields ON public.profiles;
CREATE TRIGGER protect_profile_payment_fields
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_payment_fields();
