import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowRight, Check, LifeBuoy, Lock, UserRound } from 'lucide-react';
import { ScrollReveal } from '@/components/ScrollReveal';
import { openCookieSettings } from '@/lib/consent';
import { PROPOSITION, STAGES } from '@/lib/journey';
import { DISCOVERY_CALL, PRIMARY_COACH } from '@/lib/coachProfile';
import { LEGAL } from '@/lib/legal';
import heroImage from '@/assets/hero-professional.jpg';
import builderImage from '@/assets/professional-builder.jpg';
import teacherImage from '@/assets/professional-teacher.jpg';
import workspaceImage from '@/assets/professional-workspace.jpg';

const GOAL_AREAS = [
  ['Career and study', 'Get promoted, change careers, pass an exam or a qualification'],
  ['Skills and learning', 'Speak with confidence, learn a language, an instrument or to drive'],
  ['Health and fitness', 'Run your first 5k, build a routine, sleep better'],
  ['Money and home', 'Save for a deposit, clear a debt, plan a move'],
  ['Adventure', 'Climb a mountain, train for an event, plan a big trip'],
  ['Life and wellbeing', 'Build confidence, find balance, make new friends'],
];

const PERSONALISED_BY = [
  'Your goal and how you’ll know you’ve reached it',
  'Where you’re starting from and how confident you feel',
  'The time you have each week, and your work, study or caring commitments',
  'What usually gets in the way',
  'Where you live, so practical steps point to the right official bodies',
  'How you like to work and what drives you',
  'Anything you’d like the plan to take into account, if you choose to tell us',
];

