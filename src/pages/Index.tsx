import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowRight, BotMessageSquare, Clock, MessageCircle, PauseCircle, ScanFace, TrendingUp, Waypoints } from 'lucide-react';
import { ScrollReveal } from '@/components/ScrollReveal';
import { openCookieSettings } from '@/lib/consent';
import { STAGES } from '@/lib/journey';
import heroImage from '@/assets/hero-gen-z.jpg';
import quoteImage from '@/assets/professional-nurse.jpg';
import teacherImage from '@/assets/professional-teacher.jpg';

// Test version of the landing page (branch experiment/landing-redesign). Same words as the live
// page; new order and layout. Design notes and sources: docs/design/landing-redesign.md.

// White text on bm-orange-dark is 6.1:1; on the site's lighter --accent it was 2.5:1.
const cta =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-bm-orange-dark px-7 text-base font-semibold text-white ' +
  'shadow-[0_8px_24px_-8px_rgba(168,66,15,0.6)] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#8F380C] ' +
  'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-bm-orange-pale motion-reduce:transition-none motion-reduce:hover:translate-y-0';

const FEATURES = [
  { icon: BotMessageSquare, title: 'AI Coaching', description: 'Continuous, adaptive coaching that responds to your goals, decisions, and progress.' },
  { icon: ScanFace, title: 'Core Assessments', description: 'Personality and behavioral assessments that explain how you think, work, and execute.' },
  { icon: Waypoints, title: 'Personalised Strategy', description: 'A structured roadmap that shows what to focus on now — and what to ignore.' },
  { icon: TrendingUp, title: 'Execution Tracking', description: 'Clear milestones, accountability, and evidence of progress.' },
];

const STEPS = [
  { step: '01', title: 'Discover', description: 'Meet Aura, your AI coach. Share your challenge and uncover your unique profile through guided assessments.' },
  { step: '02', title: 'Plan', description: 'Receive a personalised strategy and structured roadmap built around your strengths, values, and goals.' },
  { step: '03', title: 'Execute', description: 'Follow weekly action plans, track milestones, and get adaptive coaching as you make real progress.' },
];

// Facts from src/lib/journey.ts, so they match what Aura tells people once they start.
const FACTS = [
  { icon: Clock, text: 'About 15–25 minutes' },
  { icon: PauseCircle, text: 'Stop and come back any time' },
  { icon: MessageCircle, text: 'Free discovery call with a coach' },
];

function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className="flex h-7 w-7 items-center justify-center chamfer-sm bg-bm-orange" aria-hidden="true">
        <span className="font-sans text-xs font-bold text-white">b</span>
      </span>
      <span className={`font-sans text-base font-semibold tracking-wide ${light ? 'text-white' : 'text-bm-ink'}`}>Be:More</span>
    </span>
  );
}

/** A still picture of Aura's first step, so visitors can see what "Start free" opens. */
function AuraPreview() {
  const first = STAGES[0];
  return (
    <figure className="m-0 w-[min(100%,340px)] rounded-2xl border border-bm-line bg-white/95 p-5 shadow-[0_24px_60px_-20px_rgba(38,32,26,0.45)] backdrop-blur">
      <figcaption className="sr-only">Example of Aura's first question</figcaption>
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-bm-muted">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-bm-orange" aria-hidden="true" />Aura</span>
        <span>Step 1 of {STAGES.length} · {first.duration}</span>
      </div>
      <p className="mb-3 mt-3 font-serif text-lg leading-snug text-bm-ink">What would you like to achieve?</p>
      <div className="flex flex-wrap gap-2" aria-hidden="true">
        {['Get promoted', 'Run a 10k', 'Pass my exams', 'Start a business'].map((g, i) => (
          <span key={g} className={`rounded-full border px-3 py-1.5 text-sm ${i === 0 ? 'border-bm-orange bg-bm-orange-soft text-bm-orange-dark' : 'border-bm-line text-bm-ink'}`}>{g}</span>
        ))}
      </div>
    </figure>
  );
}

