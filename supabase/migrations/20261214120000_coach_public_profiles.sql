-- Coach profiles that coaches edit themselves, with a public page at bemorecoaching.com/<slug>.
-- Safe to run more than once.
--
-- 1. New profile fields: slug (web address), title, goal categories, formats, location, is_listed.
-- 2. Close a gap: the old "Coaches manage own profile" policy let ANY signed-in user create a
--    coach profile for themselves. Only users with the coach role may now write one.
-- 3. is_listed (shown to clients and on the public page) can only be changed by an admin.
-- 4. coach-photos storage bucket: public to read; each coach can only write their own folder.
-- 5. The primary coach (Brian) gets slug "brian" and is listed.

-- ── 1. Fields ───────────────────────────────────────────────────────────────
ALTER TABLE public.coach_profiles ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.coach_profiles ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.coach_profiles ADD COLUMN IF NOT EXISTS goal_categories text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.coach_profiles ADD COLUMN IF NOT EXISTS formats text[] NOT NULL DEFAULT '{"Video call","Messages in the app"}';
ALTER TABLE public.coach_profiles ADD COLUMN IF NOT EXISTS location text;
ALTER TABLE public.coach_profiles ADD COLUMN IF NOT EXISTS is_listed boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS coach_profiles_slug_key ON public.coach_profiles (slug);

-- Lower-case letters, numbers and single hyphens, 2-40 characters, and not one of the app's own pages.
ALTER TABLE public.coach_profiles DROP CONSTRAINT IF EXISTS coach_profiles_slug_format;
ALTER TABLE public.coach_profiles ADD CONSTRAINT coach_profiles_slug_format CHECK (
  slug IS NULL OR (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    AND length(slug) BETWEEN 2 AND 40
    AND slug NOT IN (
      'auth', 'privacy', 'terms', 'cookies', 'aura', 'welcome', 'progress', 'path', 'results', 'account',
      'assessment', 'my-coach', 'become-a-coach', 'coach', 'coaches', 'admin', 'api', 'assets', 'login',
      'signup', 'about', 'contact', 'help', 'support', 'blog', 'pricing', 'legal', 'community', 'dashboard'
    )
  )
);

ALTER TABLE public.coach_profiles DROP CONSTRAINT IF EXISTS coach_profiles_goal_categories_check;
ALTER TABLE public.coach_profiles ADD CONSTRAINT coach_profiles_goal_categories_check
  CHECK (goal_categories <@ ARRAY['personal', 'professional', 'social', 'spiritual']);

-- ── 2. Only coaches may write a coach profile ──────────────────────────────
DROP POLICY IF EXISTS "Coaches manage own profile" ON public.coach_profiles;
-- "Coaches can insert own profile" / "Coaches can update own profile" (coach role required) stay.
-- "Everyone can view coach profiles" stays: the public profile page is readable without signing in.

-- ── 3. Admin-only fields ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.protect_coach_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- auth.uid() is NULL in the SQL editor / service role, which may change anything.
  IF auth.uid() IS NULL OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.is_primary := false;
    NEW.max_clients := 15;
    NEW.is_listed := false;
  ELSE
    NEW.is_primary := OLD.is_primary;
    NEW.max_clients := OLD.max_clients;
    NEW.is_listed := OLD.is_listed;
  END IF;
  RETURN NEW;
END;
$$;

-- ── 4. Photos ──────────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('coach-photos', 'coach-photos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE
  SET public = true, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Coaches upload own photo" ON storage.objects;
CREATE POLICY "Coaches upload own photo" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'coach-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.has_role(_user_id => auth.uid(), _role => 'coach')
  );

DROP POLICY IF EXISTS "Coaches update own photo" ON storage.objects;
CREATE POLICY "Coaches update own photo" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'coach-photos' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'coach-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Coaches delete own photo" ON storage.objects;
CREATE POLICY "Coaches delete own photo" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'coach-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ── 5. Brian ───────────────────────────────────────────────────────────────
UPDATE public.coach_profiles
   SET slug = 'brian',
       display_name = 'Brian',
       title = COALESCE(NULLIF(title, ''), 'Be:More Head Coach'),
       bio = CASE WHEN COALESCE(bio, '') = '' THEN
         'Brian helps people turn “one day” goals into plans they actually finish, from career changes and fitness milestones to money goals, new skills and big life moves. Brian believes small, steady weekly steps beat big bursts of motivation.'
         ELSE bio END,
       specialties = CASE WHEN specialties IS NULL OR specialties = '[]'::jsonb THEN
         '["Turning a vague goal into a clear finish line", "Building a weekly plan that fits around real life", "Getting unstuck when motivation or confidence dips", "Deciding what to do next as things change"]'::jsonb
         ELSE specialties END,
       is_listed = true
 WHERE is_primary AND slug IS NULL;
