// src/data/usa-undergrad/slides.ts
//
// Slides of the workshop "Undergraduate Study in the USA". The text of every
// slide is here; how each one is drawn is in components/usa-undergrad/scenes.
// `minutes` is the planned time (Classroom Management can show it while
// presenting), `notes` are the presenter notes (N key).

import type { FcDeckMeta } from '@/data/fc-batch01/types';
import {
  USA_ACTIONS,
  USA_CLASSROOM_BASE,
  USA_DECK_PATH,
  USA_PROFILE,
  USA_QUESTIONS,
  USA_START,
  type UsaActivity,
} from './activities';

/** Stops on the flight line at the bottom of the slides. */
export const USA_STOPS = ['US education', 'Requirements', 'Scholarships', 'Application', 'F-1 visa', 'Next steps'];

export type UsaIconName =
  | 'academic' | 'activities' | 'aid' | 'backpack' | 'bank' | 'book' | 'brain' | 'browser' | 'building' | 'calendar'
  | 'certificate' | 'chart' | 'check' | 'coins' | 'community' | 'compass' | 'english' | 'essay' | 'exam' | 'eye'
  | 'files' | 'finger' | 'foundation' | 'globe' | 'growth' | 'hourglass' | 'house' | 'id' | 'letter' | 'location'
  | 'medal' | 'money' | 'passport' | 'path' | 'plane' | 'receipt' | 'resume' | 'scales' | 'search' | 'send'
  | 'spark' | 'star' | 'student' | 'target' | 'teacher' | 'transcript' | 'trophy' | 'user' | 'wallet';

interface Item {
  icon: UsaIconName;
  title: string;
  text?: string;
}

interface Base {
  kind: 'usa';
  id: string;
  label: string;
  notes?: string;
  minutes: number;
  /** index in USA_STOPS */
  stop: number;
  title: string;
}

export type UsaScene =
  | (Base & { scene: 'cover'; subtitle: string; line: string; topics: Item[] })
  | (Base & { scene: 'instructor' })
  | (Base & { scene: 'board'; lead: string; rows: Item[]; closing: string })
  | (Base & { scene: 'route'; lead: string; steps: Item[] })
  | (Base & { scene: 'system'; years: string[]; degree: string; colleges: Item[] })
  | (Base & {
      scene: 'terms';
      parts: { label: string; text: string; share: number }[];
      whole: { label: string; text: string };
      majors: string[];
    })
  | (Base & { scene: 'eligible'; items: Item[]; closing: string })
  | (Base & { scene: 'fit'; statement: [string, string]; fits: { label: string; ask: string; right: number; famous: number }[] })
  | (Base & { scene: 'strategy'; tiers: { name: string; text: string }[]; closing: string })
  | (Base & { scene: 'demo'; url: string; typed: string; steps: string[]; toolsTitle: string; tools: { name: string; url?: string }[] })
  | (Base & {
      scene: 'deadlines';
      plans: { code: string; name: string; text: string; when: string }[];
      timeline: string[];
      closing: string;
    })
  | (Base & { scene: 'funding'; ways: { name: string; icon: UsaIconName; ask: string; points: string[] }[]; closing: string })
  | (Base & { scene: 'truth'; answer: string; facts: string[]; closing: [string, string] })
  | (Base & {
      scene: 'cost';
      costs: { id: string; label: string; amount: number }[];
      scholarship: number;
      formula: string;
      disclaimer: string;
    })
  | (Base & { scene: 'suitcase'; items: Item[]; closing: string })
  | (Base & { scene: 'commonapp'; steps: { name: string; text: string }[]; closing: string })
  | (Base & { scene: 'essay'; should: string[]; avoid: string[]; closing: string })
  | (Base & { scene: 'folders'; folders: { name: string; items: string[] }[]; closing: string })
  | (Base & { scene: 'decision'; steps: string[]; stamps: { name: string; text: string; tone: 'go' | 'wait' | 'stop' }[]; closing: string })
  | (Base & { scene: 'visa'; steps: { name: string; icon: UsaIconName }[] })
  | (Base & { scene: 'visaterms'; terms: { code: string; name: string; from: string }[] })
  | (Base & { scene: 'interview'; mottos: string[]; questions: string[] })
  | (Base & { scene: 'checklist'; items: string[]; closing: string })
  | (Base & { scene: 'climb'; steps: { name: string; text: string }[] })
  | (Base & { scene: 'live-start'; live: UsaActivity; question: string; options: { id: string; text: string }[] })
  | (Base & { scene: 'live-profile'; live: UsaActivity; questions: Item[]; closing: string })
  | (Base & { scene: 'live-actions'; live: UsaActivity; prompts: Item[]; closing: string })
  | (Base & { scene: 'live-questions'; live: UsaActivity; question: string; topics: string[]; thanks: string; closing: string });

