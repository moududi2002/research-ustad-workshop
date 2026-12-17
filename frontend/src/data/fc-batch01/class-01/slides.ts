// src/data/fc-batch01/class-01/slides.ts
//
// Research Foundation Course — Batch 01 · Session 01
// "Research Mindset and the Complete Research Journey"
//
// Every number on these slides comes from the source cited on the same
// slide; the full list is on the final "References" slide.

import type { FcDeckMeta, FcSlide } from '../types';
import { fcCourse, speakers } from '../course';
import { class01Icebreaker } from './icebreaker';
import { CLASS01_ACTIVITY1, CLASS01_ACTIVITY2, CLASS01_ACTIVITY3 } from './activities';

export const class01Meta: FcDeckMeta = {
  slug: 'class-01',
  course: `${fcCourse.title} ${fcCourse.year}`,
  batch: fcCourse.batch,
  session: 'Session 01',
  title: 'Research Mindset and the Complete Research Journey',
  date: 'Saturday, 19 December 2026',
  exitHref: '/fc-batch01',
  printHref: '/fc-batch01/class-01/print',
};

const SRC = {
  frascati: {
    label: 'OECD, Frascati Manual 2015',
    url: 'https://doi.org/10.1787/9789264239012-en',
  },
  nsb2023: {
    label: 'NSB/NCSES, Publications Output (NSB-2023-33)',
    url: 'https://ncses.nsf.gov/pubs/nsb202333',
  },
  nsb2025: {
    label: 'NSB/NCSES, Science & Engineering Indicators 2025 (NSB-2025-7)',
    url: 'https://ncses.nsf.gov/pubs/nsb20257',
  },
  nalin1968: {
    label: 'Nalin et al., The Lancet (1968)',
    url: 'https://doi.org/10.1016/S0140-6736(68)90591-6',
  },
  who2001: {
    label: 'Fontaine & Newton, Bull. WHO (2001)',
    url: 'https://scielosp.org/article/bwho/2001.v79n5/471-472',
  },
  icddrb: {
    label: 'icddr,b — greatest scientific discoveries',
    url: 'https://www.icddrb.org/news-and-events/features?id=33',
  },
  hulley: {
    label: 'Hulley et al., Designing Clinical Research (2007)',
  },
  fanelli: {
    label: 'Fanelli, PLoS ONE (2009)',
    url: 'https://doi.org/10.1371/journal.pone.0005738',
  },
  nature2023: {
    label: 'Van Noorden, Nature (2023)',
    url: 'https://doi.org/10.1038/d41586-023-03974-8',
  },
  walters: {
    label: 'Walters & Wilder, Scientific Reports (2023)',
    url: 'https://doi.org/10.1038/s41598-023-41032-5',
  },
  cope: {
    label: 'COPE position statement: Authorship and AI tools (2023)',
    url: 'https://publicationethics.org/cope-position-statements/ai-author',
  },
  keshav: {
    label: 'Keshav, ACM SIGCOMM CCR (2007)',
    url: 'https://doi.org/10.1145/1273445.1273458',
  },
};

