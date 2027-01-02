// src/data/fc-batch01/course.ts
//
// Course-level data shared by every class of Batch 01.
// Schedule source: https://workshop.researchustad.org/research-foundation-course-2026/course-module#schedule
// (the official page marks the schedule as tentative).

import type { FcClassCard, FcSpeaker } from './types';

export const fcCourse = {
  slug: 'fc-batch01',
  title: 'Research Foundation Course',
  year: '2026',
  batch: 'Batch 01',
  tagline:
    'Five live sessions that take you from a research mindset to an AI-assisted research workflow.',
  format: '5 live sessions · one per week',
  day: 'Saturdays',
  time: '8:00 PM (BST)',
  sessionLength: '1.5 – 2 hours',
  platform: 'Zoom',
  audience: 'Undergraduate & MSc students',
  scheduleUrl:
    'https://workshop.researchustad.org/research-foundation-course-2026/course-module#schedule',
  scheduleNote: 'Schedule is tentative and may change.',
};

/* ------------------------------------------------------------------ */
/* Speakers (roles exactly as listed on the course page)               */
/* ------------------------------------------------------------------ */

export const speakers: Record<'anichur' | 'musa' | 'dipanjali' | 'jahidul' | 'arafat' | 'mahir' | 'tashrif' | 'saikat', FcSpeaker> = {
  anichur: {
    name: 'Anichur Rahman',
    role: 'Keynote Speaker',
    designations: [
      'Founder & CEO, Research Ustad',
      'PhD Student, Georgia Southern University, USA',
    ],
    image: '/images/fc-batch01/speakers/anichur-rahman.png',
    highlights: [
      { label: 'Publications', value: '90+', detail: 'Peer-reviewed' },
      { label: 'Citations', value: '5000+', detail: 'h-index 32' },
      {
        label: 'Recognition',
        value: 'Top 2% Scientist',
        detail: 'Elsevier–Stanford list · 2024–2026',
      },
      {
        label: 'Fellowship',
        value: 'Presidential Doctoral Research Fellow',
        detail: 'Georgia Southern University · 2026–27',
      },
    ],
    focus: ['AI', 'Cybersecurity', 'Blockchain', 'Smart healthcare'],
  },
  musa: {
    name: 'Dr. Abu Saleh Musa Miah',
    role: 'Guest Speaker',
    designations: [
      'Advisor, Research Ustad',
      'Global Research Fellow (GLoRE), Universiti Kuala Lumpur (UniKL) (Malaysian Institute of Information Technology)',
      'Former Postdoctoral Fellow, The University of Aizu, Japan',
      'Faculty Member, Department of CSE, University of Rajshahi',
    ],
    // Add a photo at /public/images/fc-batch01/speakers/musa-miah.png
    // and set `image` to show it instead of the monogram.
    image: '/images/fc-batch01/speakers/musa-miah.png',
    highlights: [
      {
        label: 'Current Position',
        value: 'Faculty Member',
        detail: 'Department of Computer Science & Engineering, University of Rajshahi',
      },
      {
        label: 'Previous Position',
        value: 'Postdoctoral Fellow',
        detail: 'The University of Aizu, Japan .',
      },
      {
        label: 'Role at Research Ustad',
        value: 'Advisor',
      },
      {
        label: 'In this course',
        value: 'Guest speaker · Session 01',
        detail: 'Also keynote speaker in Session 03 (Methodology Design & Proposal)',
      },
    ],
    focus: [
      'Gesture & sign-language recognition',
      'Brain–computer interfaces (SSVEP)',
      'Medical image analysis',
    ],
  },
  // Session 02. Roles as listed on the course page; position, B.Sc. and
  // interests from her NITER faculty profile
  // (https://niter.edu.bd/member-profile/dipanjali-kundu); M.Sc. (MIST) as
  // given by Research Ustad.
  dipanjali: {
    name: 'Dipanjali Kundu',
    role: 'Keynote Speaker',
    designations: ['Advisor, Research Ustad', 'Lecturer, Dept. of CSE, NITER'],
    image: '/images/fc-batch01/speakers/dkundu.png',
    highlights: [
      {
        label: 'Current position',
        value: 'Lecturer, Computer Science & Engineering',
        detail: 'National Institute of Textile Engineering and Research (NITER) · since 2020',
      },
      {
        label: 'Education',
        value: 'M.Sc. & B.Sc. in CSE',
        detail:
          'M.Sc.: Military Institute of Science and Technology (MIST) · B.Sc.: Chittagong University of Engineering & Technology (CUET)',
      },
      { label: 'Role at Research Ustad', value: 'Advisor' },
    ],
    focus: ['Internet of Things', 'Machine learning & AI', 'Blockchain', 'Data security', 'Data science'],
  },
  // Session 03. Designation exactly as listed on the course page.
  arafat: {
    name: 'NHM Arafat',
    role: 'Guest Speaker',
    designations: ['Mentor, Research Ustad', 'Ph.D. Candidate, University of Toledo, USA'],
    image: '/images/fc-batch01/speakers/N-H-M-Arafat.png',
    highlights: [
      { label: 'Doctoral study', value: 'Ph.D. Candidate', detail: 'University of Toledo, USA' },
      { label: 'Role at Research Ustad', value: 'Mentor' },
      { label: 'In this course', value: 'Guest speaker · Session 03', detail: 'Methodology design & proposal' },
    ],
  },
  // Session 04 keynote speakers. Course-page wording: “Mr. Mahir and Tashrif,
  // Team Lead, Research Ustad, Research Co-Ordinator”. Other details:
  // Mahir — ResearchGate profile (B.Sc. CSE, NITER, University of Dhaka;
  // interests) and researchustad.org/achievements (100+ citations);
  // Tashrif — alphaXiv profile (M.Sc. student, MIST; interests).
  // Shared paper: arXiv:2503.04783 (2025).
  mahir: {
    name: 'Shahariar Hossain Mahir',
    role: 'Keynote Speaker',
    designations: ['Team Lead, Research Ustad', 'B.Sc. in CSE, NITER (University of Dhaka)'],
    image: '/images/fc-batch01/speakers/mahir.jpg',
    highlights: [
      { label: 'Google Scholar', value: '100+ citations', detail: 'Milestone celebrated by Research Ustad' },
      { label: 'Research', value: '3+ years', detail: 'Computer vision, data science, medical imaging' },
      { label: 'In this course', value: 'Keynote speaker · Session 04', detail: 'AI, ML & experimental research' },
    ],
    focus: ['Machine learning', 'Deep learning', 'Federated learning', 'Explainable AI', 'NLP'],
  },
  tashrif: {
    name: 'Md Tanjum An Tashrif',
    role: 'Keynote Speaker',
    designations: ['Research Co-ordinator, Research Ustad', 'M.Sc. Student, Military Institute of Science and Technology (MIST)'],
    image: '/images/fc-batch01/speakers/tashrif.jpg',
    highlights: [
      { label: 'Current study', value: 'M.Sc. student', detail: 'Military Institute of Science and Technology (MIST)' },
      { label: 'Research', value: 'AI for health & environment', detail: 'Privacy-preserving and explainable models' },
      { label: 'In this course', value: 'Keynote speaker · Session 04', detail: 'AI, ML & experimental research' },
    ],
    focus: ['Explainable AI', 'Federated learning', 'NLP', 'Blockchain'],
  },
  jahidul: {
    name: 'Md. Jahidul Islam',
    role: 'Guest Speaker',
    designations: [
      'Advisor, Research Ustad',
      'Ph.D. Student (Applied Computing), Georgia Southern University, USA',
    ],
    image: '/images/fc-batch01/speakers/jahidul-islam.png',
    highlights: [
      {
        label: 'Doctoral study',
        value: 'Ph.D. in Applied Computing',
        detail: 'Georgia Southern University, USA',
      },
      { label: 'Role at Research Ustad', value: 'Advisor' },
      {
        label: 'In this course',
        value: 'Guest speaker · Session 02',
        detail: 'Also keynote speaker in Session 05 (AI-powered research workflow)',
      },
    ],
  },
  saikat: {
    name: 'Saikat Islam Khan',
    role: 'Guest Speaker',
    designations: ['Advisor, Research Ustad', 'Graduate Research Assistant, Rensselaer Polytechnic Institute, USA'],
    image: '/images/fc-batch01/speakers/saikat.jpg',
    highlights: [
      { label: 'Current position', value: 'Graduate Research Assistant', detail: 'Rensselaer Polytechnic Institute, USA' },
      { label: 'Role at Research Ustad', value: 'Advisor' },
      { label: 'In this course', value: 'Guest speaker · Session 05' },
    ],
  },
};