export default function Index() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const start = () => navigate('/aura');

  // Mobile: once the hero's button scrolls away, a slim "Start free" bar stays at the bottom.
  const heroCta = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const el = heroCta.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-bm-cream text-bm-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-white focus:px-4 focus:py-2">Skip to content</a>

      <header className="fixed inset-x-0 top-0 z-50 border-b border-bm-line/70 bg-bm-cream/90 backdrop-blur-md">
        <div className="container flex h-16 max-w-6xl items-center justify-between gap-4">
          <Link to="/" aria-label="Be:More home"><Logo /></Link>
          <nav className="flex items-center gap-2 sm:gap-5" aria-label="Main">
            <a href="#how-it-works" className="hidden min-h-[44px] items-center px-2 text-sm font-medium text-bm-muted hover:text-bm-ink sm:inline-flex">How it works</a>
            <Link to={user ? '/welcome' : '/auth'} className="inline-flex min-h-[44px] items-center px-2 text-sm font-medium text-bm-ink hover:text-bm-orange-dark">
              {user ? 'Dashboard' : 'Sign in'}
            </Link>
            <button type="button" onClick={start} className={`${cta} hidden min-h-[40px] px-5 text-sm md:inline-flex`}>Start free</button>
          </nav>
        </div>
      </header>

      <main id="main">
        {/* Hero: what it is, the one action, and what happens next */}
        <section className="relative overflow-hidden bg-bm-sand pt-16 section-dots">
          <div className="container grid max-w-6xl items-center gap-10 py-12 md:py-16 lg:min-h-[78vh] lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-20">
            <ScrollReveal animation="fade-up" className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-bm-orange/30 bg-white/70 px-3 py-1.5">
                <span className="h-2 w-2 rounded-full bg-bm-orange motion-safe:animate-pulse" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider text-bm-orange-dark">AI Career Coaching</span>
              </span>
              <h1 className="mb-5 mt-6 font-serif text-[2.35rem] leading-[1.1] tracking-tight md:text-5xl lg:text-[3.6rem]">
                Intelligent, personalised coaching for <span className="text-bm-orange-dark">real execution.</span>
              </h1>
              <p className="max-w-lg text-lg leading-relaxed text-bm-muted md:text-xl">
                AI-powered coaching combined with personality insight to craft your personalised path to success.
              </p>
              <div ref={heroCta} className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
                <button type="button" onClick={start} className={`${cta} w-full sm:w-auto`}>
                  Start free <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <p className="m-0 text-sm text-bm-muted">Free to start. No credit card required.</p>
              </div>
              <ul className="mt-8 flex list-none flex-col gap-3 p-0 sm:flex-row sm:flex-wrap sm:gap-x-6">
                {FACTS.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2 text-sm font-medium text-bm-ink">
                    <Icon className="h-4 w-4 shrink-0 text-bm-orange-dark" aria-hidden="true" />{text}
                  </li>
                ))}
              </ul>
            </ScrollReveal>

            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="overflow-hidden chamfer shadow-[0_30px_80px_-30px_rgba(38,32,26,0.5)]">
                <img src={heroImage} alt="Professional at work" width={900} height={1100}
                  className="aspect-[4/5] w-full object-cover lg:aspect-[5/6]" fetchPriority="high" />
              </div>
              <div className="absolute -bottom-6 left-1/2 w-full -translate-x-1/2 px-4 sm:left-auto sm:right-[-1rem] sm:w-auto sm:translate-x-0 sm:px-0 lg:-left-10 lg:right-auto lg:bottom-10">
                <div className="flex justify-center sm:block"><AuraPreview /></div>
              </div>
            </div>
          </div>
          <div className="h-10 lg:h-0" aria-hidden="true" />
        </section>

        {/* Why it matters */}
        <section className="px-6 py-20 md:py-28">
          <div className="container max-w-5xl text-center">
            <ScrollReveal animation="fade">
              <p className="mb-6 flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1 text-xs uppercase tracking-widest text-bm-muted">
                <span>PLANNING</span><span className="text-bm-orange" aria-hidden="true">·</span>
                <span>EXECUTION</span><span className="text-bm-orange" aria-hidden="true">·</span>
                <span>DIRECTION</span><span className="text-bm-orange" aria-hidden="true">·</span>
                <span>STRUCTURE</span>
              </p>
            </ScrollReveal>
            <ScrollReveal animation="fade-up" delay={100}>
              <h2 className="mb-8 text-4xl leading-tight md:text-6xl">
                <span className="font-serif italic">Nothing</span> <span className="font-sans font-bold">meaningful</span><br />
                <span className="font-sans">is built</span> <span className="font-serif italic text-bm-orange-dark">without structure.</span>
              </h2>
            </ScrollReveal>
            <ScrollReveal animation="fade-up" delay={200}>
              <p className="mx-auto max-w-2xl text-lg leading-relaxed text-bm-muted md:text-xl">
                This platform exists to replace vague advice with clear thinking, practical plans, and measurable progress.
              </p>
            </ScrollReveal>
          </div>
        </section>

        {/* How it works: moved up, so "how do I use it?" is answered before the feature list */}
        <section id="how-it-works" className="scroll-mt-20 border-y border-bm-line bg-white px-6 py-20 md:py-28">
          <div className="container max-w-5xl">
            <ScrollReveal animation="fade-up" className="mb-12 text-center">
              <h2 className="mb-4 font-serif text-3xl md:text-5xl">Start with clarity. Build momentum.</h2>
              <p className="mx-auto max-w-lg text-lg text-bm-muted">Understand how you operate, then execute with intention.</p>
            </ScrollReveal>
            <ol className="relative grid list-none gap-6 p-0 md:grid-cols-3">
              <span className="absolute left-[16%] right-[16%] top-8 hidden h-px bg-bm-edge md:block" aria-hidden="true" />
              {STEPS.map((item, i) => (
                <ScrollReveal key={item.step} animation="fade-up" delay={100 + i * 120} className="relative">
                  <li className="h-full rounded-2xl border border-bm-line bg-bm-cream p-6">
                    <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-bm-orange bg-white font-serif text-xl text-bm-orange-dark">{item.step}</span>
                    <h3 className="mb-2 font-sans text-lg font-semibold">{item.title}</h3>
                    <p className="m-0 text-[15px] leading-relaxed text-bm-muted">{item.description}</p>
                  </li>
                </ScrollReveal>
              ))}
            </ol>
            <div className="mt-12 text-center">
              <button type="button" onClick={start} className={cta}>Start free <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
            </div>
          </div>
        </section>

        {/* What you get */}
        <section className="px-6 py-20 md:py-24 section-dots">
          <div className="container grid max-w-5xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <ScrollReveal key={f.title} animation="fade-up" delay={i * 90}>
                <div className="h-full rounded-2xl border border-bm-line bg-white p-6 transition-shadow duration-200 hover:shadow-[0_12px_30px_-16px_rgba(38,32,26,0.35)]">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center chamfer-sm bg-bm-orange-soft text-bm-orange-dark">
                    <f.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mb-2 font-sans text-base font-semibold">{f.title}</h3>
                  <p className="m-0 text-sm leading-relaxed text-bm-muted">{f.description}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        <section className="bg-bm-ink px-6 py-16 md:py-24">
          <div className="container grid max-w-5xl items-center gap-12 lg:grid-cols-2">
            <ScrollReveal animation="fade-left" className="order-2 lg:order-1">
              <blockquote className="m-0 font-serif text-2xl leading-snug text-white md:text-4xl">
                <span className="text-5xl leading-none text-bm-orange" aria-hidden="true">“</span>Most people don't fail because of ability — they fail because they{' '}
                <span className="italic text-bm-orange-pale">lack structure.</span>”
              </blockquote>
              <p className="mt-6 text-sm uppercase tracking-wider text-white/70">Aggregated coaching and career transition data</p>
            </ScrollReveal>
            <ScrollReveal animation="fade-right" className="order-1 lg:order-2">
              <img src={quoteImage} alt="Professional with tablet" className="mx-auto w-full max-w-sm chamfer lg:max-w-none" loading="lazy" />
            </ScrollReveal>
          </div>
        </section>

        <section className="bg-bm-sand px-6 py-16 md:py-24 section-dots">
          <div className="container grid max-w-5xl items-center gap-12 lg:grid-cols-2">
            <ScrollReveal animation="fade-right">
              <img src={teacherImage} alt="Professional educator" className="w-full chamfer" loading="lazy" />
            </ScrollReveal>
            <ScrollReveal animation="fade-left" delay={100}>
              <h2 className="mb-6 font-serif text-3xl leading-tight md:text-4xl">Clear direction.<br />Structured execution.<br />Real progress.</h2>
              <p className="mb-8 leading-relaxed text-bm-muted">
                Our platform combines AI coaching with evidence-based assessments to craft your personalised path to success. No generic advice. No vague promises. Just clear thinking and practical steps.
              </p>
              <button type="button" onClick={start} className={cta}>Start free</button>
            </ScrollReveal>
          </div>
        </section>

        <section className="px-6 py-20 text-center md:py-28">
          <ScrollReveal animation="fade-up" className="container max-w-3xl">
            <h2 className="mb-4 font-serif text-3xl md:text-5xl">Ready to start?</h2>
            <p className="mb-8 text-lg text-bm-muted">Begin your journey with a free AI coaching session.</p>
            <button type="button" onClick={start} className={`${cta} min-h-[56px] px-9 text-lg`}>
              Get started free <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <p className="mt-4 text-sm text-bm-muted">Free to start. No credit card required.</p>
          </ScrollReveal>
        </section>
      </main>

      <footer className="bg-bm-ink px-6 pb-24 pt-16 text-white md:pb-16">
        <div className="container max-w-5xl">
          <div className="mb-12 grid gap-12 md:grid-cols-3">
            <div>
              <div className="mb-4"><Logo light /></div>
              <p className="text-sm leading-relaxed text-white/70">A structured career coaching platform for professionals who want direction, not noise.</p>
            </div>
            <div>
              <h2 className="mb-4 font-sans text-sm font-semibold uppercase tracking-wider">Links</h2>
              <ul className="m-0 list-none space-y-2 p-0 text-sm text-white/70">
                <li><a href="#how-it-works" className="hover:text-white">How it works</a></li>
                <li><Link to="/privacy" className="hover:text-white">Privacy</Link></li>
                <li><a href="#" className="hover:text-white">Contact</a></li>
              </ul>
            </div>
            <div>
              <h2 className="mb-4 font-sans text-sm font-semibold uppercase tracking-wider">Stay updated</h2>
              <Label htmlFor="newsletter-email" className="sr-only">Email address</Label>
              <div className="flex gap-2">
                <Input id="newsletter-email" type="email" placeholder="you@email.com"
                  className="border-white/25 bg-white/10 text-white placeholder:text-white/50" />
                <button type="button" className="min-h-[40px] shrink-0 rounded-full bg-white px-4 text-sm font-semibold text-bm-ink hover:bg-bm-sand">Join</button>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-center justify-between gap-4 border-t border-white/20 pt-8 md:flex-row">
            <p className="m-0 text-xs text-white/60">© 2026 Be:More. All rights reserved.</p>
            <div className="flex flex-wrap gap-4 text-xs text-white/60">
              <Link to="/terms" className="hover:text-white">Terms of Service</Link>
              <Link to="/privacy" className="hover:text-white">Privacy Policy</Link>
              <Link to="/cookies" className="hover:text-white">Cookie Policy</Link>
              <button type="button" onClick={openCookieSettings} className="hover:text-white">Cookie settings</button>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile: the one action stays in reach after the hero */}
      <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-bm-line bg-white/95 p-3 backdrop-blur transition-transform duration-300 motion-reduce:transition-none md:hidden ${showBar ? 'translate-y-0' : 'translate-y-full'}`}
        aria-hidden={!showBar}>
        <button type="button" onClick={start} tabIndex={showBar ? 0 : -1} className={`${cta} w-full`}>
          Start free <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
