-- Brian Morris's real profile (from his Association for Coaching listing, updated 06/07/2026),
-- replacing the demo text on the primary coach account. Contact details are deliberately left out.
-- Qualifications, experience and memberships live in src/lib/coachProfile.ts (PRIMARY_COACH).
-- Brian can change any of this himself at /coach/profile.
UPDATE public.coach_profiles SET
  display_name = 'Brian Morris',
  title = 'Professional Coach & Mentor',
  bio = 'Brian is an award-winning professional coach and mentor, named MBCC 2025 Role Model of the Year. He holds an ILM Level 5 coaching qualification (ICF aligned) and has over 120 hours of coaching experience. He led Deloitte UK’s largest D&I reverse mentoring programme and spent 15 years as a PTR/LTA professional tennis coach. His coachees have gone on to launch award-winning businesses and make successful career changes. Brian combines intelligent, personalised coaching with AI-powered insights to help people turn ambition into real, measurable progress. Outside coaching, he’s a former professional musician who plays bass in London bands and still coaches and plays tennis.',
  specialties = '["Career coaching and career changes", "Leadership and performance coaching", "Business coaching, including starting a business", "Personal coaching", "Diversity, equity and inclusion (DE&I) coaching", "Health and fitness coaching", "Relationship coaching", "AI-supported and mBIT coaching"]'::jsonb,
  goal_categories = ARRAY['personal', 'professional', 'social'],
  formats = ARRAY['Video call', 'In person in London and the Home Counties', 'Messages in the app'],
  location = 'London',
  updated_at = now()
WHERE is_primary = true AND slug = 'brian';
