// frontend/src/data/usaUndergradWorkshop.ts
//
// Content of /undergraduate-study-usa (Workshop: Undergraduate Study in the
// USA). Only this file needs to change when the plan changes.

export const USA_WORKSHOP_PATH = '/undergraduate-study-usa';

export const USA_WORKSHOP = {
  title: 'Undergraduate Study in the USA',
  subtitle: 'From Admission to Scholarship',
  tagline:
    'A practical 2-hour workshop for students planning to pursue an undergraduate degree in the USA. Learn how to find the right universities, explore scholarship opportunities, prepare your applications, and understand the F-1 student visa process.',
  regularPrice: 299,
  price: 149,
};

export const USA_FACTS = [
  { value: '1', label: 'Live session' },
  { value: '2 hours', label: 'Workshop' },
  { value: '30 min', label: 'Live Q&A' },
  { value: '6', label: 'Modules' },
];

export interface WorkshopModule {
  number: string;
  title: string;
  /** Short name used on the route map. */
  stop: string;
  topics: string[];
}

export const USA_MODULES: WorkshopModule[] = [
  {
    number: '01',
    title: 'Understanding US Undergraduate Education',
    stop: 'US education',
    topics: [
      'US Education System',
      'Why Study in the USA?',
      'Types of Universities and Colleges',
      'Undergraduate Admission Overview',
      'Opportunities for HSC Students',
    ],
  },
  {
    number: '02',
    title: 'Admission Requirements & University Selection',
    stop: 'Requirements',
    topics: [
      'Academic Requirements for HSC Students',
      'IELTS/TOEFL Requirements',
      'SAT/ACT: Required or Optional?',
      'Finding Suitable Universities',
      'University Selection Strategy',
      'Application Deadlines',
    ],
  },
  {
    number: '03',
    title: 'Scholarships & Financial Aid',
    stop: 'Scholarships',
    topics: [
      'Full vs Partial Scholarships',
      'Merit-Based Scholarships',
      'Need-Based Financial Aid',
      'Finding Scholarship Opportunities',
      'Tuition Fees & Living Expenses',
      'Family Contribution and Financial Planning',
    ],
  },
  {
    number: '04',
    title: 'Application Process & Common App',
    stop: 'Common App',
    topics: [
      'Step-by-Step Application Process',
      'Common App Walkthrough',
      'Completing Application Sections',
      'Transcripts & Recommendation Letters',
      'Personal Statement & Essay Basics',
      'Application Fees & Fee Waivers',
    ],
  },
  {
    number: '05',
    title: 'Admission Decision & F-1 Student Visa',
    stop: 'F-1 visa',
    topics: [
      'Understanding Admission Offers',
      'Comparing Financial Aid Packages',
      'I-20 and SEVIS Overview',
      'DS-160 Application Overview',
      'F-1 Visa Interview Preparation',
    ],
  },
  {
    number: '06',
    title: 'Final Roadmap & Live Q&A',
    stop: 'Final Q&A',
    topics: [
      'Student Next Steps',
      'Important Resources',
      'Common Application Mistakes',
      'Final Action Plan',
      'Live Questions & Answers',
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
  'HSC 2026–2027 students',
  'Students planning to transfer credit to US universities',
  'Recently graduated HSC students',
  'Students planning a US Bachelor’s degree',
];

/** Shown on the workshop page and on the "Meet Your Instructor" slide. */
export const USA_INSTRUCTOR = {
  name: 'Airin Afroj Aishi',
  photo: '/images/usa-workshop/airin-afroj-aishi.jpg',
  study: 'Undergraduate Student',
  department: 'Dept. of Information Technology',
  university: 'Georgia Southern University, USA',
  role: 'Language & Higher Study Coordinator',
  organisation: 'Research Ustad',
  interests: ['Cyber Security', 'Artificial Intelligence'],
  /** From the Research Ustad profile, December 2026. */
  facts: [
    { value: '6', label: 'Publications' },
    { value: '411', label: 'Citations' },
  ],
  links: {
    profile: 'https://researchustad.org/team-members/6973457c9bf3269a4c434ae4',
    scholar: 'https://scholar.google.com/citations?user=ZnB4YK0AAAAJ&hl=en',
    linkedin: 'https://www.linkedin.com/in/airin-afroj/',
  },
};

/** Georgia Southern University; `source` is the photo's page with its licence. */
export const USA_CAMPUS = {
  src: '/images/usa-workshop/georgia-southern-it-building.jpg',
  alt: 'The curved brick College of Information Technology building at Georgia Southern University',
  caption: 'Information Technology building, Georgia Southern University',
  credit: 'Photo: Richard Chambers, Wikimedia Commons (public domain)',
  source:
    'https://commons.wikimedia.org/wiki/File:GeorgiaSouthernUniversityCollegeOfInformationTechnologySummer2008.jpg',
};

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
    a: 'Many universities are test-optional, but some require or strongly prefer SAT/ACT, especially for scholarships. Module 02 explains how to decide for each university on your list.',
  },
  {
    q: 'I am in HSC first year. Is it too early?',
    a: 'No, it is the best time. Most of the work (tests, activities, essays) takes 12–18 months, and starting early opens more scholarship options.',
  },
  {
    q: 'Will the session be recorded?',
    a: 'Details about recordings and resources will be shared in your student portal.',
  },
];
