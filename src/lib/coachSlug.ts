/** Words the app uses for its own pages, so a coach can't take them as a web address. */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  'auth', 'privacy', 'terms', 'cookies', 'aura', 'welcome', 'progress', 'path', 'results', 'account',
  'assessment', 'my-coach', 'become-a-coach', 'coach', 'coaches', 'admin', 'api', 'assets', 'login',
  'signup', 'about', 'contact', 'help', 'support', 'blog', 'pricing', 'legal', 'community', 'dashboard',
]);

export const SLUG_MAX = 40;

/** The rule the database enforces (coach_profiles_slug_format). */
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Turns any text into a web address: lower case, letters, numbers and single hyphens. */
export const toSlug = (v: string) =>
  v.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, SLUG_MAX).replace(/^-+|-+$/g, '');

/** Light clean-up while the coach types, so a hyphen can be typed. toSlug tidies it on save. */
export const slugWhileTyping = (v: string) =>
  v.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-').slice(0, SLUG_MAX);

/** Why a web address can't be used, or '' if it can. */
export function slugProblem(slug: string): string {
  if (!slug) return 'Choose a web address.';
  if (slug.length < 2) return 'Use at least 2 characters.';
  if (!SLUG_PATTERN.test(slug)) return 'Use lower-case letters, numbers and single hyphens.';
  if (RESERVED_SLUGS.has(slug)) return 'That address is used by the app. Please choose another.';
  return '';
}
