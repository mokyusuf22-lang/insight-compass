// The five steps of the Be:More journey with Aura. Every place that explains a step
// (Aura, dashboard, coaching) reads from here, so the duration, who does it, what
// happens and what you receive always match. The journey ends with a coach.

export interface Stage {
  n: number;
  title: string;
  /** Short label for progress rails. */
  short: string;
  /** Who does this step: the client answers, Aura reports back. */
  by: 'You' | 'Aura';
  duration: string;
  commitment: string;
  happens: string;
  receive: string;
  format: string;
}

export const STAGES: Stage[] = [
  {
    n: 1,
    title: 'Your goal',
    short: 'Your goal',
    by: 'You',
    duration: '2–3 minutes',
    commitment: 'Choose one main goal.',
    happens: 'You pick a goal from our list or write the outcome you want in your own words.',
    receive: 'A confirmed goal.',
    format: 'Online',
  },
  {
    n: 2,
    title: 'Understanding You',
    short: 'Understanding You',
    by: 'You',
    duration: '5–10 minutes',
    commitment: 'Answer questions about your circumstances, experience, preferences and barriers. Personal questions are optional.',
    happens: 'Your discovery assessment: Aura gathers what it needs to understand you and your goal.',
    receive: 'A record of what you told us, which you can change at any time.',
    format: 'Online',
  },
  {
    n: 3,
    title: 'Aura’s findings',
    short: 'Findings',
    by: 'Aura',
    duration: '2–5 minutes to review',
    commitment: 'Confirm or correct Aura’s understanding of your situation.',
    happens: 'Aura summarises your goal, strengths, constraints and likely barriers, and makes a high-level recommendation.',
    receive: 'A summary of findings, suggested priorities and a recommendation.',
    format: 'Online',
  },
  {
    n: 4,
    title: 'Go deeper, or go to a coach',
    short: 'Go deeper',
    by: 'You',
    duration: '5–20 minutes, or skip',
    commitment: 'Choose whether to go deeper first. It’s optional.',
    happens: 'Answer a few questions Aura tailors to you, or take the assessment Aura recommends for your goal. Or go straight to a coach.',
    receive: 'A fuller picture for you and your coach.',
    format: 'Online',
  },
  {
    n: 5,
    title: 'Final findings',
    short: 'Final findings',
    by: 'Aura',
    duration: '2–5 minutes to review',
    commitment: 'Read your findings and choose how you’d like to work with a coach.',
    happens: 'Aura brings everything together and recommends what to work on with a coach.',
    receive: 'Your full findings and your coaching options, starting with a free discovery call.',
    format: 'Online, then coaching online, in person or hybrid',
  },
];

/** Who Be:More is for and what it does, in one place for Aura's welcome. */
export const PROPOSITION = {
  who: 'Be:More is for adults who have a personal or professional goal and want help reaching it, whether that’s a career move, an exam, a fitness milestone, a money goal or a new skill.',
  how: 'You tell Aura, our AI assistant, about your goal, your circumstances and what usually gets in the way. Aura works out what matters most and what support would help, then connects you with a professional coach.',
  receive: 'A summary of findings to check, the option to go deeper, and full findings your coach can work from.',
  commitment: 'About 15–25 minutes, depending on whether you go deeper. You can stop and come back at any point.',
  coaching: 'Your first conversation with a coach is a free, no-obligation discovery call.',
};
