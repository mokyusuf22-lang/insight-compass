import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Camera, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { LoadingSpinner } from '@/components/assessment/LoadingSpinner';
import { CoachAvatar } from '@/components/coaching/CoachAvatar';
import { COACH_COLUMNS, CoachRow, coachPageUrl, skillsOf } from '@/lib/coachDirectory';

const CATEGORIES = [
  { k: 'personal', label: 'Health and personal goals' },
  { k: 'professional', label: 'Career and work' },
  { k: 'social', label: 'Relationships and social life' },
  { k: 'spiritual', label: 'Wellbeing, faith and purpose' },
];
const FORMATS = ['Video call', 'Phone', 'In person', 'Messages in the app'];
const MAX_SKILLS = 12;
const MAX_PHOTO_MB = 5;

// Keep in step with the coach_profiles_slug_format check in the database.
const RESERVED = new Set([
  'auth', 'privacy', 'terms', 'cookies', 'aura', 'welcome', 'progress', 'path', 'results', 'account',
  'assessment', 'my-coach', 'become-a-coach', 'coach', 'coaches', 'admin', 'api', 'assets', 'login',
  'signup', 'about', 'contact', 'help', 'support', 'blog', 'pricing', 'legal', 'community', 'dashboard',
]);
const toSlug = (v: string) => v.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
function slugProblem(slug: string): string {
  if (!slug) return 'Choose a web address.';
  if (slug.length < 2) return 'Use at least 2 characters.';
  if (RESERVED.has(slug)) return 'That address is used by the app. Please choose another.';
  return '';
}

/** Square-crops and shrinks a photo to 600×600 JPEG, so uploads are small and fast. */
async function preparePhoto(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  const size = Math.min(600, side);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not read photo'))), 'image/jpeg', 0.88));
}

interface Form {
  name: string; title: string; slug: string; bio: string; skills: string[];
  categories: string[]; formats: string[]; location: string; availability: string;
}