/* ------------------------------------------------------------------ */
/* The five classes                                                    */
/* ------------------------------------------------------------------ */

export const fcClasses: FcClassCard[] = [
  {
    slug: 'class-01',
    number: 1,
    shortTitle: 'Research Overview',
    title: 'Research Mindset and the Complete Research Journey',
    date: 'Sat, 19 Dec 2026',
    topics: [
      'What research is & why it matters',
      'Types & quality of research',
      'Workflow, ethics & career roadmap',
    ],
    keynote: 'Anichur Rahman',
    guest: 'Dr. Abu Saleh Musa Miah',
    status: 'available',
    href: '/fc-batch01/class-01',
  },
  {
    slug: 'class-02',
    number: 2,
    shortTitle: 'Topic Selection & Literature Review',
    title:
      'Finding a Research Topic and Conducting a Meaningful Literature Review',
    date: 'Sat, 26 Dec 2026',
    topics: [
      'From broad area to feasible topic',
      'Research gaps, questions & hypotheses',
      'Database search & the three-pass method',
    ],
    keynote: 'Dipanjali Kundu',
    guest: 'Md. Jahidul Islam',
    status: 'available',
    href: '/fc-batch01/class-02',
  },
  {
    slug: 'class-03',
    number: 3,
    shortTitle: 'Methodology Design & Proposal',
    title: 'Designing a Research Methodology and Developing a Thesis Proposal',
    date: 'Sat, 2 Jan 2027',
    topics: [
      'Qualitative, quantitative & mixed methods',
      'Sampling, instruments, validity & bias',
      'Writing a thesis proposal',
    ],
    keynote: 'Dr. Abu Saleh Musa Miah',
    guest: 'NHM Arafat',
    status: 'available',
    href: '/fc-batch01/class-03',
  },
  {
    slug: 'class-04',
    number: 4,
    shortTitle: 'AI, ML & Experimental Research',
    title:
      'Introducing AI/ML, Data Science and Data Analytics using Python: Experimental Design',
    date: 'Sat, 9 Jan 2027',
    topics: [
      'AI, ML, DL & cybersecurity research',
      'Datasets, preprocessing & evaluation metrics',
      'Live Python analysis demo',
    ],
    keynote: 'Mahir & Tashrif',
    guest: 'Anichur Rahman',
    status: 'available',
    href: '/fc-batch01/class-04',
  },
  {
    slug: 'class-05',
    number: 5,
    shortTitle: 'AI-Powered Research Workflow',
    title:
      'How to Use Technological Tools and Live Prompt Engineering for Researchers',
    date: 'Sat, 16 Jan 2027',
    topics: [
      'Responsible AI use in research',
      'Literature tools, Overleaf & profiles',
      'Building an AI-assisted workflow',
    ],
    keynote: 'Md. Jahidul Islam',
    guest: 'Saikat Islam Khan',
    status: 'available',
    href: '/fc-batch01/class-05',
  },
];
