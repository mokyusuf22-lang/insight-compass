// BeMore Coaching: Product Experience & Coaching Impact Survey.
// The wording matches the paper version. Answers are saved under each question's id (q1–q11).

export type SurveyQuestion =
  | { id: string; kind: 'single'; text: string; hint: string; options: string[]; section: string }
  | { id: string; kind: 'multi'; text: string; hint: string; options: string[]; other: boolean; section: string }
  | { id: string; kind: 'grid'; text: string; hint: string; rows: string[]; columns: string[]; section: string }
  | { id: string; kind: 'scale'; text: string; hint: string; min: number; max: number; minLabel: string; maxLabel: string; section: string }
  | { id: string; kind: 'text'; text: string; hint: string; section: string };

export const SURVEY_TITLE = 'Product Experience & Coaching Impact Survey';
export const SURVEY_INTRO =
  'Tell us about your experience with the BeMore platform and coaching services. Your feedback will help us improve the platform, understand the impact of coaching and decide which features would be most useful.';
export const SURVEY_TIME = '3–5 minutes';
export const SURVEY_PRIVACY = 'Please don’t include your name or other identifying details in your responses.';

const SATISFIED = ['Very satisfied', 'Satisfied', 'Neither satisfied nor dissatisfied', 'Dissatisfied', 'Very dissatisfied'];

export const SURVEY: SurveyQuestion[] = [
  {
    id: 'q1', kind: 'single', section: 'Platform experience', hint: 'Select one.', options: SATISFIED,
    text: 'Overall, how satisfied are you with your experience using the BeMore Coaching platform?',
  },
  {
    id: 'q2', kind: 'single', section: 'Platform experience', hint: 'Select one.',
    text: 'How easy is it to navigate the BeMore platform and find the coaching support or resources you need?',
    options: ['Very easy', 'Easy', 'Somewhat easy', 'Neither easy nor difficult', 'Somewhat difficult', 'Difficult', 'Very difficult'],
  },
  {
    id: 'q3', kind: 'multi', section: 'Platform experience', hint: 'Select all that apply.', other: true,
    text: 'Which aspects of the BeMore platform deliver the greatest value to you?',
    options: [
      'Access to coaching support', 'Personal development and goal setting', 'Coaching resources and learning materials',
      'Tracking progress and achievements', 'Flexibility and convenience', 'Platform design and ease of use',
    ],
  },
  {
    id: 'q4', kind: 'single', section: 'Coaching impact', hint: 'Select one.',
    text: 'How effective has BeMore Coaching been in supporting your personal or professional development?',
    options: ['Extremely effective', 'Very effective', 'Somewhat effective', 'Not so effective', 'Not at all effective', 'Not yet experienced coaching'],
  },
  {
    id: 'q5', kind: 'grid', section: 'Coaching impact',
    hint: 'Select one rating per row. Choose Not applicable if you haven’t used coaching or can’t rate that area.',
    text: 'To what extent has your experience with BeMore positively influenced the following areas of your personal or professional development?',
    rows: [
      'Greater self-awareness', 'Increased confidence', 'Clearer personal or professional goals',
      'Improved decision-making', 'Greater motivation and accountability', 'Progress towards personal or professional goals',
    ],
    columns: ['Not at all', 'Slightly', 'Moderately', 'Considerably', 'Significantly', 'Not applicable'],
  },
  {
    id: 'q6', kind: 'single', section: 'Coaching impact', hint: 'Select one. If you haven’t had coaching yet, skip this question.', options: SATISFIED,
    text: 'How satisfied are you with the quality and relevance of the coaching experience provided through BeMore?',
  },
  {
    id: 'q7', kind: 'multi', section: 'Features and feedback', hint: 'Select all that apply.', other: true,
    text: 'Which additional features or capabilities would most improve your BeMore Coaching experience?',
    options: [
      'AI-powered coaching assistance', 'Personalised coaching recommendations', 'Goal-setting and progress dashboards',
      'Interactive learning and development resources', 'Coaching session scheduling and reminders',
      'Integration with workplace applications', 'Community and peer coaching opportunities',
    ],
  },
  {
    id: 'q8', kind: 'text', section: 'Features and feedback', hint: 'Comments',
    text: 'If you could improve one thing about BeMore Coaching, what would it be and why?',
  },
  {
    id: 'q9', kind: 'scale', section: 'Features and feedback', hint: 'Select one number.', min: 0, max: 10,
    minLabel: 'Not at all likely', maxLabel: 'Extremely likely',
    text: 'How likely are you to recommend BeMore Coaching to a friend, colleague or organisation?',
  },
  {
    id: 'q10', kind: 'text', section: 'Features and feedback', hint: 'Comments',
    text: 'What would make BeMore Coaching an essential part of your ongoing personal or professional development?',
  },
  {
    id: 'q11', kind: 'text', section: 'Features and feedback', hint: 'Comments',
    text: 'What would encourage you to use BeMore Coaching regularly or recommend it to others?',
  },
];

/** Every answer is optional; one is enough to submit. */
export type SurveyAnswers = Record<string, string | string[] | Record<string, string>>;

export function answeredCount(a: SurveyAnswers): number {
  return Object.values(a).filter((v) =>
    typeof v === 'string' ? v.trim() !== '' : Array.isArray(v) ? v.length > 0 : Object.keys(v).length > 0,
  ).length;
}
