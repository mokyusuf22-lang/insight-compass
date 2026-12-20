import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { COACHES, CoachProfile, PRIMARY_COACH, SAMPLE_COACHES } from '@/lib/coachProfile';

/** The coach_profiles columns the app reads. */
export interface CoachRow {
  user_id: string;
  slug: string | null;
  display_name: string | null;
  title: string | null;
  bio: string | null;
  avatar_url: string | null;
  specialties: unknown;
  goal_categories: string[] | null;
  formats: string[] | null;
  location: string | null;
  availability: string | null;
  is_primary: boolean | null;
  is_listed: boolean | null;
}

export const COACH_COLUMNS =
  'user_id, slug, display_name, title, bio, avatar_url, specialties, goal_categories, formats, location, availability, is_primary, is_listed';

export const GENERIC_BOUNDARIES = [
  'Coaching is not therapy, counselling or medical treatment, and doesn’t diagnose or treat any condition.',
  'Coaches don’t give regulated financial, legal or medical advice. Where you need it, they’ll suggest the right professional.',
];

export const skillsOf = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim()) : [];

/**
 * A database row as a CoachProfile. Anything the coach hasn't filled in falls back to the
 * primary coach's copy (for Brian) or to neutral defaults; credentials are never invented.
 */
export function coachFromRow(r: CoachRow): CoachProfile {
  const base: CoachProfile = r.is_primary ? PRIMARY_COACH : {
    ...PRIMARY_COACH,
    name: 'Your coach', title: 'Be:More Coach', bio: '', helpsWith: [], boundaries: GENERIC_BOUNDARIES,
    approach: '', availability: '', goalCategories: [],
  };
  const skills = skillsOf(r.specialties);
  return {
    ...base,
    id: r.slug || r.user_id,
    userId: r.user_id,
    slug: r.slug ?? undefined,
    live: !!r.is_listed,
    sample: false,
    name: r.display_name?.trim() || base.name,
    title: r.title?.trim() || base.title,
    bio: r.bio?.trim() || base.bio,
    photo: r.avatar_url || null,
    helpsWith: skills.length ? skills : base.helpsWith,
    goalCategories: r.goal_categories ?? base.goalCategories,
    formats: r.formats?.length ? r.formats : base.formats,
    location: r.location?.trim() || '',
    availability: r.availability?.trim() || base.availability,
  };
}

export async function fetchListedCoaches(): Promise<CoachProfile[] | null> {
  const { data, error } = await supabase
    .from('coach_profiles')
    .select(COACH_COLUMNS)
    .eq('is_listed', true)
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) { console.error('Error loading coaches:', error); return null; }
  return (data as unknown as CoachRow[]).map(coachFromRow);
}

export async function fetchCoachBySlug(slug: string): Promise<CoachProfile | null> {
  const { data, error } = await supabase
    .from('coach_profiles')
    .select(COACH_COLUMNS)
    .eq('slug', slug.toLowerCase())
    .eq('is_listed', true)
    .maybeSingle();
  if (error) console.error('Error loading coach:', error);
  return data ? coachFromRow(data as unknown as CoachRow) : null;
}

/**
 * The coach a client is assigned to, in one query: the name to show (their own, or the primary
 * coach's if they haven't set one), their bio as saved, and their full profile.
 */
export async function fetchAssignedCoach(coachId: string): Promise<{ displayName: string; bio: string | null; profile: CoachProfile | null }> {
  const { data, error } = await supabase.from('coach_profiles').select(COACH_COLUMNS).eq('user_id', coachId).maybeSingle();
  if (error) console.error('Error loading coach:', error);
  const row = data as unknown as CoachRow | null;
  return { displayName: row?.display_name?.trim() || PRIMARY_COACH.name, bio: row?.bio ?? null, profile: row ? coachFromRow(row) : null };
}

/** Listed coaches from the database, then the sample "Coming soon" profiles. */
export function useCoachDirectory(): CoachProfile[] {
  const [coaches, setCoaches] = useState<CoachProfile[]>(COACHES);
  useEffect(() => {
    let alive = true;
    fetchListedCoaches().then((list) => {
      if (alive && list && list.length) setCoaches([...list, ...SAMPLE_COACHES]);
    });
    return () => { alive = false; };
  }, []);
  return coaches;
}

/** The public page for a coach, e.g. https://www.bemorecoaching.com/brian */
export const coachPageUrl = (slug: string) => `https://www.bemorecoaching.com/${slug}`;
