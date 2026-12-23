-- Limits on guest accounts, so someone can't keep creating guests to get past the per-account
-- AI limits. Safe to run more than once.
--
-- 1. At most guest_signup_limit_per_hour() new guest accounts per hour across the whole site
--    (on top of Supabase's own per-IP limit on anonymous sign-ins). Full sign-ups aren't affected.
-- 2. Guests get half the daily AI allowance of a signed-up user, and all guests together share
--    a daily cap of guest_ai_daily_cap() AI calls. Signed-up users keep their own limits.
--    To change a number, edit the function below and run it again.

CREATE OR REPLACE FUNCTION public.guest_signup_limit_per_hour() RETURNS int LANGUAGE sql IMMUTABLE AS $$ SELECT 100 $$;
CREATE OR REPLACE FUNCTION public.guest_ai_daily_cap() RETURNS int LANGUAGE sql IMMUTABLE AS $$ SELECT 1000 $$;

-- ── 1. Guest sign-up cap ────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.limit_guest_signups()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_recent int;
BEGIN
  IF COALESCE(NEW.is_anonymous, false) THEN
    SELECT count(*) INTO v_recent FROM auth.users
     WHERE is_anonymous AND created_at > now() - interval '1 hour';
    IF v_recent >= public.guest_signup_limit_per_hour() THEN
      RAISE EXCEPTION 'guest_signup_limit: too many guest accounts created in the last hour';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS limit_guest_signups ON auth.users;
CREATE TRIGGER limit_guest_signups
  BEFORE INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.limit_guest_signups();

-- ── 2. AI limits, lower for guests ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.consume_ai_quota(p_kind text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_guest boolean;
  v_daily int;
  v_burst int := 10;  -- per 10 minutes, any kind
  v_count int;
BEGIN
  IF v_uid IS NULL THEN RETURN false; END IF;
  v_daily := CASE p_kind
    WHEN 'themes' THEN 30
    WHEN 'plan'   THEN 15
    WHEN 'qa'     THEN 60
    ELSE NULL
  END;
  IF v_daily IS NULL THEN RAISE EXCEPTION 'Unknown AI usage kind'; END IF;

  SELECT COALESCE(u.is_anonymous, false) INTO v_guest FROM auth.users u WHERE u.id = v_uid;
  IF v_guest THEN
    v_daily := GREATEST(1, v_daily / 2);
    -- All guests together.
    SELECT count(*) INTO v_count FROM public.ai_usage a JOIN auth.users u ON u.id = a.user_id
     WHERE u.is_anonymous AND a.created_at > now() - interval '1 day';
    IF v_count >= public.guest_ai_daily_cap() THEN RETURN false; END IF;
  END IF;

  SELECT count(*) INTO v_count FROM public.ai_usage
   WHERE user_id = v_uid AND created_at > now() - interval '10 minutes';
  IF v_count >= v_burst THEN RETURN false; END IF;

  SELECT count(*) INTO v_count FROM public.ai_usage
   WHERE user_id = v_uid AND kind = p_kind AND created_at > now() - interval '1 day';
  IF v_count >= v_daily THEN RETURN false; END IF;

  INSERT INTO public.ai_usage (user_id, kind) VALUES (v_uid, p_kind);
  -- Keep the table small.
  DELETE FROM public.ai_usage WHERE user_id = v_uid AND created_at < now() - interval '2 days';
  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.consume_ai_quota(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_ai_quota(text) TO authenticated;
