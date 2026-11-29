// The six stages of the Be:More journey. Every place that explains a stage
// (home page, Aura, dashboard, progress assessment, coaching) reads from here,
// so the duration, commitment, process, outputs and format always match.

export interface Stage {
  n: number;
  title: string;
  /** Short label for progress rails. */
  short: string;
  duration: string;
  commitment: string;
  happens: string;
  receive: string;
  format: string;
}

export const STAGES: Stage[] = [
  {
    n: 1,
    title: 'Goal selection',
    short: 'Your goal',
    duration: '3–5 minutes',
    commitment: 'Choose one main goal and the timeframe you want.',
    happens: 'You pick a goal from our list or write the outcome you want in your own words.',
    receive: 'A confirmed goal and examples of measurable outcomes.',
    format: 'Online',
  },
  {
    n: 2,
    title: 'About You',
    short: 'About you',
    duration: '5–10 minutes',
    commitment: 'Answer questions about your circumstances, experience, preferences and barriers. Personal questions are optional.',
    happens: 'Aura gathers what it needs to personalise your pathway.',
    receive: 'A concise summary of what you told us.',
    format: 'Online',
  },
  {
    n: 3,
    title: 'Your Initial Insights',
    short: 'Initial insights',
    duration: '2–5 minutes to review',
    commitment: 'Confirm or correct Aura’s understanding of your situation.',
    happens: 'Aura summarises your goal, context, strengths, constraints and likely barriers.',
    receive: 'A personalised insight summary and suggested priorities.',
    format: 'Online',
  },
  {
    n: 4,
    title: 'Your Personal Pathway',
    short: 'Your pathway',
    duration: 'Depends on your goal, for example 12 weeks',
    commitment: 'Complete short weekly activities and reflect on how they went.',
    happens: 'Aura gives you a plan in three phases, with weekly activities, milestones and reflection points.',
    receive: 'A personalised pathway with milestones and practical guidance for where you live.',
    format: 'Mainly online, with optional in-person or hybrid activities',
  },
  {
    n: 5,
    title: 'Progress Assessment',
    short: 'Progress check',
    duration: '10–15 minutes',
    commitment: 'Complete a follow-up assessment and reflect on your progress.',
    happens: 'Aura compares where you are now with where you started.',
    receive: 'A progress summary, the gaps that remain and recommended next steps.',
    format: 'Online',
  },
  {
    n: 6,
    title: 'Continue or work with a coach',
    short: 'Next steps',
    duration: 'You decide, or agree it with your coach',
    commitment: 'Choose the kind of support that suits you, if any.',
    happens: 'You carry on independently or explore professional coaching. There is no obligation.',
    receive: 'Recommended options and, if you want one, a free discovery call with a coach.',
    format: 'Online, in person or hybrid',
  },
];

/** The stages Aura covers in one sitting. */
export const ONBOARDING_STAGES = STAGES.slice(0, 4);

/** Who Be:More is for and what it does, in one place for the home page and Aura's welcome. */
export const PROPOSITION = {
  who: 'Be:More is for adults who have a personal or professional goal and want a realistic plan to reach it, whether that’s a career move, an exam, a fitness milestone, a money goal or a new skill.',
  how: 'You tell Aura, our AI planning assistant, about your goal, your circumstances, the time you have and what usually gets in the way. It uses that to build a pathway that fits your real life.',
  receive: 'You get a summary of your starting point to check, a phased pathway with weekly activities and milestones, and a progress assessment partway through.',
  commitment: 'Getting your pathway takes about 15–20 minutes. After that, plan on the weekly time you choose, usually one to five hours.',
  coaching: 'If you’d like more support, you can book a free, no-obligation discovery call with a professional coach at any point.',
};
