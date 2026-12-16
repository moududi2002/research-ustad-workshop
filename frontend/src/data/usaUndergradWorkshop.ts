// frontend/src/data/usaUndergradWorkshop.ts
//
// Content of /undergraduate-study-usa (Workshop: Undergraduate Study in the
// USA). Only this file needs to change when the plan changes.

export const USA_WORKSHOP_PATH = '/undergraduate-study-usa';

export const USA_WORKSHOP = {
  title: 'Undergraduate Study in the USA',
  subtitle: 'From Admission to Scholarship',
  tagline:
    'A practical two-part workshop for HSC students: find the right universities, plan your scholarships, build a strong application and get ready for the F-1 visa.',
  regularPrice: 299,
  price: 149,
  // Registration is not open yet: the button is shown but does nothing.
  registrationOpen: false,
};

export const USA_FACTS = [
  { value: '02', label: 'Live sessions' },
  { value: '4 hrs', label: 'In total' },
  { value: 'Live', label: 'Demonstrations' },
  { value: 'Q&A', label: 'After each part' },
];

export interface ModuleGroup {
  title: string;
  points: string[];
}

export interface WorkshopPart {
  number: string;
  label: string;
  title: string;
  duration: string;
  goal: string;
  groups: ModuleGroup[];
}

export const USA_PARTS: WorkshopPart[] = [
  {
    number: '01',
    label: 'Foundation & Preparation',
    title: 'Understanding the US Education System & Admission Opportunities',
    duration: '1.5 – 2 hours',
    goal: 'Everything you need to know before you start: how US colleges work, what they ask for, where to apply and how funding works.',
    groups: [
      {
        title: 'Why study in the USA?',
        points: [
          'What a US undergraduate degree gives you',
          'Public vs private universities',
          'What a liberal arts college is',
          'Majors, minors, credits and general education',
        ],
      },
      {
        title: 'Admission requirements',
        points: [
          'Eligibility for HSC students',
          'SSC and HSC academic requirements',
          'GPA and academic transcripts',
          'SAT / ACT: when needed and when test-optional',
          'IELTS, TOEFL and Duolingo English Test',
          'Extracurricular activities and leadership',
        ],
      },
      {
        title: 'Finding the right university',
        points: [
          'A step-by-step university search',
          'Rankings vs real admission chances',
          'Building a Reach, Match and Safety list',
          'Finding universities that welcome international students',
        ],
      },
      {
        title: 'Understanding scholarships',
        points: [
          'Merit-based scholarships',
          'Need-based financial aid',
          'Full tuition vs full-ride scholarships',
          'Financial aid for international students',
          'Which universities offer what kind of funding',
        ],
      },
      {
        title: 'Planning your application',
        points: [
          'When to start preparing',
          'A month-by-month application timeline',
          'Early Action, Early Decision and Regular Decision',
          'Application deadlines',
        ],
      },
    ],
  },
  {
    number: '02',
    label: 'Practical Application',
    title: 'Application Process, Scholarships & Student Visa',
    duration: '2 hours',
    goal: 'Hands-on: how to actually apply, prepare every document, ask for aid and move from the offer letter to the F-1 visa.',
    groups: [
      {
        title: 'Application platforms',
        points: [
          'Common App: a guided walkthrough',
          'Coalition Application',
          'Applying directly to a university',
          'Application fee waivers',
          'Using university application portals',
        ],
      },
      {
        title: 'Application documents',
        points: [
          'Academic transcripts',
          'Statement of purpose / personal essay',
          'The Common App personal statement',
          'Letters of recommendation',
          'Extracurricular activities list',
          'CV / resume',
          'Financial documents',
        ],
      },
      {
        title: 'Writing a strong application',
        points: [
          'How to write a personal essay that stands out',
          'Presenting your extracurricular activities',
          'Why leadership and volunteering matter',
          'Getting strong recommendation letters',
          'Common mistakes to avoid',
        ],
      },
      {
        title: 'Scholarship & financial aid application',
        points: [
          'The CSS Profile',
          'FAFSA: who can use it and its limits',
          'University financial aid forms',
          'Scholarship applications',
          'Reading a financial aid package',
          'Using a Net Price Calculator',
        ],
      },
      {
        title: 'After getting admission',
        points: [
          'Comparing admission offers',
          'The I-20 document',
          'SEVIS fee',
          'DS-160 form',
          'F-1 student visa interview',
          'Visa preparation and common mistakes',
          'Pre-departure preparation',
        ],
      },
    ],
  },
];

export const USA_DEMOS = [
  { title: 'University search', text: 'Find 3–5 universities that fit your profile, live.' },
  { title: 'Scholarship search', text: 'Look for full-tuition and full-ride opportunities together.' },
  { title: 'Common App', text: 'Walk through a real application form, section by section.' },
  { title: 'Essay writing', text: 'Take apart a strong personal essay: what makes it work.' },
  { title: 'Financial aid', text: 'Read a financial aid package and see what you really pay.' },
  { title: 'Visa', text: 'An introduction to DS-160 and the F-1 visa process.' },
];

export const USA_AUDIENCE = [
  'HSC 2025–2027 students',
  'Students who have just finished HSC',
  'Gap-year students',
  'Anyone planning a Bachelor’s degree in the USA',
];

export const USA_TAKEAWAYS = [
  { title: 'USA admission roadmap', text: 'A clear month-by-month plan from today to your visa.' },
  { title: 'Search resources', text: 'Curated university and scholarship search tools.' },
  { title: 'Application checklist', text: 'Every document and step, so nothing is missed.' },
  { title: 'Participation certificate', text: 'A Research Ustad workshop certificate.' },
];

export const USA_FAQ = [
  {
    q: 'Can an international student get a full scholarship for a US bachelor’s?',
    a: 'Yes, but these places are limited and very competitive. In the workshop we show where full funding is realistic, and also how to plan for your family’s possible contribution and other costs.',
  },
  {
    q: 'Do I need SAT scores?',
    a: 'Many universities are test-optional, but some require or strongly prefer SAT/ACT, especially for scholarships. Part 01 explains how to decide for each university on your list.',
  },
  {
    q: 'I am in HSC first year. Is it too early?',
    a: 'No, it is the best time. Most of the work (tests, activities, essays) takes 12–18 months, and starting early opens more scholarship options.',
  },
  {
    q: 'Will the sessions be recorded?',
    a: 'Details about recordings and resources will be shared when registration opens.',
  },
];