export const class01Slides: FcSlide[] = [
  /* ================================================================ */
  /* 1 — Introduction                                                 */
  /* ================================================================ */
  {
    id: 'cover',
    kind: 'cover',
    label: 'Introduction',
    course: `${fcCourse.title} ${fcCourse.year}`,
    batch: fcCourse.batch,
    session: 'Session 01 · Research Overview',
    title: 'Research Mindset and the Complete Research Journey',
    subtitle:
      'Research begins with curiosity, grows through critical thinking, and creates impact through discovery.',
    date: 'Saturday, 19 December 2026',
    time: '8:00 PM (BST)',
    speakers: [speakers.anichur.name, speakers.musa.name],
    background:
      'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1920&q=80',
    notes:
      'Welcome everyone. Today is the first of five sessions. By the end of today every participant should leave with one research interest and one preliminary research goal (Activity 3).',
  },

  /* ================================================================ */
  /* 2 — Teachers                                                     */
  /* ================================================================ */
  {
    id: 'speakers',
    kind: 'speakers',
    label: 'Meet your speakers',
    eyebrow: 'Your speakers today',
    title: 'Meet the people guiding Session 01',
    speakers: [speakers.anichur, speakers.musa],
    notes:
      'Introduce both speakers using only the roles listed on the official course page. Invite them to add a personal line about how they started research.',
  },

  /* ================================================================ */
  /* 3 — Learning outcomes (the 9 module topics)                      */
  /* ================================================================ */
  {
    id: 'outcomes',
    kind: 'outcomes',
    label: 'Learning outcomes',
    eyebrow: 'Learning outcomes',
    title: 'By the end of today, you will be able to…',
    intro: 'Nine topics from the course module, one clear outcome each.',
    outcomes: [
      {
        title: 'What is Research?',
        detail: 'Define research and tell it apart from searching for information.',
        icon: 'search',
      },
      {
        title: 'Why Research Matters',
        detail: 'Explain its academic, professional and social value.',
        icon: 'globe',
      },
      {
        title: 'Basic Types of Research',
        detail: 'Classify research by approach, purpose, paper type and format.',
        icon: 'layers',
      },
      {
        title: 'High-Quality Research',
        detail: 'Judge quality — and test a question with FINER.',
        icon: 'award',
      },
      {
        title: 'Complete Research Workflow',
        detail: 'Walk through the nine stages from idea to publication.',
        icon: 'repeat',
      },
      {
        title: 'Ethics & Academic Integrity',
        detail: 'Avoid plagiarism, fabrication, falsification and AI misuse.',
        icon: 'shield',
      },
      {
        title: 'Challenges & Beginner Mistakes',
        detail: 'Spot common traps early and know the fix for each.',
        icon: 'alert',
      },
      {
        title: 'Opportunities for Students',
        detail: 'Find research routes for undergraduate and Master’s students.',
        icon: 'briefcase',
      },
      {
        title: 'Personal Research Roadmap',
        detail: 'Plan your path from beginner to research leader.',
        icon: 'map',
      },
    ],
    footer: '3 interactive activities · Discussion & Q&A at the end',
    notes:
      'Point out that every topic here maps to the official course module. Mention the three activities so people stay engaged.',
  },

  /* ================================================================ */
  /* Ice-breaker (live responses)                                     */
  /* ================================================================ */
  class01Icebreaker,

  /* ================================================================ */
  /* PART 01 — Understanding research                                 */
  /* ================================================================ */
  {
    id: 'part-1',
    kind: 'section',
    label: 'Part 01',
    part: 'Part 01',
    title: 'Understanding Research',
    subtitle: 'What it is, why it matters, and the many forms it takes.',
    topics: ['What is research?', 'Why research matters', 'Types of research'],
    illustration: 'curiosity',
  },
  {
    id: 'what-is-research',
    kind: 'definition',
    label: 'What is research?',
    eyebrow: 'Topic 01 · What is research?',
    title: 'Research is a systematic way of creating new knowledge',
    definition:
      'Research is the systematic process of investigating questions, solving problems, and generating new knowledge or understanding.',
    officialDefinition: {
      text: 'creative and systematic work undertaken in order to increase the stock of knowledge',
      source: SRC.frascati,
    },
    components: [
      { title: 'Curiosity', detail: 'An interest in understanding something', icon: 'spark' },
      { title: 'Problem', detail: 'A specific problem or question', icon: 'target' },
      { title: 'Investigation', detail: 'Explore existing knowledge & evidence', icon: 'search' },
      { title: 'Analysis', detail: 'Examine and interpret information', icon: 'chart' },
      { title: 'Discovery', detail: 'New knowledge, explanations or solutions', icon: 'bulb' },
    ],
    criteria: ['Novel', 'Creative', 'Uncertain', 'Systematic', 'Transferable / reproducible'],
    notes:
      'The OECD Frascati Manual (used by governments worldwide to measure R&D) says an activity counts as R&D only if it meets all five criteria shown at the bottom.',
  },
  {
    id: 'search-vs-research',
    kind: 'compare',
    label: 'Search vs research',
    eyebrow: 'Topic 01 · What is research?',
    title: 'Looking something up is not the same as researching it',
    left: {
      heading: 'General information search',
      text: 'Finding information that already exists.',
      example: 'How does Artificial Intelligence work?',
      icon: 'search',
    },
    right: {
      heading: 'Research',
      text: 'Systematically investigating a question to generate new knowledge or solve a problem.',
      example:
        'Can Explainable AI improve the reliability of automated brain tumor classification?',
      icon: 'flask',
    },
    takeaway:
      'A research question has no answer you can simply look up — you have to design a way to find it.',
  },
  {
    id: 'activity-1',
    kind: 'activity-sort',
    label: 'Activity 1',
    activity: 1,
    live: CLASS01_ACTIVITY1,
    title: 'Search or Research?',
    instruction:
      'Scan the QR and answer all six on your phone. Then we reveal the answers one by one.',
    minutes: 5,
   
    items: [
      {
        text: 'What is the capital of Japan?',
        answer: 'search',
        why: 'This is a factual question with a fixed answer that can be found quickly from existing sources.',
      },
      {
        text: 'Does listening to music while studying help students remember information better?',
        answer: 'research',
        why: 'This requires systematic investigation and evidence to understand whether music affects memory.',
      },
      {
        text: 'How many days are there in a leap year?',
        answer: 'search',
        why: 'This is a straightforward factual question with a definite answer.',
      },
      {
        text: 'Does regular exercise improve sleep quality?',
        answer: 'research',
        why: 'This requires collecting and analyzing evidence to understand the relationship between exercise and sleep.',
      },
      {
        text: 'Who wrote Romeo and Juliet?',
        answer: 'search',
        why: 'The author is a well-established historical fact that can be found in existing sources.',
      },
      {
        text: 'Why do some people learn a new skill faster than others?',
        answer: 'research',
        why: 'This requires investigating different factors and analyzing evidence to explain the differences.',
      },
    ],

    notes:
      'Keep it fast. Ask one or two participants to justify an “R” answer — what would they need to collect?',
  },
  {
    id: 'why-research',
    kind: 'pillars',
    label: 'Why research matters',
    eyebrow: 'Topic 02 · Why research matters',
    title: 'Research builds you — and the world around you',
    subtitle: 'Academic, professional and social importance',
    pillars: [
      {
        title: 'Academic development',
        icon: 'book',
        points: [
          'Critical & analytical thinking',
          'Understand existing theories',
          'Stronger academic profile',
          'Preparation for MSc & PhD',
        ],
      },
      {
        title: 'Professional development',
        icon: 'briefcase',
        points: [
          'Better problem-solving',
          'Technical & analytical expertise',
          'Professional credibility',
          'New career opportunities',
        ],
      },
      {
        title: 'Innovation & discovery',
        icon: 'bulb',
        points: [
          'New technologies',
          'Improved existing systems',
          'New solutions',
          'Scientific advancement',
        ],
      },
      {
        title: 'Social impact',
        icon: 'heart',
        points: [
          'Solve real-world problems',
          'Better healthcare & education',
          'Evidence-based decisions',
          'Sustainable development',
        ],
      },
    ],
    keyMessage:
      'Research is not only about publishing papers; it is about creating meaningful knowledge and solving real problems.',
  },
  {
    id: 'ors-case',
    kind: 'case-study',
    label: 'Case study: ORS',
    eyebrow: 'Topic 02 · Research with real impact',
    title: 'A Dhaka laboratory, salt, sugar and water',
    subtitle:
      'Oral rehydration therapy (ORT), using oral rehydration solution (ORS), was developed in the late 1960s at the Cholera Research Laboratory in Dhaka — today’s icddr,b — and, in parallel, in Calcutta.',
    timeline: [
      {
        year: '1968',
        text: 'Clinical study in Dhaka shows an oral water–sugar–salt solution can rehydrate cholera patients (published in The Lancet).',
      },
      {
        year: '1971',
        text: 'Historical reports from Liberation War refugee camps described approximately 3% case-fatality in camps using ORS, compared with 20–30% in settings relying on IV fluids alone. These figures come from historical reports, not a controlled experiment.',
      },
      {
        year: '1978',
        text: 'The Lancet calls the therapy potentially the most important medical advance of the century.',
      },
    ],
    stats: [
      {
        value: '~30% vs ~3%',
        label: 'Historical reports of cholera case-fatality in refugee settings and ORT-treated patients in 1971. These figures are not from a controlled comparison.',
      },
      { value: '70 million+', label: 'Children possibly saved, 1982–2019 (icddr,b estimate)' },
    ],
    quote: {
      text: 'potentially the most important medical advance of this century',
      source: 'The Lancet, 1978',
    },
    lesson:
      'A simple, well-tested idea — built on careful research — changed global health.',
    sources: [SRC.nalin1968, SRC.who2001, SRC.icddrb],
    notes:
      'Good place to make research feel close to home. The 70 million figure is icddr,b’s own estimate (“could be more than”), so present it as an estimate.',
  },
  {
    id: 'global-output',
    kind: 'stat-chart',
    label: 'Global research output',
    eyebrow: 'Topic 02 · Research in numbers',
    title: 'Research is a fast-growing global conversation',
    subtitle: 'Worldwide science & engineering articles per year (millions, Scopus)',
    chart: {
      data: [
        { name: '2010', value: 2.0 },
        { name: '2014', value: 2.2 },
        { name: '2022', value: 3.3 },
        { name: '2023', value: 3.3 },
      ],
      unit: 'million articles',
      caption:
        '2010 & 2022 from NSB-2023-33; 2014 & 2023 from NSB-2025-7. The two editions use slightly different filters.',
      highlightLast: true,
    },
    highlights: [
      { value: '3.3M', label: 'S&E articles published worldwide in 2023' },
      { value: '4', label: 'Countries with 100,000+ articles each in 2023 — China, USA, India, Germany' },
      { value: '50%+', label: 'Share of 2023 world output from those four countries' },
    ],
    insight:
      'Millions of papers a year means you must learn to search, read and judge sources well — that is what Session 02 covers.',
    sources: [SRC.nsb2023, SRC.nsb2025],
  },
  {
    id: 'types',
    kind: 'taxonomy',
    label: 'Types of research',
    eyebrow: 'Topic 03 · Basic types of research',
    title: 'Four different ways to classify research',
    groups: [
      {
        title: 'Approach',
        question: 'What kind of data?',
        icon: 'chart',
        items: [
          { name: 'Quantitative', detail: 'Numbers & statistics' },
          { name: 'Qualitative', detail: 'Experiences, opinions, observations' },
          { name: 'Mixed methods', detail: 'Both combined' },
        ],
      },
      {
        title: 'Purpose & Study Design',
        question: 'Why is it done, and how is the study conducted?',
        icon: 'target',
        items: [
          { name: 'Basic', detail: 'New knowledge & theory' },
          { name: 'Applied', detail: 'Practical problems' },
          { name: 'Experimental', detail: 'Controlled experiments' },
          { name: 'Exploratory', detail: 'New, less-understood topics' },
        ],
      },
      {
        title: 'Paper category',
        question: 'What does the paper contribute?',
        icon: 'edit',
        items: [
          { name: 'Technical paper' },
          { name: 'Survey paper' },
          { name: 'Review paper' },
          { name: 'Conceptual / perspective' },
          { name: 'Short communication' },
        ],
      },
      {
        title: 'Publication format',
        question: 'Where does it appear?',
        icon: 'send',
        items: [
          { name: 'Journal article' },
          { name: 'Conference paper' },
          { name: 'Book chapter' },
          { name: 'Poster presentation' },
        ],
      },
    ],
    note:
      'These are different lenses, not the same list. One study can be quantitative (approach), applied (purpose), a technical paper (category) published as a conference paper (format).',
  },

  /* ================================================================ */
  /* PART 02 — Doing research well                                    */
  /* ================================================================ */
  {
    id: 'part-2',
    kind: 'section',
    label: 'Part 02',
    part: 'Part 02',
    title: 'Doing Research Well',
    subtitle: 'Quality, the full workflow, and the ethics that hold it together.',
    topics: ['Characteristics of quality', 'The complete workflow', 'Ethics & integrity'],
    illustration: 'compass',
  },
  {
    id: 'quality',
    kind: 'quality',
    label: 'High-quality research',
    eyebrow: 'Topic 04 · Characteristics of high-quality research',
    title: 'What makes research high quality?',
    traits: [
      { title: 'Originality', detail: 'New ideas, findings or insights', icon: 'star' },
      { title: 'Relevance', detail: 'Addresses an important problem', icon: 'target' },
      { title: 'Clear objectives', detail: 'Well-defined questions & aims', icon: 'flag' },
      { title: 'Scientific method', detail: 'Appropriate, systematic methods', icon: 'flask' },
      { title: 'Reliability', detail: 'Trustworthy, consistent findings', icon: 'check' },
      { title: 'Validity', detail: 'Measures what it intends to', icon: 'eye' },
      { title: 'Reproducibility', detail: 'Enough detail for others to repeat', icon: 'repeat' },
      { title: 'Ethical integrity', detail: 'Honesty & transparency', icon: 'shield' },
    ],
    keyMessage:
      'Good research is not simply about producing results; it is about producing reliable, meaningful, and ethically responsible results.',
  },
  {
    id: 'finer',
    kind: 'finer',
    label: 'The FINER framework',
    eyebrow: 'Topic 04 · Testing a research question',
    title: 'Is your question worth answering? Run it through FINER',
    subtitle:
      'A checklist proposed by Hulley and colleagues in Designing Clinical Research — now used across many fields.',
    criteria: [
      { letter: 'F', word: 'Feasible', asks: 'Enough data, skills, time and money? Manageable in scope?' },
      { letter: 'I', word: 'Interesting', asks: 'Does the answer intrigue you, your peers and the community?' },
      { letter: 'N', word: 'Novel', asks: 'Does it confirm, refute or extend earlier findings — or give new ones?' },
      { letter: 'E', word: 'Ethical', asks: 'Could an ethics review board approve it?' },
      { letter: 'R', word: 'Relevant', asks: 'Does it matter for knowledge, practice, policy or future research?' },
    ],
    source: SRC.hulley,
  },
  {
    id: 'activity-2',
    kind: 'activity-finer',
    label: 'Activity 2',
    activity: 2,
    live: CLASS01_ACTIVITY2,
    title: 'FINER Check',
    instruction:
      'Scan the QR and mark every FINER letter Yes, No or Unsure. Then we reveal the verdict and why.',
    minutes: 7,
    candidates: [
      {
        question: 'How does AI affect the world?',
        scores: { F: false, I: true, N: false, E: true, R: true },
        verdict:
          'Far too broad to be feasible and not novel as stated. Narrow it: which AI, which effect, on whom, measured how?',
      },
      {
        question:
          'Can Explainable AI improve the reliability of automated brain tumor classification from MRI?',
        scores: { F: true, I: true, N: true, E: true, R: true },
          conditional: ['F', 'N', 'E'],
          verdict:
            'Promising, but not yet fully validated. Feasibility depends on dataset availability and resources. Novelty requires a proper literature review to establish the research gap. Ethical and data-use requirements must also be verified.',
      },
      {
        question:
          'Can students’ private chat messages, collected without their consent, predict who will fail an exam?',
        scores: { F: true, I: true, N: true, E: false, R: true },
        verdict:
          'Fails E. A redesigned study requires informed consent, appropriate ethics approval where required, privacy protection and secure data handling.',
      },
    ],
    notes:
      'Let groups argue! There is room for debate on I and N. The point is the conversation, not a perfect score.',
  },
  {
    id: 'workflow',
    kind: 'workflow',
    label: 'Research workflow',
    eyebrow: 'Topic 05 · The complete research workflow',
    title: 'From research idea to publication',
    subtitle: 'The research lifecycle in nine steps',
    steps: [
      { title: 'Research interest', detail: 'Choose a field that interests you', icon: 'spark' },
      { title: 'Research problem', detail: 'Find a meaningful, unanswered question', icon: 'target' },
      { title: 'Literature review', detail: 'Study prior work, find the gaps', icon: 'book' },
      { title: 'Research questions', detail: 'Questions, objectives, hypotheses', icon: 'flag' },
      { title: 'Methodology', detail: 'Methods, data sources, study design, and ethics approval (where required)', icon: 'compass' },
      { title: 'Data / experiment', detail: 'Collect data or run experiments', icon: 'database' },
      { title: 'Data analysis', detail: 'Analyse, interpret, evaluate', icon: 'chart' },
      { title: 'Write the paper', detail: 'Manuscript with proper references', icon: 'edit' },
      { title: 'Publish & share', detail: 'Submit, peer review, revise, share', icon: 'send' },
    ],
    note:
      'Research is not always linear — new evidence often sends you back to an earlier stage.',
  },
  {
    id: 'video',
    kind: 'video',
    label: 'Short video',
    eyebrow: 'Watch · about 1 minute',
    title: 'How science tests an idea',
    subtitle:
      'Physicist Richard Feynman explains the heart of the scientific method in a famous 1964 lecture: guess, compute the consequences, compare with experiment.',
    youtubeId: 'EYPapE-3FRw',
    credit: '“Feynman on Scientific Method.” YouTube. Excerpt from Richard Feynman’s 1964 lecture.',
    discuss: [
      'Which step of our 9-step workflow is Feynman describing?',
      'Why does one disagreeing experiment matter more than many agreeing ones?',
    ],
    notes:
      'If the embed is blocked on the venue network, use the “Watch on YouTube” button.',
  },
  {
    id: 'ethics',
    kind: 'ethics',
    label: 'Research ethics',
    eyebrow: 'Topic 06 · Research ethics & academic integrity',
    title: 'Integrity is not optional',
    misconduct: [
      { title: 'Plagiarism', detail: 'Using others’ ideas, words or work without credit' },
      { title: 'Fabrication', detail: 'Inventing data or results that never existed' },
      { title: 'Falsification', detail: 'Manipulating or changing data or results dishonestly' },
    ],
    practices: [
      { title: 'Proper citation', detail: 'Credit original authors', icon: 'link' },
      { title: 'Fair authorship', detail: 'Based on real contribution', icon: 'users' },
      { title: 'Privacy & consent', detail: 'Protect participants', icon: 'lock' },
    ],
    stats: [
      { value: '1.97%', label: 'of scientists admitted fabricating or falsifying data at least once (pooled surveys)' },
      { value: '33.7%', label: 'highest rate of other questionable research practices admitted in the surveys' },
      { value: '10,000+', label: 'papers retracted in 2023 — a record year' },
    ],
    sources: [SRC.fanelli, SRC.nature2023],
    notes:
      'Fanelli (2009) pooled 18 surveys; the author notes these are likely conservative estimates. The 2023 retraction record was driven largely by one publisher’s mass retractions.',
  },
  {
    id: 'ai-use',
    kind: 'ai-use',
    label: 'Responsible AI',
    eyebrow: 'Topic 06 · Responsible use of AI in research',
    title: 'AI can assist — but you stay responsible',
    dos: [
      'Use AI as an assistant, not a replacement for your thinking',
      'Verify every AI-generated fact and reference',
      'Follow your institution’s and journal’s AI disclosure policy',
      'Take full responsibility for content, analysis and conclusions',
    ],
    donts: [
      'Never cite a reference you have not opened yourself',
      'Never list an AI tool as an author — COPE says it cannot be one',
    ],
    study: {
      title: 'Fabricated references in AI-written literature reviews',
      bars: [
        { name: 'GPT-3.5', value: 55 },
        { name: 'GPT-4', value: 18 },
      ],
      caption:
        '636 citations from 84 short reviews on 42 topics. Findings from a 2023 study; not representative of all current AI models.',
    },
    keyMessage: 'AI can assist your research, but it cannot replace your academic responsibility.',
    sources: [SRC.walters, SRC.cope],
  },

  /* ================================================================ */
  /* PART 03 — Growing as a researcher                                */
  /* ================================================================ */
  {
    id: 'part-3',
    kind: 'section',
    label: 'Part 03',
    part: 'Part 03',
    title: 'Growing as a Researcher',
    subtitle: 'Challenges, opportunities, and a roadmap you can start today.',
    topics: ['Challenges & mistakes', 'Opportunities for students', 'Your research roadmap'],
    illustration: 'path',
  },
  {
    id: 'challenges',
    kind: 'challenges',
    label: 'Common challenges',
    eyebrow: 'Topic 07 · Common challenges of beginner researchers',
    title: 'Every challenge has a practical next step',
    items: [
      { challenge: 'Difficulty selecting a topic', solution: 'Explore your interests and read existing papers', icon: 'compass' },
      { challenge: 'Lack of research knowledge', solution: 'Learn fundamentals and basic methodologies', icon: 'book' },
      { challenge: 'Finding research gaps', solution: 'Do a structured literature review', icon: 'search' },
      { challenge: 'Poor paper-reading skills', solution: 'Use the Three-Pass Method', icon: 'eye' },
      { challenge: 'Limited technical skills', solution: 'Learn the tools & software of your field', icon: 'cpu' },
      { challenge: 'Poor time management', solution: 'Make a realistic plan and timeline', icon: 'clock' },
      { challenge: 'Fear of rejection', solution: 'Accept feedback, improve, resubmit', icon: 'repeat' },
      { challenge: 'Citation mistakes', solution: 'Learn citation styles; use a reference manager', icon: 'link' },
    ],
  },
  {
    id: 'three-pass',
    kind: 'three-pass',
    label: 'Three-pass method',
    eyebrow: 'Topic 07 · A skill worth learning first',
    title: 'Read papers in three passes, not one',
    subtitle: 'S. Keshav’s widely used method for reading research papers efficiently',
    passes: [
      {
        name: 'First pass',
        time: '5–10 min',
        goal: 'Bird’s-eye view',
        steps: ['Title, abstract, introduction', 'Section headings only', 'Conclusions', 'Glance at references'],
      },
      {
        name: 'Second pass',
        time: 'Up to 1 hour',
        goal: 'Grasp the content',
        steps: ['Read with care, skip proofs', 'Study figures & graphs', 'Note key points', 'Mark unread references'],
      },
      {
        name: 'Third pass',
        time: 'Several hours',
        goal: 'Deep understanding',
        steps: ['Virtually re-create the work', 'Challenge every assumption', 'Find hidden flaws', 'Note ideas for future work'],
      },
    ],
    fiveCs: ['Category', 'Context', 'Correctness', 'Contributions', 'Clarity'],
    source: SRC.keshav,
  },
  {
    id: 'mistakes',
    kind: 'mistakes',
    label: 'Beginner mistakes',
    eyebrow: 'Topic 07 · Common beginner mistakes',
    title: 'Mistakes are part of the journey — avoidable ones shouldn’t be',
    mistakes: [
      { mistake: 'Choosing an overly broad topic', better: 'Narrow it until it is feasible' },
      { mistake: 'Skipping previous studies', better: 'Review the literature first' },
      { mistake: 'Copying research without understanding', better: 'Re-derive and question it' },
      { mistake: 'Trusting AI output unverified', better: 'Check every fact & reference' },
      { mistake: 'Ignoring methodology', better: 'Design the method before collecting data' },
      { mistake: 'Expecting immediate publication', better: 'Plan for months of review' },
      { mistake: 'Quitting after reviewer comments', better: 'Treat reviews as free mentoring' },
    ],
    keyMessage: 'Research is a learning process.',
  },
  {
    id: 'opportunities',
    kind: 'opportunities',
    label: 'Opportunities',
    eyebrow: 'Topic 08 · Research opportunities for students',
    title: 'Start your research career as a student',
    columns: [
      {
        heading: 'Undergraduate students',
        icon: 'book',
        points: [
          'Join faculty research projects',
          'Work as a Research Assistant',
          'Join research groups & communities',
          'Present at undergraduate conferences',
          'Build technical & academic writing skills',
          'Prepare for Master’s & scholarships',
        ],
      },
      {
        heading: 'Master’s students',
        icon: 'award',
        points: [
          'Conduct advanced independent research',
          'Work on a thesis-based project',
          'Publish journal & conference papers',
          'Collaborate with international researchers',
          'Specialise in one research area',
          'Prepare for PhD applications',
        ],
      },
    ],
    opportunities: [
      'Research assistantships',
      'Research internships',
      'University labs',
      'International conferences',
      'Journal publications',
      'Collaborations',
      'Funded MSc & PhD',
    ],
    note:
      'Research experience strengthens a profile, but publications alone do not guarantee admission or scholarships.',
    image:
      'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'roadmap',
    kind: 'roadmap',
    label: 'Career roadmap',
    eyebrow: 'Topic 09 · Building a personal research career roadmap',
    title: 'From beginner to research leader',
    stages: [
      { name: 'Beginner', points: ['Learn fundamentals', 'Academic reading & writing', 'Explore fields'] },
      { name: 'Learner', points: ['Find your interest', 'Read papers regularly', 'Spot research gaps'] },
      { name: 'Active researcher', points: ['Join projects', 'Develop methodology', 'Run experiments'] },
      { name: 'Contributor', points: ['Prepare manuscripts', 'Collaborate', 'Present & publish'] },
      { name: 'Advanced', points: ['MSc / PhD', 'Specialised research', 'Independent projects'] },
      { name: 'Leader', points: ['Lead projects', 'Mentor juniors', 'Serve the community'] },
    ],
    include: [
      'Research interest',
      'Short-term goals',
      'Long-term goals',
      'Required skills',
      'Potential supervisors',
      'Target research areas',
    ],
  },
  {
    id: 'activity-3',
    kind: 'activity-goal',
    label: 'Activity 3',
    activity: 3,
    live: CLASS01_ACTIVITY3,
    title: 'Map Your Research Goal',
    instruction:
      'Scan the QR, answer the six questions and submit — your research-goal card appears on your phone to save as an image.',
    minutes: 10,
    fields: [
      { key: 'area', question: 'Which academic field interests you the most?', placeholder: 'e.g. Artificial Intelligence' },
      { key: 'problem', question: 'What problem would you like to solve?', placeholder: 'e.g. Brain tumor classification' },
      { key: 'why', question: 'Why is this problem important?', placeholder: 'e.g. Faster, more reliable diagnosis support' },
      { key: 'who', question: 'Who could benefit from your research?', placeholder: 'e.g. Radiologists and patients' },
      { key: 'skills', question: 'What skills do you need to develop?', placeholder: 'e.g. Python, deep learning, paper reading' },
      { key: 'achieve', question: 'What do you want to achieve through research?', placeholder: 'e.g. A first conference paper, then an MSc' },
    ],
    example: {
      area: 'Artificial Intelligence → Healthcare AI',
      problem: 'Brain tumor classification',
      why: 'Improving the reliability of automated diagnosis support',
      who: 'Radiologists and patients',
      skills: 'Deep learning, Explainable AI, literature review',
      achieve: 'A first research paper and admission to an MSc programme',
    },
    outcome:
      'Leave today with at least one research interest and one preliminary research goal.',
    notes:
      'Give 6–7 minutes to fill in, then invite 2–3 volunteers to read their card aloud. Encourage everyone to screenshot their card.',
  },
  {
    id: 'takeaways',
    kind: 'takeaways',
    label: 'Key takeaways',
    eyebrow: 'Your research journey starts here',
    title: 'From curiosity to contribution',
    items: [
      'Research starts with curiosity.',
      'Every meaningful project begins with a clear problem.',
      'A literature review shows what is known — and what is not.',
      'Good research needs the right methodology and critical thinking.',
      'Ethics and academic integrity are essential.',
      'Research is a continuous process of learning, discovery and improvement.',
    ],
    closing:
      'Don’t just read what others have discovered. Learn to ask questions, investigate problems, and contribute something meaningful to the world.',
  },
  {
    id: 'qa',
    kind: 'closing',
    label: 'Discussion & Q&A',
    title: 'Discussion & Q&A',
    subtitle: 'Your questions are the first step of your research.',
    discussion: [
      'What makes a research idea valuable?',
      'Can undergraduate students conduct meaningful research?',
      'What is the first step toward becoming a researcher?',
    ],
    next: {
      label: 'Next · Session 02',
      title: 'Finding a Research Topic and Conducting a Meaningful Literature Review',
      date: 'Saturday, 26 December 2026 · 8:00 PM (BST)',
    },
    website: 'https://researchustad.org',
  },
  {
    id: 'references',
    kind: 'references',
    label: 'References',
    eyebrow: 'Sources',
    title: 'References',
    references: [
      {
        text: 'Committee on Publication Ethics. (2023). Authorship and AI tools — COPE position statement.',
        url: 'https://publicationethics.org/cope-position-statements/ai-author',
      },
      {
        text: 'Fanelli, D. (2009). How many scientists fabricate and falsify research? A systematic review and meta-analysis of survey data. PLoS ONE, 4(5), e5738.',
        url: 'https://doi.org/10.1371/journal.pone.0005738',
      },
      {
        text: 'Feynman on Scientific Method [Video]. YouTube. Excerpt from R. P. Feynman’s 1964 lecture.',
        url: 'https://www.youtube.com/watch?v=EYPapE-3FRw',
      },
      {
        text: 'Fontaine, O., & Newton, C. (2001). A revolution in the management of diarrhoea. Bulletin of the World Health Organization, 79(5), 471–472.',
        url: 'https://scielosp.org/article/bwho/2001.v79n5/471-472',
      },
      {
        text: 'Hulley, S. B., Cummings, S. R., Browner, W. S., Grady, D. G., & Newman, T. B. (2007). Designing clinical research (3rd ed.). Lippincott Williams & Wilkins.',
      },
      {
        text: 'icddr,b. (2021). Feature: icddr,b’s greatest scientific discoveries.',
        url: 'https://www.icddrb.org/news-and-events/features?id=33',
      },
      {
        text: 'Keshav, S. (2007). How to read a paper. ACM SIGCOMM Computer Communication Review, 37(3), 83–84.',
        url: 'https://doi.org/10.1145/1273445.1273458',
      },
      {
        text: 'Nalin, D. R., Cash, R. A., Islam, R., Molla, M., & Phillips, R. A. (1968). Oral maintenance therapy for cholera in adults. The Lancet, 292, 370–373.',
        url: 'https://doi.org/10.1016/S0140-6736(68)90591-6',
      },
      {
        text: 'National Science Board / NCSES. (2023). Publications output: U.S. trends and international comparisons (NSB-2023-33).',
        url: 'https://ncses.nsf.gov/pubs/nsb202333',
      },
      {
        text: 'National Science Board / NCSES. (2025). Science and Engineering Indicators 2025 (NSB-2025-7).',
        url: 'https://ncses.nsf.gov/pubs/nsb20257',
      },
      {
        text: 'OECD. (2015). Frascati Manual 2015: Guidelines for collecting and reporting data on research and experimental development. OECD Publishing.',
        url: 'https://doi.org/10.1787/9789264239012-en',
      },
      {
        text: 'Van Noorden, R. (2023). More than 10,000 research papers were retracted in 2023 — a new record. Nature, 624, 479–481.',
        url: 'https://doi.org/10.1038/d41586-023-03974-8',
      },
      {
        text: 'Walters, W. H., & Wilder, E. I. (2023). Fabrication and errors in the bibliographic citations generated by ChatGPT. Scientific Reports, 13, 14045.',
        url: 'https://doi.org/10.1038/s41598-023-41032-5',
      },
    ],
  },
];
