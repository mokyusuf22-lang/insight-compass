-- For now every client is coached by Brian Morris (the primary coach).
-- New clients already go to Brian (request_coach picks the primary coach first).
-- This moves existing clients who are linked to another coach. The automated tests'
-- client/coach pair (the test coach, whose profile bio starts 'Test coach account') is left alone.
-- Old links are ended, not deleted, so their message history is kept.
WITH brian AS (
  SELECT user_id FROM public.coach_profiles WHERE is_primary = true LIMIT 1
),
moving AS (
  UPDATE public.coach_assignments ca
  SET status = 'ended', updated_at = now()
  FROM public.coach_profiles cp, brian
  WHERE cp.user_id = ca.coach_id
    AND ca.status = 'active' AND NOT ca.is_demo
    AND ca.coach_id <> brian.user_id
    AND COALESCE(cp.bio, '') NOT LIKE 'Test coach account%'
  RETURNING ca.user_id
)
INSERT INTO public.coach_assignments (coach_id, user_id, status, is_demo)
SELECT brian.user_id, m.user_id, 'active', false FROM moving m, brian
WHERE m.user_id <> brian.user_id
ON CONFLICT (coach_id, user_id) DO UPDATE SET status = 'active', is_demo = false, updated_at = now();
