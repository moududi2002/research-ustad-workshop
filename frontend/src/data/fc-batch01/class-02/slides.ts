// src/data/fc-batch01/class-02/slides.ts
//
// Research Foundation Course — Batch 01 · Session 02
// "Finding a Research Topic and Conducting a Meaningful Literature Review"
//
// Content follows the Session 02 outline and the 13 topics on the official
// course page. Every figure on a slide comes from the source cited on that
// slide; the full list is on the "References" slide. Statements used in
// Activities 01–02 are illustrative practice scenarios and are labelled so.

import type { FcDeckMeta, FcSlide } from '../types';
import { fcCourse, speakers } from '../course';
import {
  CLASS02_ACTIVITY1,
  CLASS02_ACTIVITY2,
  CLASS02_ACTIVITY3,
  CLASS02_ICEBREAKER,
} from './activities';
import { CLASS02_MODEL_ANSWER, CLASS02_PAPERS } from './paper-pack';

export const class02Meta: FcDeckMeta = {
  slug: 'class-02',
  course: `${fcCourse.title} ${fcCourse.year}`,
  batch: fcCourse.batch,
  session: 'Session 02',
  title: 'Finding a Research Topic and Conducting a Meaningful Literature Review',
  date: 'Saturday, 26 December 2026',
  exitHref: '/fc-batch01',
  printHref: '/fc-batch01/class-02/print',
};

export const SRC2 = {
  hulley: { label: 'Hulley et al., Designing Clinical Research (2007)' },
  miles: { label: 'Miles, A Taxonomy of Research Gaps (2017)' },
  mullerBloch: {
    label: 'Müller-Bloch & Kranz, ICIS Proceedings (2015)',
  },
  davis: {
    label: 'Davis, MIS Quarterly 13(3) (1989)',
    url: 'https://doi.org/10.2307/249008',
  },
  pubmed: { label: 'About PubMed — NLM', url: 'https://pubmed.ncbi.nlm.nih.gov/about/' },
  scopus: { label: 'Scopus content — Elsevier', url: 'https://www.elsevier.com/products/scopus/content' },
  scholar: {
    label: 'Google Scholar Search Help',
    url: 'https://scholar.google.com/intl/en/scholar/help.html',
  },
  keshav: {
    label: 'Keshav, ACM SIGCOMM CCR (2007)',
    url: 'https://doi.org/10.1145/1273445.1273458',
  },
  tcs: { label: 'Think. Check. Submit.', url: 'https://thinkchecksubmit.org/' },
  webster: {
    label: 'Webster & Watson, MIS Quarterly 26(2) (2002)',
    url: 'https://www.jstor.org/stable/4132319',
  },
};