export type UsaSlide = UsaScene & {
  /** place on the flight line, 0 … USA_STOPS.length - 1 (set by usaDeck) */
  leg?: { from: number; to: number };
};

const slide = <T extends Omit<UsaScene, 'kind'>>(s: T) => ({ kind: 'usa' as const, ...s }) as unknown as UsaSlide;

export const USA_SLIDES: UsaSlide[] = [
  slide({
    id: 'welcome', label: 'Welcome', scene: 'cover', minutes: 3, stop: 0,
    title: 'Undergraduate Study in the USA', // the cover draws the flag itself; Windows shows a flag emoji as "US"
    subtitle: 'From Admission to Scholarship',
    line: 'Your roadmap to studying in the United States',
    topics: [
      { icon: 'search', title: 'University selection' },
      { icon: 'exam', title: 'Admission requirements' },
      { icon: 'coins', title: 'Scholarships & financial aid' },
      { icon: 'send', title: 'Application process' },
      { icon: 'passport', title: 'Student visa preparation' },
    ],
    notes: 'Welcome everyone and introduce the hosts. Tell students to keep a phone nearby: they will answer with a QR code four times today.',
  }),
  slide({
    id: 'instructor', label: 'Meet your instructor', scene: 'instructor', minutes: 1, stop: 0,
    title: 'Meet Your Instructor',
    notes: 'Introduce the instructor in under a minute. The map shows the way from Bangladesh to Georgia Southern University in Statesboro, Georgia.',
  }),
  slide({
    id: 'outcomes', label: 'What you will learn', scene: 'board', minutes: 2, stop: 0,
    title: 'What will you learn today?',
    lead: 'By the end of this workshop, you will know',
    rows: [
      { icon: 'academic', title: 'How the US undergraduate education system works' },
      { icon: 'search', title: 'How to find universities that match your profile' },
      { icon: 'coins', title: 'Where and how to find scholarships' },
      { icon: 'send', title: 'How the application process works' },
      { icon: 'letter', title: 'What happens after receiving admission' },
      { icon: 'passport', title: 'How to prepare for the F-1 student visa process' },
    ],
    closing: 'You don’t need to know everything today. You need to know what to do next.',
    notes: 'Read the last line slowly. It lowers the pressure for students who are only starting.',
  }),
  slide({
    id: 'start-poll', label: 'Your starting point (live)', scene: 'live-start', minutes: 4, stop: 0,
    title: 'Let’s know your starting point!',
    live: USA_START,
    question: 'Where are you right now?',
    options: [
      { id: 'a', text: 'I’m just exploring the possibility of studying in the USA.' },
      { id: 'b', text: 'I’m researching universities and admission requirements.' },
      { id: 'c', text: 'I’m looking for scholarships and financial aid.' },
      { id: 'd', text: 'I’m preparing my application.' },
      { id: 'e', text: 'I’ve already received an admission offer.' },
    ],
    notes: 'Press Start, enlarge the QR code, and wait for the answers. Use the biggest group to decide where to spend more time.',
  }),
  slide({
    id: 'journey', label: 'Your complete journey', scene: 'route', minutes: 2, stop: 0,
    title: 'Your complete USA admission journey',
    lead: 'From dream to destination',
    steps: [
      { icon: 'compass', title: 'Discover your opportunities' },
      { icon: 'check', title: 'Check your eligibility' },
      { icon: 'search', title: 'Research & shortlist universities' },
      { icon: 'coins', title: 'Explore scholarships & funding' },
      { icon: 'send', title: 'Prepare & submit applications' },
      { icon: 'letter', title: 'Receive & evaluate admission offers' },
      { icon: 'passport', title: 'Prepare for your F-\u20601\u00a0visa' },
    ],
    notes: 'This is the whole workshop on one map. The line at the bottom of the next slides shows where we are on it.',
  }),
  slide({
    id: 'system', label: 'US education system', scene: 'system', minutes: 3, stop: 0,
    title: 'How does undergraduate education work in the USA?',
    degree: 'Bachelor’s degree: usually 4 years',
    years: ['Freshman', 'Sophomore', 'Junior', 'Senior'],
    colleges: [
      { icon: 'bank', title: 'Public universities', text: 'Funded by a state, often large' },
      { icon: 'building', title: 'Private universities', text: 'Run on tuition, gifts and endowments' },
      { icon: 'book', title: 'Liberal arts colleges', text: 'Small classes, focused on undergraduates' },
      { icon: 'community', title: 'Community colleges', text: 'Two-year study, then transfer' },
    ],
    notes: 'All four types can lead to a bachelor’s degree. Students from a community college usually transfer to a university for the last two years.',
  }),
  slide({
    id: 'terms', label: 'Important terms', scene: 'terms', minutes: 2, stop: 0,
    title: 'Four words you will see on every university website',
    parts: [
      { label: 'General education', text: 'Courses across different academic disciplines', share: 35 },
      { label: 'Major', text: 'Your primary field of study', share: 45 },
      { label: 'Minor', text: 'A secondary area of study', share: 20 },
    ],
    whole: { label: 'Credit hours', text: 'Academic units required for graduation' },
    majors: ['Computer Science', 'Business', 'Engineering', 'Economics', 'Biology', 'Psychology'],
    notes: 'The bar is an illustration: the real split is different at each university, and a minor is optional.',
  }),
  slide({
    id: 'eligible', label: 'Are you eligible?', scene: 'eligible', minutes: 4, stop: 1,
    title: 'What do US universities usually look for?',
    items: [
      { icon: 'academic', title: 'Academic records', text: 'Your academic performance' },
      { icon: 'english', title: 'English proficiency', text: 'Your ability to study in English' },
      { icon: 'exam', title: 'Standardized tests', text: 'SAT/ACT, if required or considered' },
      { icon: 'essay', title: 'Personal essay', text: 'Your experiences and perspective' },
      { icon: 'letter', title: 'Recommendation letters', text: 'Your academic potential' },
      { icon: 'activities', title: 'Extracurricular activities', text: 'Your interests and involvement' },
      { icon: 'resume', title: 'Resume or CV', text: 'Your story on one page' },
    ],
    closing: 'Requirements vary by university, program and admission cycle.',
    notes: 'Are you eligible to apply? Ask students to count silently how many of these seven they already have.',
  }),
  slide({
    id: 'fit', label: 'Choose the right university', scene: 'fit', minutes: 3, stop: 1,
    title: 'How to choose the right university',
    statement: ['Don’t just choose a famous university.', 'Choose the right university.'],
    fits: [
      { label: 'Academic fit', ask: 'Does it offer your intended major?', right: 92, famous: 88 },
      { label: 'Financial fit', ask: 'Can you afford the remaining cost?', right: 86, famous: 24 },
      { label: 'Admission fit', ask: 'Does your profile meet its requirements?', right: 84, famous: 30 },
      { label: 'Scholarship fit', ask: 'What funding opportunities are available?', right: 82, famous: 38 },
      { label: 'Location & campus', ask: 'Does the environment suit you?', right: 78, famous: 56 },
    ],
    notes: 'The two shapes are an example, not data. A famous name can still be a poor fit on cost and admission.',
  }),
  slide({
    id: 'strategy', label: 'Reach, match, likely', scene: 'strategy', minutes: 2, stop: 1,
    title: 'Build a balanced university list',
    tiers: [
      { name: 'Reach schools', text: 'Harder to get into than your profile suggests. Apply to a few.' },
      { name: 'Match schools', text: 'Your profile is close to the students they usually admit.' },
      { name: 'Likely schools', text: 'Your profile is above their usual range, and you can afford them.' },
    ],
    closing: 'A strong list has all three.',
    notes: 'University selection strategy. A likely school only counts when the student would be happy to go there and can pay for it.',
  }),
  slide({
    id: 'profile', label: 'Build your profile (live)', scene: 'live-profile', minutes: 5, stop: 1,
    title: 'Build your student profile',
    live: USA_PROFILE,
    questions: [
      { icon: 'book', title: 'What is your intended major?' },
      { icon: 'academic', title: 'What is your current academic qualification?' },
      { icon: 'english', title: 'Have you taken an English proficiency test?' },
      { icon: 'wallet', title: 'What is your approximate annual budget?' },
      { icon: 'aid', title: 'Are you looking for merit-based or need-based financial aid?' },
    ],
    closing: 'Your profile = your university search strategy',
    notes: 'Answers are anonymous: only the totals are shown. Tell students this before they answer the budget question. Click a question to show its result.',
  }),
  slide({
    id: 'find-university', label: 'Find your university (demo)', scene: 'demo', minutes: 7, stop: 1,
    title: 'Let’s find universities together!',
    url: 'nces.ed.gov/collegenavigator',
    typed: 'Computer Science, bachelor’s degree',
    steps: [
      'Search universities by intended major',
      'Explore admission requirements',
      'Check English proficiency policies',
      'Explore tuition and estimated living costs',
      'Find scholarship and financial aid pages',
      'Check application deadlines',
    ],
    toolsTitle: 'Tools to explore',
    tools: [
      { name: 'Official university websites' },
      { name: 'College Navigator', url: 'https://nces.ed.gov/collegenavigator/' },
      { name: 'Common App college search', url: 'https://www.commonapp.org/explore/' },
    ],
    notes: 'Live demo. Open a tool with the buttons on the right, and click a step when it is done to tick it off.',
  }),
  slide({
    id: 'deadlines', label: 'Deadlines & planning', scene: 'deadlines', minutes: 5, stop: 1,
    title: 'Timing matters! Know your application plan',
    plans: [
      { code: 'ED', name: 'Early Decision', text: 'Apply early to one first choice. Binding if admitted.', when: 'Often November' },
      { code: 'EA', name: 'Early Action', text: 'Apply early, hear early. Usually not binding.', when: 'Often November' },
      { code: 'RD', name: 'Regular Decision', text: 'The standard deadline for most students.', when: 'Often January' },
      { code: '24/7', name: 'Rolling Admission', text: 'Applications are reviewed as they arrive.', when: 'Until places fill' },
    ],
    timeline: ['Research universities', 'Prepare required documents', 'Complete applications', 'Submit before deadlines', 'Monitor application portals'],
    closing: 'Application dates and policies differ across institutions.',
    notes: 'The months are typical, not a rule: always check the university’s own page. Warn students that Early Decision is a commitment, so the family should be sure about the cost first.',
  }),
  slide({
    id: 'scholarships', label: 'Understanding scholarships', scene: 'funding', minutes: 5, stop: 2,
    title: 'How can you fund your US education?',
    ways: [
      { name: 'Merit-based scholarships', icon: 'trophy', ask: 'What have you achieved?', points: ['Academic achievements', 'Leadership', 'Talents and accomplishments'] },
      { name: 'Need-based financial aid', icon: 'aid', ask: 'What can your family pay?', points: ['Financial circumstances', 'Demonstrated financial need', 'Institutional eligibility policies'] },
      { name: 'External scholarships', icon: 'globe', ask: 'Who else can help?', points: ['Private organizations', 'Foundations', 'Independent scholarship providers'] },
    ],
    closing: 'Not every scholarship works the same way.',
    notes: 'One student can use more than one of these, but some universities reduce their own aid when an external scholarship is added.',
  }),
  slide({
    id: 'truth', label: 'The truth about full scholarships', scene: 'truth', minutes: 5, stop: 2,
    title: 'Can you study in the USA with a full scholarship?',
    answer: 'Yes.',
    facts: [
      'Some universities offer significant funding opportunities.',
      'Full scholarships are highly competitive.',
      'Some universities offer need-based financial aid to eligible international students.',
      'Some offer merit-based scholarships.',
      'Some provide partial tuition scholarships.',
      'Eligibility and funding policies vary.',
    ],
    closing: ['Don’t focus only on the scholarship amount.', 'Focus on the total cost you will actually need to pay.'],
    notes: 'Be honest here: it is possible, and it is rare. This leads straight into the cost example on the next slide.',
  }),
  slide({
    id: 'cost', label: 'Calculate your real cost', scene: 'cost', minutes: 5, stop: 2,
    title: 'Calculate your real cost',
    costs: [
      { id: 'tuition', label: 'Annual tuition & fees', amount: 30000 },
      { id: 'living', label: 'Estimated living expenses', amount: 15000 },
      { id: 'other', label: 'Other estimated expenses', amount: 5000 },
    ],
    scholarship: 35000,
    formula: 'Total cost − grants & scholarships = remaining cost',
    disclaimer: 'Illustrative example, not a real university offer',
    notes: 'Use the + and − buttons to try other numbers with the students. Example question: what happens if the scholarship covers tuition only?',
  }),
  slide({
    id: 'find-scholarship', label: 'Find scholarships (demo)', scene: 'demo', minutes: 7, stop: 2,
    title: 'Let’s search for scholarships!',
    url: 'www.university.edu/international/financial-aid',
    typed: 'international student financial aid',
    steps: [
      'Open an official university website',
      'Find the International Student Financial Aid section',
      'Explore merit-based scholarships',
      'Check eligibility requirements',
      'Review deadlines',
      'Understand scholarship renewal conditions',
    ],
    toolsTitle: 'Where to search',
    tools: [
      { name: 'University financial aid websites' },
      { name: 'International admissions pages' },
      { name: 'Official scholarship databases', url: 'https://educationusa.state.gov/financial-aid' },
    ],
    notes: 'Live demo. The database button opens the EducationUSA financial aid search (US Department of State). Always read the renewal conditions: many awards need a minimum GPA each year.',
  }),
  slide({
    id: 'components', label: 'What goes into an application', scene: 'suitcase', minutes: 5, stop: 3,
    title: 'Your application is more than just grades!',
    items: [
      { icon: 'transcript', title: 'Academic transcripts' },
      { icon: 'english', title: 'English proficiency scores', text: 'if required' },
      { icon: 'exam', title: 'SAT/ACT scores', text: 'if required or considered' },
      { icon: 'essay', title: 'Personal statement / college essays' },
      { icon: 'letter', title: 'Letters of recommendation' },
      { icon: 'activities', title: 'Extracurricular activities' },
      { icon: 'user', title: 'Application information' },
      { icon: 'aid', title: 'Financial aid documents', text: 'where applicable' },
    ],
    closing: 'Your goal: present a complete and authentic picture of yourself.',
    notes: 'What goes into a university application? Pack the suitcase piece by piece and give one example for each.',
  }),
  slide({
    id: 'common-app', label: 'Common App (demo)', scene: 'commonapp', minutes: 8, stop: 3,
    title: 'How does the Common App work?',
    steps: [
      { name: 'Create an account', text: 'Use an email address you will keep and check every week.' },
      { name: 'Explore the college search section', text: 'Filter colleges and read what each one asks for.' },
      { name: 'Add colleges to your list', text: 'Your list shows every deadline in one place.' },
      { name: 'Complete profile information', text: 'Write your name exactly as it is in your passport.' },
      { name: 'Enter education details', text: 'Your school, grades and exam results.' },
      { name: 'Explore activities & honors', text: 'Show what you do outside the classroom.' },
      { name: 'Understand writing requirements', text: 'One personal essay, and extra essays for some colleges.' },
      { name: 'Review & submit applications', text: 'Check the preview PDF before you submit.' },
    ],
    closing: 'Not every US university uses Common App. Some institutions have their own application platforms.',
    notes: 'Live demo at commonapp.org. Click a step to show it. Do not type a real student’s data on the shared screen.',
  }),
  slide({
    id: 'essay', label: 'A strong college essay', scene: 'essay', minutes: 5, stop: 3,
    title: 'How to write a strong college essay',
    should: ['Reflect your personality', 'Share meaningful experiences', 'Demonstrate personal growth', 'Show your perspective', 'Sound authentic and personal'],
    avoid: ['Writing only to impress', 'Using unnecessary complex words', 'Repeating your resume', 'Ignoring the essay prompt', 'Submitting generic stories'],
    closing: 'Write a genuine story that helps admission officers understand you.',
    notes: 'Your story matters! A small, true moment is better than a big, general one.',
  }),
  slide({
    id: 'documents', label: 'Letters & documents', scene: 'folders', minutes: 4, stop: 3,
    title: 'Prepare your supporting documents',
    folders: [
      { name: 'Academic documents', items: ['School / college transcripts', 'Academic certificates', 'English proficiency results', 'Standardized test scores (if applicable)'] },
      { name: 'Supporting documents', items: ['Teacher recommendations', 'Counselor recommendations (where applicable)', 'Activity records', 'Personal essays'] },
    ],
    closing: 'Start collecting your documents early. Requirements vary by university.',
    notes: 'Recommendation letters and academic documents. Ask teachers at least a month before the deadline.',
  }),
  slide({
    id: 'after-apply', label: 'After you apply', scene: 'decision', minutes: 4, stop: 3,
    title: 'Your application is submitted. What’s next?',
    steps: ['Application submitted', 'Application review', 'Admission decision', 'Financial aid / scholarship review', 'Compare university offers', 'Choose your university'],
    stamps: [
      { name: 'Admitted', text: 'You have a place', tone: 'go' },
      { name: 'Waitlisted', text: 'A place may open later', tone: 'wait' },
      { name: 'Deferred', text: 'Moved to a later round', tone: 'wait' },
      { name: 'Denied', text: 'Not this time', tone: 'stop' },
    ],
    closing: 'Don’t choose based on the acceptance letter alone. Compare academic fit and actual financial cost.',
    notes: 'A denial from one university says nothing about the others. This is why the list needs reach, match and likely schools.',
  }),
  slide({
    id: 'visa', label: 'F-1 visa process', scene: 'visa', minutes: 4, stop: 4,
    title: 'From university admission to F-1 visa',
    steps: [
      { name: 'Receive admission offer', icon: 'letter' },
      { name: 'Accept your university offer', icon: 'check' },
      { name: 'Complete the university’s I-20 process', icon: 'files' },
      { name: 'Pay the required SEVIS I-901 fee', icon: 'receipt' },
      { name: 'Complete the DS-160 application', icon: 'browser' },
      { name: 'Follow embassy appointment instructions', icon: 'calendar' },
      { name: 'Attend the visa interview, if required', icon: 'passport' },
    ],
    notes: 'Fees and interview rules change. Send students to travel.state.gov and the US Embassy Dhaka website for the current ones.',
  }),
  slide({
    id: 'visa-terms', label: 'I-20, SEVIS, DS-160', scene: 'visaterms', minutes: 3, stop: 4,
    title: 'Three names to remember',
    terms: [
      { code: 'I-20', name: 'Certificate of Eligibility for Nonimmigrant Student Status', from: 'Your university sends it to you' },
      { code: 'SEVIS', name: 'Student and Exchange Visitor Information System', from: 'You pay the I-901 fee for it' },
      { code: 'DS-160', name: 'Online Nonimmigrant Visa Application', from: 'You fill it in online' },
    ],
    notes: 'Check that the name and date of birth are the same on the I-20, the DS-160 and the passport.',
  }),
  slide({
    id: 'interview', label: 'Visa interview questions', scene: 'interview', minutes: 3, stop: 4,
    title: 'Preparing for your F-1 visa interview',
    mottos: ['Be prepared.', 'Be honest.', 'Be consistent.'],
    questions: [
      'Why did you choose this university?',
      'What program will you study?',
      'How will you finance your education?',
      'What do you understand about your academic program?',
      'How does this education connect with your future plans?',
    ],
    notes: 'Click a question to bring it to the front and let one student answer it in two sentences. No memorised answers.',
  }),
  slide({
    id: 'visa-checklist', label: 'Visa checklist', scene: 'checklist', minutes: 2, stop: 4,
    title: 'Your visa preparation checklist',
    items: ['Valid passport', 'Form I-20', 'DS-160 confirmation', 'SEVIS fee payment evidence', 'Financial documentation', 'University admission information', 'Other documents as required'],
    closing: 'Visa approval is determined by the consular officer. No workshop or individual can guarantee approval.',
    notes: 'Say the last line clearly. Warn students about anyone who sells a guaranteed visa.',
  }),
  slide({
    id: 'roadmap', label: 'Your personal roadmap', scene: 'climb', minutes: 4, stop: 5,
    title: 'What should you do after this workshop?',
    steps: [
      { name: 'Know your profile', text: 'Academic background, interests and budget' },
      { name: 'Research universities', text: 'Create a balanced university shortlist' },
      { name: 'Explore funding', text: 'Identify realistic scholarship opportunities' },
      { name: 'Prepare applications', text: 'Collect documents and prepare essays' },
      { name: 'Apply & compare offers', text: 'Review admission and financial aid packages' },
      { name: 'Prepare for your visa', text: 'Follow official F-1 student visa procedures' },
    ],
    notes: 'Your personal USA admission roadmap. Let students take a photo of this slide.',
  }),
  slide({
    id: 'next-actions', label: 'Your next 3 actions (live)', scene: 'live-actions', minutes: 3, stop: 5,
    title: 'Let’s turn knowledge into action!',
    live: USA_ACTIONS,
    prompts: [
      { icon: 'search', title: 'One thing I need to research' },
      { icon: 'files', title: 'One document I need to prepare' },
      { icon: 'star', title: 'One university or scholarship opportunity I want to explore' },
    ],
    closing: 'Your journey starts with your next step!',
    notes: 'Give students two quiet minutes. Read two or three cards aloud.',
  }),
  slide({
    id: 'questions', label: 'Final Q&A & thank you', scene: 'live-questions', minutes: 12, stop: 5,
    title: 'Your questions. Our discussion.',
    live: USA_QUESTIONS,
    question: 'What would you like to know about studying in the USA?',
    topics: ['University selection', 'Admission requirements', 'Scholarships & financial aid', 'Common App', 'Personal essays', 'F-1 student visa'],
    thanks: 'Thank you for joining!',
    closing: 'One goal. One roadmap. A clearer path to your US education journey.',
    notes: 'Questions with the most votes come first. Click a question when it is answered. Free advising in Bangladesh: EducationUSA centres.',
  }),
];

export const USA_META: FcDeckMeta = {
  slug: 'usa-undergrad-workshop',
  course: 'Undergraduate Study in the USA',
  batch: 'Workshop',
  session: 'Live workshop',
  title: 'Undergraduate Study in the USA',
  date: '',
  exitHref: USA_CLASSROOM_BASE,
  printHref: `${USA_DECK_PATH}/print`,
};

/** The slides to show, without the ones switched off, each with its place on the flight line. */
export function usaDeck(hidden: readonly string[] = []): UsaSlide[] {
  const off = new Set(hidden);
  const kept = USA_SLIDES.filter((s) => !off.has(s.id));
  const slides = kept.length ? kept : USA_SLIDES;

  const perStop = USA_STOPS.map((_, k) => slides.filter((s) => s.stop === k).length);
  const last = USA_STOPS.length - 1;
  const seen = USA_STOPS.map(() => 0);
  let from = 0;
  return slides.map((s) => {
    const i = seen[s.stop]++;
    // The final stop is the end of the line; before it, slides spread between two stops.
    const to = s.stop === last ? last : s.stop + i / Math.max(1, perStop[s.stop]);
    const leg = { from, to };
    from = to;
    return { ...s, leg };
  });
}