export default function Index() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const start = () => navigate('/aura');

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed left-0 right-0 top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="container flex max-w-6xl items-center justify-between py-4">
          <div className="flex items-center gap-2">
            <div className="chamfer-sm flex h-7 w-7 items-center justify-center bg-accent">
              <span className="font-sans text-xs font-bold text-white">b</span>
            </div>
            <span className="font-sans text-base font-semibold tracking-wide">Be:More</span>
          </div>
          <nav className="flex items-center gap-2" aria-label="Main">
            <a href="#how-it-works" className="hidden px-3 text-sm text-muted-foreground hover:text-foreground sm:inline">How it works</a>
            <Link to={user ? '/welcome' : '/auth'}>
              <Button variant="ghost" size="sm">{user ? 'Dashboard' : 'Sign in'}</Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero: who we help, what you get, how to begin */}
      <section className="pt-16">
        <div className="grid min-h-[70vh] lg:grid-cols-2">
          <div className="relative order-1 overflow-hidden lg:order-2">
            <img
              src={heroImage}
              alt="A woman working through her plan on a laptop at home"
              className="h-full w-full object-cover"
              fetchPriority="high"
            />
          </div>
          <div className="section-dots order-2 flex items-center bg-secondary px-6 py-16 md:px-12 lg:order-1 lg:px-16 lg:py-24">
            <ScrollReveal animation="fade-up" className="max-w-lg space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-3 py-1.5">
                <span className="h-2 w-2 rounded-full bg-accent" />
                <span className="text-xs font-medium uppercase tracking-wide text-accent">Personal development with AI and coaching</span>
              </div>
              <h1 className="font-serif text-3xl leading-tight md:text-4xl lg:text-5xl">
                Turn the goal you care about into a plan that fits your life.
              </h1>
              <p className="text-base leading-relaxed text-muted-foreground md:text-lg">{PROPOSITION.who}</p>
              <ul className="space-y-2 text-sm">
                {[
                  'A personalised pathway in about 15–20 minutes',
                  'Weekly activities that fit the time you have',
                  'A progress check partway through',
                  'An optional free discovery call with a professional coach',
                ].map((t) => (
                  <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />{t}</li>
                ))}
              </ul>
              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                <Button className="btn-lift gap-2 rounded-full bg-accent text-white shadow-accent hover:bg-accent/90" onClick={start}>
                  Start free <ArrowRight className="h-4 w-4" />
                </Button>
                <a href="#how-it-works" className="text-sm font-medium underline underline-offset-4">See what happens first</a>
              </div>
              <p className="text-xs text-muted-foreground">Free to start. No card needed. You can stop at any time.</p>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Who we help */}
      <section className="bg-background px-6 py-20 md:py-24" aria-labelledby="who">
        <div className="container max-w-5xl">
          <ScrollReveal animation="fade-up" className="mb-10 max-w-2xl">
            <h2 id="who" className="mb-3 font-serif text-3xl md:text-4xl">Who Be:More helps</h2>
            <p className="text-lg text-muted-foreground">
              Adults with one goal they want to reach in the next few weeks or months. If you can describe it, Aura can
              plan it. Choose from over 1,200 goals or use your own words.
            </p>
          </ScrollReveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GOAL_AREAS.map(([title, ex], i) => (
              <ScrollReveal key={title} animation="fade-up" delay={i * 60}>
                <div className="chamfer h-full border border-border bg-card p-5">
                  <h3 className="mb-1 font-semibold">{title}</h3>
                  <p className="text-sm text-muted-foreground">{ex}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Be:More is a coaching and planning service. It isn’t designed for crisis support, or for medical,
            psychological, legal or financial treatment or advice.
          </p>
        </div>
      </section>

      {/* People */}
      <section className="px-6 pb-4" aria-label="People using Be:More">
        <div className="container grid max-w-5xl gap-4 sm:grid-cols-3">
          <img src={builderImage} alt="A site manager on a building site at sunset" className="chamfer aspect-square w-full object-cover" loading="lazy" />
          <img src={teacherImage} alt="A teacher in his classroom with students behind him" className="chamfer aspect-square w-full object-cover" loading="lazy" />
          <img src={workspaceImage} alt="A designer working at his desk" className="chamfer aspect-square w-full object-cover" loading="lazy" />
        </div>
      </section>

      {/* How it works: six stages */}
      <section id="how-it-works" className="scroll-mt-20 bg-background px-6 py-20 md:py-28" aria-labelledby="how">
        <div className="container max-w-5xl">
          <ScrollReveal animation="fade-up" className="mb-10 max-w-2xl">
            <h2 id="how" className="mb-3 font-serif text-3xl md:text-4xl">What happens, step by step</h2>
            <p className="text-lg text-muted-foreground">
              Six stages. The first four take about 15–20 minutes in one sitting. The last two happen once you’re under way.
            </p>
          </ScrollReveal>
          <div role="list" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {STAGES.map((st, i) => (
              <ScrollReveal key={st.n} animation="fade-up" delay={i * 60}>
                <div role="listitem" className="chamfer flex h-full flex-col gap-3 border border-border bg-card p-6">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-serif text-3xl text-accent/60">{st.n}</span>
                    <span className="text-xs font-medium text-muted-foreground">{st.duration}</span>
                  </div>
                  <h3 className="font-sans text-lg font-semibold">{st.title}</h3>
                  <dl className="space-y-2 text-sm">
                    <div><dt className="font-medium">You</dt><dd className="text-muted-foreground">{st.commitment}</dd></div>
                    <div><dt className="font-medium">You receive</dt><dd className="text-muted-foreground">{st.receive}</dd></div>
                    <div><dt className="font-medium">Format</dt><dd className="text-muted-foreground">{st.format}</dd></div>
                  </dl>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Personalisation, outputs and commitment */}
      <section className="section-dots border-t border-border bg-secondary px-6 py-16 md:py-24">
        <div className="container grid max-w-5xl gap-10 lg:grid-cols-2">
          <ScrollReveal animation="fade-up">
            <h2 className="mb-4 font-serif text-2xl md:text-3xl">How your pathway is personalised</h2>
            <p className="mb-4 text-muted-foreground">{PROPOSITION.how} It takes into account:</p>
            <ul className="space-y-2 text-sm">
              {PERSONALISED_BY.map((t) => (
                <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />{t}</li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">
              Before your pathway is built, Aura shows you a summary of what it understood so you can confirm or correct it.
            </p>
          </ScrollReveal>
          <ScrollReveal animation="fade-up" delay={100} className="space-y-6">
            <div>
              <h2 className="mb-2 font-serif text-2xl md:text-3xl">What you receive</h2>
              <p className="text-muted-foreground">{PROPOSITION.receive}</p>
            </div>
            <div>
              <h2 className="mb-2 font-serif text-2xl md:text-3xl">What it asks of you</h2>
              <p className="text-muted-foreground">{PROPOSITION.commitment}</p>
            </div>
            <Button className="btn-lift gap-2 rounded-full bg-accent text-white shadow-accent hover:bg-accent/90" onClick={start}>
              Get my pathway <ArrowRight className="h-4 w-4" />
            </Button>
          </ScrollReveal>
        </div>
      </section>

      {/* When coaching may help */}
      <section className="bg-background px-6 py-20 md:py-24" aria-labelledby="coaching">
        <div className="container grid max-w-5xl items-center gap-10 lg:grid-cols-2">
          <ScrollReveal animation="fade-up">
            <h2 id="coaching" className="mb-4 font-serif text-3xl md:text-4xl">When a coach may help</h2>
            <p className="mb-4 text-muted-foreground">
              Many people do well on their own with their pathway. A coach can help when progress stalls, confidence dips,
              or you want someone to think things through with and keep you accountable.
            </p>
            <p className="text-muted-foreground">
              You can book a free {DISCOVERY_CALL.minutes}-minute discovery call with {PRIMARY_COACH.name} at any point.
              You’ll see the coach’s background and how coaching works before you book, and any costs are explained before
              anything is agreed. There’s no obligation to continue.
            </p>
          </ScrollReveal>
          <ScrollReveal animation="fade-up" delay={100}>
            <div className="chamfer space-y-3 border border-border bg-card p-6">
              <div className="flex items-center gap-3">
                <UserRound className="h-5 w-5 text-accent" aria-hidden />
                <span className="font-semibold">{PRIMARY_COACH.name}, {PRIMARY_COACH.title}</span>
              </div>
              <p className="text-sm text-muted-foreground">{PRIMARY_COACH.bio}</p>
              <ul className="space-y-1.5 text-sm">
                {PRIMARY_COACH.helpsWith.map((h) => (
                  <li key={h} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />{h}</li>
                ))}
              </ul>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Trust and safety */}
      <section className="bg-foreground px-6 py-16 text-background md:py-20" aria-labelledby="trust">
        <div className="container max-w-5xl">
          <h2 id="trust" className="mb-8 font-serif text-3xl">Your data and your safety</h2>
          <div className="grid gap-8 md:grid-cols-2">
            <div className="flex gap-3">
              <Lock className="mt-1 h-5 w-5 shrink-0 text-accent" aria-hidden />
              <p className="text-sm leading-relaxed text-background/80">
                We never sell your data. Your answers are used to build your pathway and, if you choose coaching, are shared
                with your coach. Personal questions are optional, and your gender and ethnic group are never used to write
                your plan. You can download or delete your data at any time.{' '}
                <Link to="/privacy" className="underline">Read our privacy policy</Link>.
              </p>
            </div>
            <div className="flex gap-3">
              <LifeBuoy className="mt-1 h-5 w-5 shrink-0 text-accent" aria-hidden />
              <p className="text-sm leading-relaxed text-background/80">
                Coaching does not replace medical treatment, therapy or emergency support. If you’re in crisis, contact your
                local emergency services. In the UK, call 999, 111 for urgent medical help, or Samaritans free on 116 123.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-background px-6 py-20 text-center md:py-28">
        <div className="container max-w-3xl">
          <ScrollReveal animation="fade-up">
            <h2 className="mb-4 font-serif text-3xl md:text-4xl lg:text-5xl">Ready to begin?</h2>
            <p className="mb-8 text-lg text-muted-foreground">Choose your goal. Aura will take it from there.</p>
            <Button className="btn-lift gap-2 rounded-full bg-accent text-white shadow-accent hover:bg-accent/90" size="lg" onClick={start}>
              Start free <ArrowRight className="h-4 w-4" />
            </Button>
          </ScrollReveal>
        </div>
      </section>

      <footer className="border-t border-border bg-foreground px-6 py-16 text-background">
        <div className="container max-w-5xl">
          <div className="mb-12 grid gap-12 md:grid-cols-3">
            <div>
              <div className="mb-4 flex items-center gap-2">
                <div className="chamfer-sm flex h-7 w-7 items-center justify-center bg-accent">
                  <span className="font-sans text-xs font-bold text-white">b</span>
                </div>
                <span className="font-sans text-base font-semibold tracking-wide">Be:More</span>
              </div>
              <p className="text-sm leading-relaxed text-background/60">
                Personal development pathways with AI planning and professional coaching.
              </p>
            </div>
            <div>
              <h4 className="mb-4 font-sans text-sm font-semibold uppercase tracking-wider">Links</h4>
              <ul className="space-y-2 text-sm text-background/60">
                <li><a href="#how-it-works" className="transition-colors hover:text-background">How it works</a></li>
                <li><Link to="/become-a-coach" className="transition-colors hover:text-background">Become a coach</Link></li>
                <li><Link to="/privacy" className="transition-colors hover:text-background">Privacy</Link></li>
                <li><a href={`mailto:${LEGAL.supportEmail}`} className="transition-colors hover:text-background">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-sans text-sm font-semibold uppercase tracking-wider">Stay updated</h4>
              <Label htmlFor="newsletter-email" className="sr-only">Email address</Label>
              <div className="flex gap-2">
                <Input
                  id="newsletter-email"
                  type="email"
                  placeholder="you@email.com"
                  className="border-background/20 bg-background/10 text-background placeholder:text-background/40"
                />
                <Button size="sm" variant="secondary" className="shrink-0 rounded-full">Join</Button>
              </div>
            </div>
          </div>
          <div className="border-t border-background/20 pt-8">
            <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
              <p className="text-xs text-background/40">© 2026 Be:More. All rights reserved.</p>
              <div className="flex flex-wrap gap-4 text-xs text-background/40">
                <Link to="/terms" className="hover:text-background/60">Terms of Service</Link>
                <Link to="/privacy" className="hover:text-background/60">Privacy Policy</Link>
                <Link to="/cookies" className="hover:text-background/60">Cookie Policy</Link>
                <button type="button" onClick={openCookieSettings} className="hover:text-background/60">Cookie settings</button>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