export const class02Slides: FcSlide[] = [
  /* ================================================================ */
  /* 1 — Introduction                                                 */
  /* ================================================================ */
  {
    id: 'cover',
    kind: 'cover',
    label: 'Introduction',
    course: `${fcCourse.title} ${fcCourse.year}`,
    batch: fcCourse.batch,
    session: 'Session 02 · Topic Selection & Literature Review',
    title: 'Finding a Research Topic and Conducting a Meaningful Literature Review',
    subtitle:
      'From a curious idea to a focused topic — backed by what the literature already knows, and what it still does not.',
    date: 'Saturday, 26 December 2026',
    time: '8:00 PM (BST)',
    speakers: [speakers.dipanjali.name, speakers.jahidul.name],
    speakerRoles: [speakers.dipanjali.role, speakers.jahidul.role],
    layout: 'shelf',
    background: '/images/fc-batch01/class-02/cover-shelf.jpg',
    notes:
      'Welcome back. Quick recap of Session 01 (research mindset, FINER, research goal card). Today we move from “I am interested in X” to “this is my topic, and here is the evidence that it is worth studying”. By the end every group will have found one evidence-backed research gap.',
  },

  /* ================================================================ */
  /* 2 — Speakers                                                     */
  /* ================================================================ */
  {
    id: 'speakers',
    kind: 'speakers',
    label: 'Meet your speakers',
    eyebrow: 'Your speakers today',
    title: 'Meet the people guiding Session 02',
    speakers: [speakers.dipanjali, speakers.jahidul],
    notes:
      'Roles are exactly as listed on the course page; Dipanjali Kundu’s position, degree and interests are from her NITER faculty profile. Invite both speakers to share how they chose their own first research topic.',
  },

  /* ================================================================ */
  /* 3 — Learning outcomes (13 module topics, in 4 parts)             */
  /* ================================================================ */
  {
    id: 'outcomes',
    kind: 'c2-outcomes',
    label: 'Learning outcomes',
    eyebrow: 'Learning outcomes',
    title: 'Today’s journey — 13 topics in four steps',
    intro: 'Every topic from the course module, grouped in the order we will cover them.',
    parts: [
      {
        part: 'Part 1',
        title: 'Find your topic',
        icon: 'compass',
        topics: [
          'Identifying a broad research area',
          'Turning an interest into a researchable problem',
          'Selecting a relevant and feasible topic',
        ],
      },
      {
        part: 'Part 2',
        title: 'Gaps, questions & hypotheses',
        icon: 'target',
        topics: [
          'Understanding novelty and research gaps',
          'Developing research questions and objectives',
          'Introduction to hypothesis development',
        ],
      },
      {
        part: 'Part 3',
        title: 'Search the literature',
        icon: 'search',
        topics: [
          'Effective searching with academic databases',
          'Google Scholar, Scopus, PubMed and others',
          'Using keywords and search strings',
        ],
      },
      {
        part: 'Part 4',
        title: 'Read & synthesise',
        icon: 'book',
        topics: [
          'Reading a paper with the three-pass method',
          'Judging quality and relevance',
          'Organising and synthesising studies',
          'Avoiding summary-only reviews',
        ],
      },
    ],
    footer: 'Three live activities · one evidence-backed research gap per group',
  },

  /* ================================================================ */
  /* 4 — Ice-breaker (live)                                           */
  /* ================================================================ */
  {
    id: 'icebreaker',
    kind: 'c2-icebreaker',
    label: 'Ice-breaker',
    slug: CLASS02_ICEBREAKER.slug,
    joinPath: CLASS02_ICEBREAKER.joinPath,
    banner: {
      title: 'What’s Your Research Interest?',
      subtitle: 'Think – Share – Connect',
      line: 'Before selecting a research topic, let’s discover what you are curious about!',
    },
    steps: [
      { title: 'Think', detail: '1 minute, quietly' },
      { title: 'Share', detail: 'Answer on your phone' },
      { title: 'Connect', detail: '2–3 voices · group into areas' },
    ],
    field: {
      questionId: 'field',
      title: 'Which field interests you most?',
      options: [
        { id: 'cs-ai', label: 'Computer Science & AI' },
        { id: 'health', label: 'Healthcare & Life Sciences' },
        { id: 'business', label: 'Business & Economics' },
        { id: 'engineering', label: 'Engineering & Energy' },
        { id: 'social', label: 'Social Science & Education' },
        { id: 'other', label: 'Other' },
      ],
    },
    problem: {
      questionId: 'problem',
      title: 'Quick challenge',
      sentence: '“If I could solve one problem through research, I would focus on ______.”',
    },
    papers: {
      questionId: 'papers',
      title: 'Have you ever read a research paper?',
      options: [
        { id: 'never', label: 'Never' },
        { id: 'searched', label: 'Searched, never read one fully' },
        { id: 'few', label: 'Read a few papers' },
        { id: 'regular', label: 'Read papers regularly' },
      ],
    },
    challenge: {
      questionId: 'challenge',
      title: 'Your biggest challenge in choosing a topic?',
      options: [
        { id: 'broad', label: 'My ideas are too broad' },
        { id: 'gap', label: 'Can’t tell what is new (the gap)' },
        { id: 'papers', label: 'Finding & reading papers' },
        { id: 'data', label: 'Data or resources' },
        { id: 'guidance', label: 'Lack of guidance' },
        { id: 'start', label: 'Don’t know where to start' },
      ],
    },
    keyMessage: 'Every meaningful research journey begins with curiosity.',
    notes:
      '5–7 min. (1) Give 1 minute of silent thinking. (2) Start responses in the admin panel (Class 02 → Ice-breaker), show the QR. Move through the four questions with “View response → Next”. (3) Invite 2–3 students to explain their answer to the sentence challenge. (4) Use the field bars to group the class into broad research areas — refer back to the “challenge” bars during the session (e.g. “too broad” → Part 1, “can’t tell what is new” → Part 2).',
  },

  /* ================================================================ */
  /* 5 — Topic selection & literature review                          */
  /* ================================================================ */
  {
    id: 'journey',
    kind: 'c2-journey',
    label: 'From curiosity to topic',
    eyebrow: 'Understanding topic selection & literature review',
    title: 'From curiosity to a researchable topic',
    intro:
      'A research idea is only the starting point. A researcher must turn that idea into a focused, researchable problem.',
    topicSelection: [
      'Identify an area worth investigating',
      'Understand existing problems and knowledge gaps',
      'Narrow broad interests into specific topics',
      'Develop clear research questions and objectives',
    ],
    literatureReview: [
      'Understand what has already been researched',
      'Identify key theories, methods and findings',
      'Discover limitations in previous studies',
      'Build the foundation for new research',
    ],
    chain: [
      { label: 'Research Interest', hint: 'What am I curious about?' },
      { label: 'Research Problem', hint: 'What exactly is wrong or unknown?' },
      { label: 'Research Gap', hint: 'What has the literature not answered?' },
      { label: 'Research Topic', hint: 'What will I study?' },
      { label: 'Literature Review', hint: 'What do we already know?' },
      { label: 'Research Questions', hint: 'What will I answer?' },
    ],
    notes:
      'Click “Play” to animate the chain. Stress that topic selection and literature review are not two separate jobs: you read to find the gap, and the gap shapes what you read next.',
  },

  /* ================================================================ */
  /* PART 1                                                           */
  /* ================================================================ */
  {
    id: 'part-1',
    kind: 'section',
    label: 'Part 1 · Find your topic',
    part: 'Part 01',
    title: 'Find your topic',
    subtitle: 'Start broad, then narrow down until the problem is clear and doable.',
    topics: ['Research area', 'Researchable problem', 'Feasible topic'],
    illustration: 'compass',
  },
  {
    id: 'areas',
    kind: 'c2-areas',
    label: 'Your research area',
    eyebrow: 'Identifying your research area',
    title: 'Start with a broad research interest',
    definition: 'A research area is a broad field in which you want to conduct research.',
    areas: [
      { field: 'Computer Science', icon: 'cpu', examples: ['Artificial Intelligence', 'Cybersecurity', 'Data Science'] },
      { field: 'Healthcare', icon: 'heart', examples: ['Medical Imaging', 'Disease Prediction', 'Public Health'] },
      { field: 'Business', icon: 'briefcase', examples: ['Digital Marketing', 'Consumer Behaviour', 'FinTech'] },
      { field: 'Engineering', icon: 'flask', examples: ['Renewable Energy', 'Robotics', 'Smart Materials'] },
      { field: 'Social Science', icon: 'users', examples: ['Education', 'Human Behaviour', 'Social Development'] },
    ],
    steps: [
      'Consider your academic background',
      'Pick subjects that genuinely interest you',
      'Observe real-world problems around you',
      'Explore emerging trends and technologies',
      'Think about your long-term goals',
    ],
    remember: 'A broad research area is not yet a research topic.',
    notes:
      'Link to the ice-breaker: “Most of you chose ___”. Ask one student per area for a real problem they have seen around them (step 3 is the most productive for beginners).',
  },
  {
    id: 'funnel',
    kind: 'c2-funnel',
    label: 'Narrowing down',
    eyebrow: 'From interest to a researchable problem',
    title: 'How to narrow down your research idea',
    definition:
      'A research problem is a specific issue, challenge or unanswered question that needs systematic investigation.',
    examples: [
      {
        tab: 'Computer Science',
        levels: [
          { label: 'Broad area', text: 'Artificial Intelligence' },
          { label: 'Specific interest', text: 'AI in healthcare' },
          { label: 'Research problem', text: 'Early detection of brain tumours from MRI images remains challenging.' },
          { label: 'Possible topic', text: 'Deep learning-based brain tumour classification using MRI images' },
        ],
      },
      {
        tab: 'Business',
        levels: [
          { label: 'Broad area', text: 'FinTech' },
          { label: 'Specific interest', text: 'Mobile financial services (MFS)' },
          { label: 'Research problem', text: 'It is unclear why some university students adopt MFS and others do not.' },
          { label: 'Possible topic', text: 'Factors influencing university students’ adoption of mobile financial services' },
        ],
      },
    ],
    criteria: [
      'Addresses a clear issue',
      'Is supported by existing literature',
      'Has academic or practical significance',
      'Can be investigated systematically',
      'Leads to meaningful research questions',
    ],
    important: 'Don’t pick a topic because it sounds impressive. Identify the problem first.',
    notes:
      'Click through the funnel one level at a time and ask the class to predict the next level before revealing it. Switch to the Business tab to show the same logic works outside CS — this example returns on the research-question slide.',
  },
  {
    id: 'activity-1',
    kind: 'c2-live-quiz',
    label: 'Activity 01 · Area, Problem or Topic?',
    live: CLASS02_ACTIVITY1,
    activity: 1,
    total: 3,
    title: 'Area, Problem or Topic?',
    instruction:
      'Scan the QR and classify all six statements on your phone. Then we reveal them one by one.',
    minutes: 4,
    options: [
      { id: 'area', label: 'Area', hint: 'A broad field' },
      { id: 'problem', label: 'Problem', hint: 'A specific issue' },
      { id: 'topic', label: 'Topic', hint: 'A focused title' },
    ],
    items: [
      { text: 'Renewable energy', answer: 'area', why: 'A whole field with hundreds of possible studies.' },
      {
        text: 'Early detection of brain tumours from MRI images remains challenging.',
        answer: 'problem',
        why: 'Names a specific difficulty — not yet how it will be studied.',
      },
      {
        text: 'Deep learning-based brain tumour classification using MRI images',
        answer: 'topic',
        why: 'Method + task + data are named: a focused title.',
      },
      { text: 'Digital marketing', answer: 'area', why: 'A broad business field — narrow it first.' },
      {
        text: 'Small online sellers struggle to turn social-media followers into paying customers.',
        answer: 'problem',
        why: 'A real, specific issue that still needs a study focus.',
      },
      {
        text: 'Factors influencing university students’ adoption of mobile financial services',
        answer: 'topic',
        why: 'Population, behaviour and focus are clear.',
      },
    ],
    footnote: 'Statement 05 is an illustrative scenario written for practice.',
    notes:
      '4 min. Admin panel → Class 02 → Activity 01 → Start (4 min). When most have submitted, click each card to reveal (or “Reveal all”). Discuss any card where the class split — the poll bars show it.',
  },
  {
    id: 'topic-check',
    kind: 'c2-topic-check',
    label: 'Choosing a feasible topic',
    eyebrow: 'Selecting a feasible research topic',
    title: 'How to choose the right topic',
    intro: 'A good topic is interesting, relevant, focused and achievable. Tick each factor for your own idea:',
    factors: [
      { name: 'Personal interest', question: 'Does it genuinely interest you?', icon: 'heart' },
      { name: 'Academic relevance', question: 'Is it related to your field of study?', icon: 'book' },
      { name: 'Significance', question: 'Can it contribute useful knowledge?', icon: 'star' },
      { name: 'Data availability', question: 'Can you access the data you need?', icon: 'database' },
      { name: 'Technical feasibility', question: 'Do you have the skills and resources?', icon: 'cpu' },
      { name: 'Time & cost', question: 'Can you finish within your time and budget?', icon: 'clock' },
      { name: 'Supervisor support', question: 'Is suitable guidance available?', icon: 'users' },
    ],
    finer: [
      { letter: 'F', word: 'Feasible', asks: 'Can it be done?' },
      { letter: 'I', word: 'Interesting', asks: 'Does it matter to you and others?' },
      { letter: 'N', word: 'Novel', asks: 'Does it add something new?' },
      { letter: 'E', word: 'Ethical', asks: 'Can it be done responsibly?' },
      { letter: 'R', word: 'Relevant', asks: 'Will the answer be useful?' },
    ],
    takeaway: 'A good topic is not necessarily complicated — it is one that can be investigated meaningfully.',
    source: SRC2.hulley,
    notes:
      'Ask a volunteer to share their sentence from the ice-breaker; click the factors they can honestly tick. Fewer than 5 ticks → narrow or change the topic. FINER was practised in Session 01 (Activity 02) — this is a quick recap.',
  },

  /* ================================================================ */
  /* PART 2                                                           */
  /* ================================================================ */
  {
    id: 'part-2',
    kind: 'section',
    label: 'Part 2 · Gaps & questions',
    part: 'Part 02',
    title: 'Gaps, questions & hypotheses',
    subtitle: 'What makes your study different — and what exactly will it answer?',
    topics: ['Novelty & gaps', 'Questions & objectives', 'Hypotheses'],
    illustration: 'curiosity',
  },
  {
    id: 'gaps',
    kind: 'c2-gaps',
    label: 'Novelty & research gaps',
    eyebrow: 'Understanding novelty & research gaps',
    title: 'What makes research different?',
    novelty:
      'The original contribution or new insight a study brings to existing knowledge.',
    gap: 'An area where existing research is insufficient, incomplete, inconsistent, or has not addressed a problem well.',
    types: [
      {
        name: 'Knowledge gap',
        detail: 'Important information is still missing.',
        example: 'Nobody has yet studied how X happens.',
        icon: 'bulb',
      },
      {
        name: 'Methodological gap',
        detail: 'Existing methods have limitations.',
        example: 'All studies used surveys; none used real usage data.',
        icon: 'flask',
      },
      {
        name: 'Population gap',
        detail: 'Some groups remain understudied.',
        example: 'Studies cover young urban users, not older rural users.',
        icon: 'users',
      },
      {
        name: 'Contextual gap',
        detail: 'Not studied enough in a particular setting.',
        example: 'Well studied abroad, rarely in Bangladesh.',
        icon: 'map',
      },
      {
        name: 'Empirical gap',
        detail: 'Claims lack enough empirical evidence.',
        example: 'Widely claimed, but rarely tested.',
        icon: 'chart',
      },
    ],
    note: 'Gap types follow Miles (2017), who builds on Müller-Bloch & Kranz (2015); “contextual gap” is a common teaching label for an under-studied setting.',
    sources: [SRC2.miles, SRC2.mullerBloch],
    notes:
      'Click a gap type to flip its card and show the example. Ask: which of these gaps would be easiest for a student to find? (Usually contextual and population gaps — but they still need justification.)',
  },
  {
    id: 'gap-flow',
    kind: 'c2-gap-flow',
    label: 'How to find a gap',
    eyebrow: 'Identifying a research gap',
    title: 'How to identify a research gap',
    steps: [
      { title: 'Read relevant papers', detail: 'Start with recent, well-cited work in your topic.', icon: 'book' },
      { title: 'Compare objectives & findings', detail: 'Where do studies agree, and where do they differ?', icon: 'layers' },
      { title: 'Examine limitations & future work', detail: 'What do the authors say is still missing?', icon: 'eye' },
      { title: 'Spot inconsistencies', detail: 'Conflicting results or unanswered questions.', icon: 'alert' },
    ],
    decision: {
      question: 'Has a newer study already addressed it?',
      yes: 'Not a gap any more — build on that study instead',
      no: 'Potential research gap ✓',
    },
    warning:
      'A limitation mentioned in one paper is not automatically a research gap. Verify it against the wider literature.',
    tip: 'Fastest check: open the paper in Google Scholar and click “Cited by” to see newer studies that cite it.',
    notes:
      'Play the animation. Step 5 (the decision) is what most students skip. Demonstrate the “Cited by” check live on Slide “Live search demo” later.',
  },
  {
    id: 'activity-2',
    kind: 'c2-live-quiz',
    label: 'Activity 02 · Name That Gap',
    live: CLASS02_ACTIVITY2,
    activity: 2,
    total: 3,
    title: 'Name That Gap',
    instruction: 'Read each scenario and pick the type of gap it describes. Then we reveal and discuss.',
    minutes: 4,
    options: [
      { id: 'knowledge', label: 'Knowledge', hint: 'Information missing' },
      { id: 'methodological', label: 'Methodological', hint: 'Methods limited' },
      { id: 'population', label: 'Population', hint: 'Group understudied' },
      { id: 'contextual', label: 'Contextual', hint: 'Setting not studied' },
      { id: 'empirical', label: 'Empirical', hint: 'Claim lacks evidence' },
    ],
    items: [
      {
        text: 'Studies on mobile-banking adoption mostly surveyed young urban users; older adults in rural areas are rarely included.',
        answer: 'population',
        why: 'A group of people is missing from the evidence.',
      },
      {
        text: 'Every earlier study measured students’ study time with self-report questionnaires; none used objective learning-platform logs.',
        answer: 'methodological',
        why: 'The way earlier studies collected data limits what they can claim.',
      },
      {
        text: 'Ride-sharing safety has been studied in several large cities abroad, but hardly in Dhaka.',
        answer: 'contextual',
        why: 'Known problem, but this setting has not been studied enough.',
      },
      {
        text: 'Many articles claim AI chatbots improve students’ writing, but few controlled studies have tested the claim.',
        answer: 'empirical',
        why: 'A popular claim without enough empirical evidence.',
      },
      {
        text: 'No published study has yet explained how first-generation university students choose their thesis supervisor.',
        answer: 'knowledge',
        why: 'Basic information about the question is still missing.',
      },
    ],
    footnote:
      'Illustrative scenarios written for practice — not summaries of specific published studies. In real research, every gap claim must be backed by citations.',
    notes:
      '4 min. Admin panel → Class 02 → Activity 02 → Start. Some scenarios could fit two types (e.g. population vs contextual) — that discussion is the point. Ask: “What evidence would you need to claim this gap in a real paper?”',
  },
  {
    id: 'rq',
    kind: 'c2-rq',
    label: 'Questions, objectives & hypotheses',
    eyebrow: 'Research questions, objectives & hypotheses',
    title: 'Turning a problem into a research plan',
    definitions: [
      { term: 'Research question', text: 'What you want to investigate.', icon: 'search' },
      { term: 'Research objective', text: 'What you intend to achieve.', icon: 'target' },
      { term: 'Hypothesis', text: 'A testable prediction about a relationship, difference or outcome.', icon: 'flask' },
    ],
    topic: 'Factors influencing university students’ adoption of mobile financial services',
    question: 'What factors influence university students’ adoption of mobile financial services?',
    objectives: [
      'To identify the factors influencing adoption.',
      'To examine the relationship between perceived usefulness and adoption intention.',
      'To evaluate the role of perceived ease of use in adoption.',
    ],
    hypotheses: [
      { id: 'H1', text: 'Perceived usefulness has a positive relationship with students’ adoption intention.' },
      { id: 'H2', text: 'Perceived ease of use has a positive relationship with perceived usefulness.' },
    ],
    model: {
      pu: 'Perceived usefulness',
      peou: 'Perceived ease of use',
      intention: 'Adoption intention',
    },
    remember: [
      'Questions guide the investigation.',
      'Objectives define the intended achievements.',
      'Hypotheses propose relationships that can be tested.',
    ],
    note: 'Not every study needs a hypothesis — it depends on the research design (e.g. exploratory and qualitative studies often have none).',
    sources: [SRC2.davis],
    notes:
      'Perceived usefulness and perceived ease of use come from Davis’s Technology Acceptance Model (1989) — a good example of hypotheses that grow out of existing theory found in the literature. Ask the class to write one research question for their own topic in the chat.',
  },

  /* ================================================================ */
  /* PART 3                                                           */
  /* ================================================================ */
  {
    id: 'part-3',
    kind: 'section',
    label: 'Part 3 · Search the literature',
    part: 'Part 03',
    title: 'Search the literature',
    subtitle: 'Where to look, and how to search so you don’t miss the papers that matter.',
    topics: ['Academic databases', 'Keywords & Boolean', 'Live search demo'],
    illustration: 'path',
  },
  {
    id: 'databases',
    kind: 'c2-databases',
    label: 'Academic databases',
    eyebrow: 'Finding relevant research papers',
    title: 'Academic databases & literature search',
    intro: 'A literature review begins with a systematic search for relevant academic sources.',
    platforms: [
      {
        name: 'Google Scholar',
        what: 'Free search engine for scholarly literature across all fields.',
        bestFor: 'A broad first search · “Cited by” trails',
        access: 'Free',
        url: 'https://scholar.google.com',
      },
      {
        name: 'Scopus',
        what: 'Curated abstract and citation database from Elsevier.',
        bestFor: 'Precise searches · journal & citation metrics',
        access: 'Institutional subscription',
        fact: '100M+ records',
        url: 'https://www.scopus.com',
      },
      {
        name: 'PubMed',
        what: 'Biomedical and life-science literature from the US National Library of Medicine.',
        bestFor: 'Health, medicine, biology',
        access: 'Free · links to full text',
        fact: '40M+ citations & abstracts',
        url: 'https://pubmed.ncbi.nlm.nih.gov',
      },
      {
        name: 'IEEE Xplore',
        what: 'IEEE’s digital library for engineering, computing and technology.',
        bestFor: 'CSE, EEE, communications',
        access: 'Abstracts free · full text mostly subscription',
        url: 'https://ieeexplore.ieee.org',
      },
      {
        name: 'ScienceDirect',
        what: 'Elsevier’s full-text platform for journals and books.',
        bestFor: 'Science, engineering, medicine, social science',
        access: 'Abstracts free · some open access',
        url: 'https://www.sciencedirect.com',
      },
    ],
    extras: [
      { name: 'Semantic Scholar', note: 'Free, AI-assisted search with paper summaries' },
      { name: 'ResearchGate', note: 'A researcher network — good for finding author-shared PDFs, not a complete database' },
      { name: 'Your university library', note: 'Often gives free access to subscription databases' },
    ],
    sources: [SRC2.scopus, SRC2.pubmed],
    notes:
      'Ask: which of these can you access from your university? Many Bangladeshi universities provide Scopus/IEEE access through the library. Use at least two databases for any serious review — no single database covers everything.',
  },
  {
    id: 'boolean',
    kind: 'c2-boolean',
    label: 'Keywords & Boolean search',
    eyebrow: 'Using keywords and search strings',
    title: 'Search smarter with Boolean operators',
    steps: [
      'Identify the main concepts in your topic',
      'Generate keywords and synonyms for each',
      'Combine them with Boolean operators',
      'Filter by year and document type',
      'Screen titles & abstracts before downloading',
    ],
    operators: [
      { op: 'AND', effect: 'Narrows — every concept must appear', example: 'MRI AND “deep learning”' },
      { op: 'OR', effect: 'Expands — any synonym may appear', example: '“brain tumor” OR “brain neoplasm”' },
      { op: 'NOT', effect: 'Excludes unwanted terms', example: 'tumor NOT segmentation' },
    ],
    searchString:
      '("Brain Tumor" OR "Brain Neoplasm") AND ("MRI" OR "Magnetic Resonance Imaging") AND ("Deep Learning" OR "CNN")',
    tip: 'Use different keyword combinations so you don’t miss relevant studies.',
    notes:
      'The Venn diagram animates automatically; click an operator to pin it. Point out: OR goes inside the brackets (synonyms of one concept), AND goes between brackets (different concepts).',
  },
  {
    id: 'search-demo',
    kind: 'c2-search-demo',
    label: 'Live search demo',
    eyebrow: 'Instructor demo · Google Scholar & more',
    title: 'Let’s search live',
    concepts: [
      { name: 'Condition', terms: ['Brain Tumor', 'Brain Neoplasm', 'Glioma'] },
      { name: 'Data', terms: ['MRI', 'Magnetic Resonance Imaging'] },
      { name: 'Method', terms: ['Deep Learning', 'CNN', 'Transfer Learning'] },
    ],
    features: [
      { name: 'Since year', what: 'Left sidebar — show only recent papers' },
      { name: 'Cited by', what: 'Newer papers that cite this one — use it to check a gap' },
      { name: 'Related articles', what: 'Papers similar to this result' },
      { name: 'All versions', what: 'Other copies — often a free PDF' },
      { name: 'Cite', what: 'Copy APA or export BibTeX, EndNote, RefWorks' },
      { name: 'Create alert', what: 'Email when new papers match your search' },
    ],
    researchGate:
      'Paper behind a paywall? Check “All versions” or the [PDF] link first, then the authors’ ResearchGate page — many authors share full texts or accept requests.',
    sources: [SRC2.scholar],
    notes:
      'DEMO SCRIPT (5 min): 1) Tick terms → “Open in Google Scholar”. 2) Sidebar → “Since 2021”. 3) Open Badža & Barjaktarović (2020) → “Cited by” to show how a gap is checked against newer work. 4) “All versions” → free PDF. 5) “Cite” → BibTeX. 6) Envelope icon → Create alert. Then open the same string in PubMed to show how results differ between databases.',
  },

  /* ================================================================ */
  /* PART 4                                                           */
  /* ================================================================ */
  {
    id: 'part-4',
    kind: 'section',
    label: 'Part 4 · Read & synthesise',
    part: 'Part 04',
    title: 'Read & synthesise',
    subtitle: 'Read efficiently, judge critically, and write what the studies say together.',
    topics: ['Three-pass reading', 'Evaluating papers', 'Matrix & synthesis'],
    illustration: 'shield',
  },
  {
    id: 'three-pass',
    kind: 'three-pass',
    label: 'Three-pass method',
    eyebrow: 'Reading & evaluating research papers',
    title: 'How to read a paper effectively',
    subtitle: 'Reading every paper word by word is not efficient. Go deeper only when it is worth it.',
    passes: [
      {
        name: 'General understanding',
        time: '5–10 min',
        goal: 'Is this paper relevant?',
        steps: [
          'Title and abstract',
          'Introduction and conclusion',
          'Headings, figures and tables',
          'Decide: relevant or not?',
        ],
      },
      {
        name: 'Understanding the content',
        time: '≈ 1 hour',
        goal: 'What did they do and find?',
        steps: [
          'Research problem',
          'Methodology and results',
          'Limitations',
          'Main contributions',
        ],
      },
      {
        name: 'Critical analysis',
        time: 'Several hours',
        goal: 'Is it right — and how does it relate to my work?',
        steps: [
          'Assumptions and methods',
          'Strength of evidence, weaknesses',
          'Is it reproducible?',
          'Link to your research',
        ],
      },
    ],
    fiveCs: ['Category', 'Context', 'Correctness', 'Contributions', 'Clarity'],
    source: SRC2.keshav,
    notes:
      'Times are Keshav’s guidance (pass 3 can take beginners 4–5 hours). In Activity 03 groups will only do pass 1 and a light pass 2 — that is enough to spot a gap candidate.',
  },
  {
    id: 'evaluate',
    kind: 'c2-evaluate',
    label: 'Evaluating papers',
    eyebrow: 'Evaluating quality and relevance',
    title: 'Can you trust this paper?',
    questions: [
      { q: 'Is the source credible?', look: 'Peer-reviewed journal or conference; indexed where it claims', icon: 'shield' },
      { q: 'Is the methodology appropriate?', look: 'Design, sample size and data split fit the question', icon: 'flask' },
      { q: 'Are results supported by evidence?', look: 'Tables, statistics, comparison with baselines', icon: 'chart' },
      { q: 'Is it relevant to my question?', look: 'Same problem, population or method as yours', icon: 'target' },
      { q: 'What are its limitations?', look: 'Read the limitations and future-work sections', icon: 'alert' },
    ],
    redFlags: [
      'Promises acceptance in days for a fee',
      'Unsolicited “call for papers” emails',
      'Unclear peer-review process or editors',
      'A retraction notice on the article page',
    ],
    tools: [
      { name: 'Think. Check. Submit.', use: 'Checklist to judge a journal', url: 'https://thinkchecksubmit.org/' },
      { name: 'Retraction Watch Database', use: 'Check if a paper was retracted', url: 'https://retractiondatabase.org/' },
      { name: 'DOAJ', use: 'Directory of vetted open-access journals', url: 'https://doaj.org/' },
    ],
    sources: [SRC2.tcs],
    notes:
      'Click each question to reveal what to look for. Before Activity 03, ask: “Which of today’s three papers has the strongest evidence for generalisation?” (Answer after the activity: P3 has an external test set.)',
  },
  {
    id: 'matrix',
    kind: 'c2-matrix',
    label: 'Literature review matrix',
    eyebrow: 'Organising literature',
    title: 'From individual papers to a literature matrix',
    intro: 'Put every paper in one row. Patterns — and gaps — appear when you read down the columns.',
    columns: [
      'Author & Year',
      'Objective',
      'Methodology',
      'Dataset / Sample',
      'Key findings',
      'Limitations',
      'Gap / Future direction',
    ],
    rows: [
      [
        'Cheng et al. (2015)',
        'Classify meningioma, glioma & pituitary tumours on MRI',
        'Tumour-region augmentation + ring partition; hand-crafted features; SVM',
        '3,064 T1-CE slices, 233 patients, 2 hospitals (China); 5-fold CV by patient',
        'Accuracy 91.28% (bag-of-words) vs 83.54% without augmentation',
        '2D slices only; meningioma–glioma confusion increased; radius chosen by trial',
        'Better feature coding; test 3D and other tasks (authors’ suggestion)',
      ],
      ['Badža & Barjaktarović (2020)', '…', '…', '…', '…', '…', 'Your turn → Activity 03'],
      ['Chakrabarty et al. (2021)', '…', '…', '…', '…', '…', 'Your turn → Activity 03'],
    ],
    note: 'Worked example from today’s paper pack (row 1). Groups complete the analysis for all three papers in Activity 03.',
    sources: [
      { label: 'Cheng et al., PLOS ONE (2015)', url: 'https://doi.org/10.1371/journal.pone.0140381' },
      SRC2.webster,
    ],
    notes:
      'Walk through row 1 column by column. Tip: keep the matrix in a spreadsheet (one row per paper); add a column for “How it relates to my study”. Webster & Watson (2002) call this a concept-centric approach.',
  },
  {
    id: 'synthesis',
    kind: 'c2-synthesis',
    label: 'Summary vs synthesis',
    eyebrow: 'Avoiding summary-only literature reviews',
    title: 'Don’t list papers — synthesise them',
    summary: 'Study A used CNN. Study B used ResNet. Study C used EfficientNet.',
    synthesis:
      'Previous studies have explored different deep learning architectures for image classification. While CNN-based approaches have shown promising performance, differences in dataset composition, evaluation strategies and model generalisability remain important considerations.',
    packExample:
      'On the same public dataset (3,064 slices, 233 patients), reported accuracy ranges from 91.28% with hand-crafted features [Cheng 2015] to 96.56% with a CNN evaluated record-wise [Badža 2020]. When no patient appears in both training and test sets, the CNN reaches 88.48% [Badža 2020] — so how the data are split matters as much as the model.',
    checklist: [
      'Compare findings across studies',
      'Identify similarities and differences',
      'Discuss methodological strengths and weaknesses',
      'Highlight unresolved issues',
      'Explain how your research fits in',
    ],
    keyMessage: 'Summarise what researchers collectively tell us — not just what each paper says.',
    sources: [
      SRC2.webster,
      { label: 'Badža & Barjaktarović (2020)', url: 'https://doi.org/10.3390/app10061999' },
      { label: 'Cheng et al. (2015)', url: 'https://doi.org/10.1371/journal.pone.0140381' },
    ],
    notes:
      'Toggle “Summary-only” → “Synthesis” and let the highlights show what changed (comparison, reason, implication). Keep the “From today’s papers” example for AFTER Activity 03 if you don’t want to give away a gap.',
  },

  /* ================================================================ */
  /* ACTIVITY 3 — Research Detective                                  */
  /* ================================================================ */
  {
    id: 'paper-pack',
    kind: 'c2-paper-pack',
    label: 'Case file · 3 papers',
    eyebrow: 'Activity 03 · The case file',
    title: 'Three real papers, one research area',
    intro: 'Every group works with the same three peer-reviewed papers. Click a paper to open its case card.',
    area: 'AI-based brain tumour classification from MRI',
    papers: CLASS02_PAPERS,
    note: 'Summaries are taken from each paper’s abstract, methods and discussion. Open the DOI for the full text — all three are free to read.',
    notes:
      'Show this slide during reading time. Groups should open the DOIs on a phone/laptop for pass 1 (abstract, figures, conclusion) and read the limitations/discussion sections. Instructors may swap in other papers — update class-02/paper-pack.ts and the backend definition.',
  },
  {
    id: 'activity-3',
    kind: 'c2-detective',
    label: 'Activity 03 · Research Detective',
    live: CLASS02_ACTIVITY3,
    activity: 3,
    total: 3,
    title: 'Become a Research Detective!',
    instruction:
      'In groups of 3–5, compare the three papers, find what remains unexplored, and propose one topic — with evidence from the papers.',
    minutes: 25,
    steps: [
      { label: 'Form groups · open the papers', minutes: '2' },
      { label: 'Read & analyse (pass 1 + limitations)', minutes: '10' },
      { label: 'Find the gap · write the topic', minutes: '5' },
      { label: 'Group presentations', minutes: '5–8' },
    ],
    rule: 'No evidence, no gap: tick the paper(s) that support every limitation and gap you write.',
    present: [
      'The research gap you found',
      'Evidence from the selected papers',
      'Your proposed research topic',
      'Why it is worth investigating',
    ],
    instructorRole: 'Challenge every group: “Which paper, which section, shows this?”',
    papers: CLASS02_PAPERS.map((p) => ({ id: p.id, short: p.short })),
    modelAnswer: CLASS02_MODEL_ANSWER,
    notes:
      '20–25 min. Admin panel → Class 02 → Activity 03 → Start (15 min recommended). One phone per group submits. During presentations open “Show responses”, click a group card to enlarge it, ask for the evidence, then click “Mark evidence checked”. Use “Answer key” only at the very end.',
  },

  /* ================================================================ */
  /* Wrap-up                                                          */
  /* ================================================================ */
  {
    id: 'wrapup',
    kind: 'c2-wrapup',
    label: 'Key takeaways',
    eyebrow: 'Key takeaways',
    title: 'From research interest to research direction',
    outcomes: [
      'Identify a suitable research area',
      'Convert a broad interest into a researchable problem',
      'Select a feasible and relevant topic',
      'Understand novelty and research gaps',
      'Formulate research questions and objectives',
      'Understand the basics of hypotheses',
      'Search academic databases effectively',
      'Read and evaluate papers systematically',
      'Organise and synthesise the literature',
    ],
    challenge: [
      'Choose one research area that interests you',
      'Find at least five relevant papers',
      'Read their abstracts and conclusions',
      'Build a short literature review matrix',
      'Write one research gap and a proposed topic',
    ],
    finalThought:
      'Great research does not begin with a perfect answer. It begins with asking the right question.',
    notes: 'Click the checklist items to tick them together with the class. The take-home challenge prepares for Session 03 (methodology & proposal).',
  },
  {
    id: 'closing',
    kind: 'closing',
    label: 'Q&A',
    title: 'Questions & Answers',
    subtitle: 'Let’s discuss your research ideas!',
    discussion: [
      'Which gap from Activity 03 would you most like to study?',
      'What makes a gap “real” rather than a single paper’s limitation?',
      'Which database will you try first for your own topic?',
    ],
    next: {
      label: 'Next session',
      title: 'Designing a Research Methodology and Developing a Thesis Proposal',
      date: 'Saturday, 2 January 2027',
    },
    website: 'researchustad.org',
  },
  {
    id: 'references',
    kind: 'references',
    label: 'References',
    eyebrow: 'References',
    title: 'Sources used in this session',
    references: [
      {
        text: 'Cheng, J. et al. (2015). Enhanced performance of brain tumor classification via tumor region augmentation and partition. PLOS ONE, 10(10), e0140381.',
        url: 'https://doi.org/10.1371/journal.pone.0140381',
      },
      {
        text: 'Badža, M. M., & Barjaktarović, M. Č. (2020). Classification of brain tumors from MRI images using a convolutional neural network. Applied Sciences, 10(6), 1999.',
        url: 'https://doi.org/10.3390/app10061999',
      },
      {
        text: 'Chakrabarty, S. et al. (2021). MRI-based identification and classification of major intracranial tumor types by using a 3D convolutional neural network. Radiology: Artificial Intelligence, 3(5), e200301.',
        url: 'https://doi.org/10.1148/ryai.2021200301',
      },
      {
        text: 'Davis, F. D. (1989). Perceived usefulness, perceived ease of use, and user acceptance of information technology. MIS Quarterly, 13(3), 319–340.',
        url: 'https://doi.org/10.2307/249008',
      },
      {
        text: 'Hulley, S. B. et al. (2007). Designing Clinical Research (3rd ed.). Lippincott Williams & Wilkins — FINER criteria.',
      },
      {
        text: 'Keshav, S. (2007). How to read a paper. ACM SIGCOMM Computer Communication Review, 37(3), 83–84.',
        url: 'https://doi.org/10.1145/1273445.1273458',
      },
      {
        text: 'Miles, D. A. (2017). A taxonomy of research gaps: Identifying and defining the seven research gaps. Doctoral Student Workshop, Dallas, Texas.',
      },
      {
        text: 'Müller-Bloch, C., & Kranz, J. (2015). A framework for rigorously identifying research gaps in qualitative literature reviews. ICIS 2015 Proceedings.',
      },
      {
        text: 'Webster, J., & Watson, R. T. (2002). Analyzing the past to prepare for the future: Writing a literature review. MIS Quarterly, 26(2), xiii–xxiii.',
        url: 'https://www.jstor.org/stable/4132319',
      },
      { text: 'National Library of Medicine. About PubMed.', url: 'https://pubmed.ncbi.nlm.nih.gov/about/' },
      { text: 'Elsevier. Scopus content coverage.', url: 'https://www.elsevier.com/products/scopus/content' },
      { text: 'Google Scholar Search Help.', url: 'https://scholar.google.com/intl/en/scholar/help.html' },
      { text: 'Think. Check. Submit. — journal checklist.', url: 'https://thinkchecksubmit.org/' },
    ],
  },
];