/** Coach portal: the coach edits what clients see in the coach list and on their public page. */
export default function CoachProfileEdit() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exists, setExists] = useState(false);
  const [listed, setListed] = useState(false);
  const [savedSlug, setSavedSlug] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [skillDraft, setSkillDraft] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState<Form>({
    name: '', title: '', slug: '', bio: '', skills: [], categories: [], formats: ['Video call', 'Messages in the app'],
    location: '', availability: '',
  });
  const set = (patch: Partial<Form>) => setF((p) => ({ ...p, ...patch }));

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data, error: e } = await supabase.from('coach_profiles').select(COACH_COLUMNS).eq('user_id', user.id).maybeSingle();
      if (e) console.error('Error loading profile:', e);
      const r = data as unknown as CoachRow | null;
      if (r) {
        setExists(true);
        setListed(!!r.is_listed);
        setSavedSlug(r.slug ?? '');
        setPhotoUrl(r.avatar_url);
        setF({
          name: r.display_name ?? '', title: r.title ?? '', slug: r.slug ?? '', bio: r.bio ?? '',
          skills: skillsOf(r.specialties), categories: r.goal_categories ?? [],
          formats: r.formats?.length ? r.formats : ['Video call', 'Messages in the app'],
          location: r.location ?? '', availability: r.availability ?? '',
        });
        setSlugTouched(!!r.slug);
      }
      setLoading(false);
    })();
  }, [user]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const addSkill = () => {
    const v = skillDraft.trim().slice(0, 80);
    if (!v) return;
    if (f.skills.some((s) => s.toLowerCase() === v.toLowerCase())) { setSkillDraft(''); return; }
    if (f.skills.length >= MAX_SKILLS) { toast.error(`You can add up to ${MAX_SKILLS} skills.`); return; }
    set({ skills: [...f.skills, v] });
    setSkillDraft('');
  };
  const onSkillKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSkill(); }
  };
  const toggle = (key: 'categories' | 'formats', v: string) =>
    set({ [key]: f[key].includes(v) ? f[key].filter((x) => x !== v) : [...f[key], v] } as Partial<Form>);

  const choosePhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast.error('Please choose a JPG, PNG or WebP photo.'); return; }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) { toast.error(`Please choose a photo under ${MAX_PHOTO_MB} MB.`); return; }
    try {
      const blob = await preparePhoto(file);
      setPhotoFile(blob);
      setPreview(URL.createObjectURL(blob));
    } catch {
      toast.error('We couldn’t read that photo. Please try another.');
    }
  };

  // Suggested from the name until the coach types their own.
  const slug = toSlug(slugTouched ? f.slug : f.slug || f.name);
  const slugError = slugTouched ? slugProblem(slug) : '';

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');
    if (!f.name.trim()) { setError('Please add the name clients will see.'); return; }
    const problem = slugProblem(slug);
    if (problem) { setSlugTouched(true); setError(problem); return; }
    setSaving(true);
    try {
      let avatar = photoUrl;
      if (photoFile) {
        const path = `${user.id}/photo-${Date.now()}.jpg`;
        const up = await supabase.storage.from('coach-photos').upload(path, photoFile, { contentType: 'image/jpeg', upsert: false });
        if (up.error) throw up.error;
        avatar = supabase.storage.from('coach-photos').getPublicUrl(path).data.publicUrl;
      }
      const row = {
        display_name: f.name.trim(), title: f.title.trim() || null, slug, bio: f.bio.trim() || null,
        specialties: f.skills, goal_categories: f.categories, formats: f.formats,
        location: f.location.trim() || null, availability: f.availability.trim() || null, avatar_url: avatar,
      };
      const res = exists
        ? await supabase.from('coach_profiles').update(row).eq('user_id', user.id)
        : await supabase.from('coach_profiles').insert({ ...row, user_id: user.id });
      if (res.error) {
        if (res.error.code === '23505') { setError('That web address is already taken. Please choose another.'); return; }
        if (res.error.code === '23514') { setError('That web address can’t be used. Please choose another.'); return; }
        throw res.error;
      }
      setExists(true);
      setSavedSlug(slug);
      set({ slug });
      setPhotoUrl(avatar);
      setPhotoFile(null);
      setPreview(null);
      toast.success('Your profile is saved.');
    } catch (err) {
      console.error('Error saving coach profile:', err);
      setError('We couldn’t save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center"><LoadingSpinner size="lg" /></div>;

  const shownPhoto = preview ?? photoUrl;
  const fieldHint = 'text-sm text-muted-foreground';

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur-sm md:px-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('/coach')} className="rounded-full" aria-label="Back to your clients">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="m-0 flex-1 text-lg font-semibold">Edit my profile</h1>
        {savedSlug && listed && (
          <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-full">
            <Link to={`/${savedSlug}`} target="_blank">View my page <ArrowUpRight className="h-4 w-4" aria-hidden /></Link>
          </Button>
        )}
      </header>

      <form onSubmit={save} className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-8 md:px-6" noValidate>
        <p className="m-0 text-muted-foreground">
          This is what clients see when they choose a coach, and on your public page.
          {!listed && ' Your page goes live once Be:More adds you to the coach list.'}
        </p>

        <section className="flex flex-col gap-3" aria-labelledby="pe-photo">
          <h2 id="pe-photo" className="m-0 text-base font-semibold">Profile picture</h2>
          <div className="flex items-center gap-5">
            <CoachAvatar coach={{ name: f.name || '?', title: f.title, photo: shownPhoto }} className="h-24 w-24 text-3xl" />
            <div className="flex flex-col gap-2">
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="pe-photo-input"
                onChange={(e) => { void choosePhoto(e.target.files?.[0]); e.target.value = ''; }} />
              <Button type="button" variant="outline" className="w-fit gap-2 rounded-full" onClick={() => fileRef.current?.click()}>
                <Camera className="h-4 w-4" aria-hidden /> {shownPhoto ? 'Change photo' : 'Add a photo'}
              </Button>
              <p className={`m-0 ${fieldHint}`}>A clear, friendly head-and-shoulders photo. JPG, PNG or WebP, up to {MAX_PHOTO_MB} MB. We crop it to a square.</p>
              {preview && <p className="m-0 text-sm font-semibold">New photo chosen: save to use it.</p>}
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-5" aria-labelledby="pe-about">
          <h2 id="pe-about" className="m-0 text-base font-semibold">About you</h2>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pe-name">Name clients will see</Label>
            <Input id="pe-name" value={f.name} maxLength={60} autoComplete="name"
              onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Brian" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pe-title">Title</Label>
            <Input id="pe-title" value={f.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Career & Confidence Coach" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pe-slug">Your web address</Label>
            <div className="flex items-center overflow-hidden rounded-md border border-input focus-within:ring-2 focus-within:ring-ring">
              <span className="whitespace-nowrap bg-muted px-3 py-2 text-sm text-muted-foreground">bemorecoaching.com/</span>
              <input id="pe-slug" value={slugTouched ? f.slug : slug} maxLength={40}
                onChange={(e) => {
                  setSlugTouched(true);
                  // Light clean-up while typing (so a hyphen can be typed); fully tidied on save.
                  set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-').slice(0, 40) });
                }}
                aria-invalid={!!slugError} aria-describedby="pe-slug-hint"
                className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm outline-none" />
            </div>
            <p id="pe-slug-hint" className={`m-0 ${slugError ? 'text-sm font-semibold text-destructive' : fieldHint}`}>
              {slugError || `Your page: ${coachPageUrl(slug || 'your-name')}`}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pe-bio">Short bio</Label>
            <Textarea id="pe-bio" value={f.bio} maxLength={800} rows={5} onChange={(e) => set({ bio: e.target.value })}
              placeholder="Two or three sentences: who you are and how you help people." aria-describedby="pe-bio-count" />
            <p id="pe-bio-count" className={`m-0 ${fieldHint}`}>{f.bio.length}/800</p>
          </div>
        </section>

        <section className="flex flex-col gap-3" aria-labelledby="pe-skills">
          <h2 id="pe-skills" className="m-0 text-base font-semibold">Skills and expertise</h2>
          <p className={`m-0 ${fieldHint}`}>What you’re good at helping with, e.g. “Interview confidence” or “Building a running habit”. Up to {MAX_SKILLS}.</p>
          {f.skills.length > 0 && (
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {f.skills.map((s) => (
                <li key={s} className="inline-flex items-center gap-1 rounded-full bg-accent/15 py-1 pl-3 pr-1 text-sm font-medium">
                  {s}
                  <button type="button" onClick={() => set({ skills: f.skills.filter((x) => x !== s) })}
                    className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-accent/25" aria-label={`Remove ${s}`}>
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <Label htmlFor="pe-skill" className="sr-only">Add a skill</Label>
            <Input id="pe-skill" value={skillDraft} maxLength={80} onChange={(e) => setSkillDraft(e.target.value)} onKeyDown={onSkillKey}
              placeholder="Type a skill and press Enter" disabled={f.skills.length >= MAX_SKILLS} />
            <Button type="button" variant="outline" onClick={addSkill} disabled={!skillDraft.trim() || f.skills.length >= MAX_SKILLS} className="gap-1.5">
              <Plus className="h-4 w-4" aria-hidden /> Add
            </Button>
          </div>
        </section>

        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
          <legend className="mb-1 text-base font-semibold">Goals you coach</legend>
          <p className={`m-0 ${fieldHint}`}>Clients are matched to you by the kind of goal they have. Leave all unticked to coach every kind.</p>
          {CATEGORIES.map((c) => (
            <label key={c.k} className="flex items-center gap-3 text-[15px]">
              <Checkbox checked={f.categories.includes(c.k)} onCheckedChange={() => toggle('categories', c.k)} /> {c.label}
            </label>
          ))}
        </fieldset>

        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
          <legend className="mb-1 text-base font-semibold">How you coach</legend>
          {FORMATS.map((v) => (
            <label key={v} className="flex items-center gap-3 text-[15px]">
              <Checkbox checked={f.formats.includes(v)} onCheckedChange={() => toggle('formats', v)} /> {v}
            </label>
          ))}
          <div className="mt-2 flex flex-col gap-1.5">
            <Label htmlFor="pe-location">Where you’re based <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Input id="pe-location" value={f.location} maxLength={80} onChange={(e) => set({ location: e.target.value })} placeholder="e.g. Leeds" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pe-availability">Availability <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Input id="pe-availability" value={f.availability} maxLength={160} onChange={(e) => set({ availability: e.target.value })}
              placeholder="e.g. Replies within one working day, Monday to Friday." />
          </div>
        </fieldset>

        {error && <p role="alert" className="m-0 rounded-md bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">{error}</p>}

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
          <Button type="submit" disabled={saving} className="h-11 rounded-full px-8">{saving ? 'Saving…' : 'Save my profile'}</Button>
          <Button type="button" variant="ghost" onClick={() => navigate('/coach')}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
