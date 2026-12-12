// src/data/fc-batch01/class-05/slides.ts
//
// Research Foundation Course — Batch 01 · Session 05 (final session)
// "AI-Powered Research Workflow: Technological Tools and Live Prompt
// Engineering for Researchers"
//
// Follows the course-module topics. Every figure and tool fact on the slides
// is taken from a cited source (publisher, tool's own documentation or a
// peer-reviewed paper). Practice prompts and the illustrative paper graph are
// labelled as such. Tools that conflict with research integrity (AI
// “humanisers” for evading detection, fake-paper generators) are left out on
// purpose.

import type { FcDeckMeta, FcSlide, FcSpeaker } from '../types';
import { fcCourse, speakers } from '../course';
import { CLASS05_ACTIVITY1, CLASS05_ACTIVITY2, CLASS05_ACTIVITY3, CLASS05_ICEBREAKER } from './activities';

export const class05Meta: FcDeckMeta = {
  slug: 'class-05',
  course: `${fcCourse.title} ${fcCourse.year}`,
  batch: fcCourse.batch,
  session: 'Session 05',
  title: 'AI-Powered Research Workflow: Technological Tools and Live Prompt Engineering for Researchers',
  date: 'Saturday, 16 January 2027',
  exitHref: '/fc-batch01',
  printHref: '/fc-batch01/class-05/print',
};

const jahidulKeynote: FcSpeaker = {
  ...speakers.jahidul,
  role: 'Keynote Speaker',
  highlights: [
    { label: 'Doctoral study', value: 'Ph.D. in Applied Computing', detail: 'Georgia Southern University, USA' },
    { label: 'Role at Research Ustad', value: 'Advisor' },
    { label: 'In this course', value: 'Keynote speaker · Session 05', detail: 'Also guest speaker in Session 02' },
  ],
};

const SRC5 = {
  walters: { label: 'Walters & Wilder, Scientific Reports (2023)', url: 'https://doi.org/10.1038/s41598-023-41032-5' },
  cope: { label: 'COPE position statement: Authorship and AI tools', url: 'https://publicationethics.org/cope-position-statements/ai-author' },
  elsevier: { label: 'Elsevier · Generative AI policies for journals', url: 'https://www.elsevier.com/about/policies-and-standards/generative-ai-policies-for-journals' },
  liang: { label: 'Liang et al., Patterns (2023)', url: 'https://doi.org/10.1016/j.patter.2023.100779' },
  perplexity: { label: 'Perplexity docs · Academic filter', url: 'https://docs.perplexity.ai/guides/academic-filter-guide' },
  elicit: { label: 'Elicit Help · Elicit’s source for papers', url: 'https://support.elicit.com/en/articles/553025' },
  consensus: { label: 'Consensus · How Consensus works', url: 'https://consensus.app/home/blog/how-consensus-works/' },
  connected: { label: 'Connected Papers · About', url: 'https://www.connectedpapers.com/about' },
  rabbit: { label: 'ResearchRabbit (now part of Litmaps)', url: 'https://www.researchrabbit.ai/' },
  notebook: { label: 'Google · NotebookLM is now Gemini Notebook (Jul 2026)', url: 'https://blog.google/innovation-and-ai/products/gemini-notebook/notebooklm-gemini-notebook/' },
  notebookLimits: { label: 'NotebookLM Help · Source limits', url: 'https://support.google.com/notebooklm/answer/16269187' },
  cheng: { label: 'Cheng et al., PLoS ONE (2015)', url: 'https://doi.org/10.1371/journal.pone.0140381' },
  deepak: { label: 'Deepak & Ameer, Comput. Biol. Med. (2019)', url: 'https://doi.org/10.1016/j.compbiomed.2019.103345' },
  swati: { label: 'Swati et al., Comput. Med. Imaging Graph. (2019)', url: 'https://doi.org/10.1016/j.compmedimag.2019.05.001' },
  badza: { label: 'Badža & Barjaktarović, Appl. Sci. (2020)', url: 'https://doi.org/10.3390/app10061999' },
};

export const class05Slides: FcSlide[] = [
  /* ================================================================ */
  /* Introduction                                                     */
  /* ================================================================ */
  {
    id: 'cover',
    kind: 'cover',
    label: 'Introduction',
    course: `${fcCourse.title} ${fcCourse.year}`,
    batch: fcCourse.batch,
    session: 'Session 05 · AI-Powered Research Workflow',
    title: 'AI-Powered Research Workflow',
    subtitle: 'Technological tools and live prompt engineering for researchers — used responsibly.',
    date: 'Saturday, 16 January 2027',
    time: '8:00 PM (BST)',
    speakers: [speakers.jahidul.name, speakers.saikat.name],
    background: '/images/fc-batch01/class-05/cover.png',
    notes:
      'Final session. Recap: S01 overview → S02 problem & gap → S03 design → S04 ML experiment. Today: how AI tools can speed up each of those steps — and where they can mislead you.',
  },
  {
    id: 'speakers',
    kind: 'c5-speakers',
    label: 'Meet your speakers',
    eyebrow: 'Your speakers today',
    title: 'Meet the people guiding Session 05',
    speakers: [jahidulKeynote, speakers.saikat],
    notes: 'Roles and designations as listed on the course page.',
  },
  {
    id: 'objectives',
    kind: 'c5-objectives',
    label: 'Learning objectives',
    eyebrow: 'By the end of this session you will…',
    title: 'Eight things you will take home',
    objectives: [
      { text: 'Use AI responsibly — knowing its limits', icon: 'shield' },
      { text: 'Pick the right AI tool for each research task', icon: 'tool' },
      { text: 'Explore ideas and literature with AI assistants', icon: 'bulb' },
      { text: 'Discover papers and evidence with AI search', icon: 'search' },
      { text: 'Read and summarise papers with AI — and check them', icon: 'book' },
      { text: 'Improve your writing without losing integrity', icon: 'edit' },
      { text: 'Organise an AI-assisted research workflow', icon: 'layers' },
      { text: 'Set up ORCID, Google Scholar & ResearchGate', icon: 'user' },
    ],
    footer: 'One topic · three live activities · one live end-to-end demo',
  },
  {
    id: 'icebreaker',
    kind: 'c5-icebreaker',
    label: 'Ice-breaker',
    live: CLASS05_ICEBREAKER,
    title: 'Can AI Help You Become a Better Researcher?',
    topic: 'Machine Learning-Based Brain Tumor Detection Using MRI Images',
    struggles: [
      'Where do I start?',
      'How do I find relevant papers?',
      'How do I identify a research gap?',
      'How do I understand complex articles?',
      'How do I organise a literature review?',
    ],
    question: 'You have an AI research assistant. Which three tasks do you give it first?',
    items: [
      { id: 'start', label: 'Help me decide where to start' },
      { id: 'papers', label: 'Find relevant research papers' },
      { id: 'gaps', label: 'Identify research gaps' },
      { id: 'understand', label: 'Explain complex articles' },
      { id: 'organize', label: 'Organise my literature review' },
      { id: 'write', label: 'Write the paper for me', note: 'Let’s talk about this one' },
    ],
    steps: ['Think', 'Rank on your phone', 'Discuss & share'],
    takeaway: 'AI can help with every step on this list except one — writing your research for you.',
    notes:
      '5 min. Admin → Class 05 → Ice-breaker → Start (2 min). Phones tap three tasks in order (3 points for 1st, 2 for 2nd, 1 for 3rd). Ask the student who chose “Write the paper for me” (if any) to explain — then use it to move to responsible use. Bars and the 1st-choice ring update live.',
  },

  /* ================================================================ */
  /* PART 1 — AI in research & integrity                              */
  /* ================================================================ */
  {
    id: 'part-1',
    kind: 'section',
    label: 'Part 1 · AI in research',
    part: 'Part 01',
    title: 'AI as a Research Assistant',
    subtitle: 'What it can do, what it cannot — and how to ask it well.',
    topics: ['AI in research', 'Responsible use', 'Prompting'],
    illustration: 'compass',
  },
  {
    id: 'landscape',
    kind: 'c5-landscape',
    label: 'AI-powered research',
    eyebrow: 'Topic 1 · Introduction to AI-powered research',
    title: 'AI can support almost every research step',
    areas: [
      { name: 'Idea exploration', icon: 'bulb' },
      { name: 'Topic refinement', icon: 'target' },
      { name: 'Literature discovery', icon: 'search' },
      { name: 'Paper understanding', icon: 'book' },
      { name: 'Evidence extraction', icon: 'list' },
      { name: 'Writing assistance', icon: 'edit' },
      { name: 'Language improvement', icon: 'type' },
      { name: 'Research organisation', icon: 'folder' },
    ],
    traditional: ['Search', 'Read', 'Analyse', 'Organise', 'Write'],
    assisted: ['Explore', 'Discover', 'Read', 'Analyse', 'Organise', 'Write', 'Verify'],
    note: 'AI supports the researcher — it does not replace the researcher.',
    notes: 'Click “Play” to animate both pipelines. Stress the extra first step (Explore) and the extra last step (Verify) — Verify is the step students skip.',
  },
  {
    id: 'responsible',
    kind: 'c5-responsible',
    label: 'Responsible use',
    eyebrow: 'Topic 2 · Responsible use of AI in research',
    title: 'Use AI — but you remain responsible',
    can: [
      'Brainstorm research ideas',
      'Explain difficult concepts',
      'Summarise papers you provide',
      'Improve grammar and clarity',
      'Organise notes',
      'Suggest preliminary keywords',
    ],
    careful: [
      'Fake or non-existent references',
      'Incorrect information',
      'Plagiarism and close paraphrasing',
      'Fabricated data or results',
      'Bias in generated content',
      'Uploading confidential or unpublished data',
    ],
    rules: [
      'Verify every important claim',
      'Check the original source before citing',
      'Never fabricate references or data',
      'Follow your journal’s and institution’s AI policy',
      'Disclose AI use where required',
    ],
    stat: {
      gpt35: 55,
      gpt4: 18,
      label: 'of references in AI-written literature reviews did not exist (636 citations tested)',
      source: SRC5.walters,
    },
    policies: [
      { who: 'COPE', rule: 'AI tools cannot be listed as authors; authors must disclose how they used them.', source: SRC5.cope },
      { who: 'Elsevier', rule: 'A separate AI declaration is required; basic grammar and spelling checks are exempt.', source: SRC5.elsevier },
    ],
    remember: 'The researcher remains responsible for everything in the paper.',
    notes:
      'Click a “careful” card to flip it to its rule. Stat: Walters & Wilder asked ChatGPT for short literature reviews on 42 topics — 55% of GPT-3.5 and 18% of GPT-4 citations were fabricated. Even the better model is wrong often enough that every reference must be checked.',
  },
  {
    id: 'assistants',
    kind: 'c5-assistants',
    label: 'ChatGPT · Gemini · Claude',
    eyebrow: 'Topic 3 · AI assistants for research',
    title: 'ChatGPT, Gemini & Claude: ask, compare, verify',
    tools: [
      { name: 'ChatGPT', url: 'https://chatgpt.com', what: 'General-purpose AI assistant by OpenAI', tone: 'primary' },
      { name: 'Gemini', url: 'https://gemini.google.com', what: 'Google’s AI assistant, linked to Google services', tone: 'secondary' },
      { name: 'Claude', url: 'https://claude.ai', what: 'AI assistant by Anthropic, good with long documents', tone: 'support' },
    ],
    uses: [
      'Brainstorm and narrow a research topic',
      'Draft research questions and objectives',
      'Explain a difficult concept or method',
      'Build a keyword list for database searching',
      'Plan the outline of a literature review',
      'Give feedback on your own draft',
    ],
    criteria: [
      { name: 'Accuracy', check: 'Are the facts correct? Check two against a real source.' },
      { name: 'Relevance', check: 'Does it answer your exact question — or a nearby one?' },
      { name: 'Completeness', check: 'Did it miss an obvious method, dataset or view?' },
      { name: 'Clarity', check: 'Could you explain the answer to a classmate?' },
      { name: 'Source quality', check: 'Does it name sources — and do they really exist?' },
    ],
    tip: 'Ask all three the same question. No single tool is always best — the differences show you what to verify.',
    notes: 'Click each criterion to show what to check. Live option: paste the same question into two tools on screen.',
  },
  {
    id: 'prompting',
    kind: 'c5-prompt',
    label: 'Prompt engineering',
    eyebrow: 'Topic 4 · Prompt engineering for researchers',
    title: 'A good prompt has five parts',
    parts: [
      { id: 'role', name: 'Role', question: 'Who should the AI act as?' },
      { id: 'context', name: 'Context', question: 'What should it know about you?' },
      { id: 'task', name: 'Task', question: 'What exactly should it do?' },
      { id: 'constraints', name: 'Constraints', question: 'What rules must it follow?' },
      { id: 'format', name: 'Output format', question: 'How should the answer look?' },
    ],
    weak: 'Give me research topics about AI.',
    improved: [
      { part: 'role', text: 'Act as an academic research mentor in Computer Science.' },
      { part: 'context', text: 'I am an undergraduate student interested in artificial intelligence and medical image analysis.' },
      {
        part: 'task',
        text: 'Suggest five feasible research topics related to brain MRI analysis. For each topic, provide the research problem, possible objectives, suitable public datasets and the main challenges.',
      },
      { part: 'constraints', text: 'Do not invent findings or references, and do not claim that a topic is novel without evidence.' },
      { part: 'format', text: 'Present the results in a table.' },
    ],
    loop: ['Initial prompt', 'Review the answer', 'Find what is missing', 'Improve the prompt', 'Verify'],
    note: 'Prompting is iterative — the first answer is a draft, not a result.',
    notes: 'Toggle Weak ↔ Improved. In the improved prompt each part lights up in its colour. Then walk around the refinement loop once.',
  },
  {
    id: 'activity-1',
    kind: 'c5-prompt-lab',
    label: 'Activity 01 · Prompt Lab',
    live: CLASS05_ACTIVITY1,
    activity: 1,
    title: 'Prompt Lab: Build the Best Research Prompt',
    instruction: 'Pick one option for each of the five parts. The class builds one prompt together — then we check its quality.',
    minutes: 7,
    scenario: 'You want research topic ideas on brain MRI analysis for your undergraduate thesis.',
    slots: [
      { id: 'role', label: 'Role', options: ['Act as an academic research mentor in Computer Science.', 'You are the world’s greatest professor and you are never wrong.', '(no role)'] },
      { id: 'context', label: 'Context', options: ['I am an undergraduate interested in AI and medical image analysis, with about six months for my thesis.', 'I need a thesis fast.', '(no context)'] },
      {
        id: 'task',
        label: 'Task',
        options: [
          'Suggest five feasible topics on brain MRI analysis; for each give the problem, objectives, a public dataset and the main challenges.',
          'Give me research topics about AI.',
          'Write my literature review with 20 references.',
        ],
      },
      {
        id: 'constraints',
        label: 'Constraints',
        options: ['Do not invent findings or references; say when you are unsure, and do not claim a topic is novel without evidence.', 'Make every topic sound completely novel.', '(no constraints)'],
      },
      { id: 'format', label: 'Output format', options: ['Present the results as a table with one row per topic.', 'One long paragraph.', '(no format)'] },
    ],
    notes:
      '7 min. Admin → Activity 01 → Start (3 min). The class prompt assembles live from the most-picked option in each part. Click “Show quality key” — each option turns green / grey / red with a reason, and the class gets a score. Then copy the class prompt and run it live in ChatGPT or Gemini.',
  },

  /* ================================================================ */
  /* PART 2 — Discover & understand literature                        */
  /* ================================================================ */
  {
    id: 'part-2',
    kind: 'section',
    label: 'Part 2 · Literature tools',
    part: 'Part 02',
    title: 'Discover & Understand Literature',
    subtitle: 'Search, evidence, connections — and reading with AI.',
    topics: ['Perplexity', 'Elicit & Consensus', 'Connected papers', 'NotebookLM'],
    illustration: 'path',
  },
  {
    id: 'perplexity',
    kind: 'c5-tool',
    label: 'Perplexity AI',
    eyebrow: 'Topic 5 · Perplexity AI for literature exploration',
    title: 'Perplexity: answers with sources you can open',
    tools: [{ name: 'Perplexity', url: 'https://www.perplexity.ai', what: 'AI answer engine that searches the web and cites the pages it used', tone: 'support' }],
    how: [
      { title: 'Understand a field fast', text: 'A short overview of a topic you are new to.' },
      { title: 'Find recent studies', text: 'Use the Academic focus to prefer scholarly sources.' },
      { title: 'Follow the links', text: 'Every answer lists its sources — that is the real value.' },
    ],
    example: {
      label: 'Example query',
      text: 'What are the recent deep learning approaches for brain tumor classification using MRI images? Include major methods, datasets, limitations and source links.',
    },
    checks: ['Open the original source', 'Check the authors and year', 'Check the journal or conference', 'Check the DOI resolves', 'Read the paper before citing it'],
    caution: {
      title: 'A source link is not a verified source',
      text: 'The Academic focus prefers scholarly sources but does not guarantee peer-reviewed ones — the summary can still misstate what a paper says.',
    },
    sources: [SRC5.perplexity],
    notes: 'Run the example query live with Academic focus. Open one cited source and check it against the summary sentence that cites it.',
  },
  {
    id: 'evidence',
    kind: 'c5-tool',
    label: 'Elicit & Consensus',
    eyebrow: 'Topic 7 · Elicit & Consensus for evidence-based research',
    title: 'Elicit & Consensus: what does the evidence say?',
    tools: [
      { name: 'Elicit', url: 'https://elicit.com', what: 'Searches 138M+ papers (Semantic Scholar, OpenAlex, PubMed) and extracts details into a table', tone: 'primary' },
      { name: 'Consensus', url: 'https://consensus.app', what: 'Searches 200M+ papers and shows a Yes / No / Possibly meter', tone: 'secondary' },
    ],
    how: [
      { title: 'Ask a research question', text: 'Not keywords — a real question.' },
      { title: 'Compare the studies', text: 'Findings, populations, methods, limitations.' },
      { title: 'Check consistency', text: 'Do most studies agree? Which ones differ, and why?' },
    ],
    example: { label: 'Example question', text: 'Does physical activity improve academic performance among university students?' },
    checks: ['Compare the findings', 'Check how consistent they are', 'Check the study populations', 'Note the limitations', 'Read the key papers yourself'],
    caution: {
      title: 'Association ≠ causation',
      text: 'Many studies show physical activity is associated with better grades. That does not mean it causes them — check the study design.',
    },
    sources: [SRC5.elicit, SRC5.consensus],
    notes:
      'Both tools only cite real papers (they search a paper database), but the extracted claims can still be wrong. Elicit itself recommends using it alongside a database search, not instead of it.',
  },
  {
    id: 'connected',
    kind: 'c5-graph',
    label: 'ResearchRabbit & Connected Papers',
    eyebrow: 'Topic 8 · ResearchRabbit & Connected Papers',
    title: 'One good paper can map a whole field',
    tools: [
      { name: 'Connected Papers', url: 'https://www.connectedpapers.com', what: 'Builds a similarity graph from one paper using co-citation and shared references', tone: 'primary' },
      { name: 'ResearchRabbit', url: 'https://www.researchrabbit.ai', what: 'Collections of seed papers → earlier, later and similar work; now part of Litmaps', tone: 'secondary' },
    ],
    steps: ['Pick one relevant seed paper', 'Find related papers', 'Find earlier and later work', 'Spot influential authors', 'Save the useful papers', 'Build a literature matrix'],
    quote: 'One relevant paper can lead you to a broader research landscape.',
    sources: [SRC5.connected, SRC5.rabbit],
    notes:
      'The graph on screen is illustrative (not real data). Explain the encoding Connected Papers uses: node size = citations, colour = year, distance = similarity (not direct citation). Click nodes to step through the workflow. Live: paste Cheng et al. 2015 into Connected Papers.',
  },
  {
    id: 'notebooklm',
    kind: 'c5-notebook',
    label: 'NotebookLM',
    eyebrow: 'Topic 6 · NotebookLM for paper understanding',
    title: 'NotebookLM: talk to the paper — not the internet',
    tool: { name: 'NotebookLM', url: 'https://notebooklm.google.com', what: 'Answers only from the sources you upload, with citations to the passage', tone: 'primary' },
    rename: 'Since July 2026 it is also called Gemini Notebook — the same product.',
    flow: ['Upload a paper', 'Ask questions', 'Get answers with citations', 'Click the citation & check'],
    questions: [
      { q: 'What problem does this paper address?', field: 'Problem' },
      { q: 'What methodology was used?', field: 'Method' },
      { q: 'Which dataset was used?', field: 'Dataset' },
      { q: 'What are the main findings?', field: 'Findings' },
      { q: 'What limitations are mentioned?', field: 'Limitations' },
      { q: 'What future work is suggested?', field: 'Future work' },
    ],
    paper: {
      citation: 'Deepak & Ameer (2019). Brain tumor classification using deep CNN features via transfer learning.',
      url: 'https://doi.org/10.1016/j.compbiomed.2019.103345',
      summary: {
        Problem: 'Classify brain tumours (glioma, meningioma, pituitary) in MRI when medical images are limited.',
        Method: 'Transfer learning: features from a pre-trained GoogLeNet, classified with softmax, SVM and KNN.',
        Dataset: 'Figshare CE-MRI dataset — 3,064 T1-weighted images from 233 patients.',
        Findings: 'Mean classification accuracy of 98% with patient-level five-fold cross-validation.',
        Limitations: '→ Find it in the Discussion, then click the citation to check.',
        'Future work': '→ Find it in the Conclusion, then click the citation to check.',
      },
    },
    check: 'Check the cited passage, not just the summary. A grounded answer can still be misread.',
    sources: [SRC5.notebook, SRC5.notebookLimits, SRC5.deepak],
    notes:
      'Click each question to fill the summary row. Problem / Method / Dataset / Findings are taken from the paper’s abstract. The last two rows are left for the students on purpose — they must find them in the paper. Each source can be up to 500,000 words or 200 MB.',
  },
  {
    id: 'activity-2',
    kind: 'c5-citations',
    label: 'Activity 02 · Citation Detective',
    live: CLASS05_ACTIVITY2,
    activity: 2,
    title: 'Citation Detective: Would You Cite This?',
    instruction: 'An AI suggested these 8 references. Check each one — Verified or Don’t cite? A browser is allowed.',
    minutes: 8,
    positive: 'Don’t cite',
    negative: 'Verified',
    items: [
      { text: 'Cheng, J., et al. (2015). Enhanced performance of brain tumor classification via tumor region augmentation and partition. PLoS ONE, 10(10), e0140381.', truth: 'ok', cue: 'Real — DOI 10.1371/journal.pone.0140381 resolves to this paper.' },
      { text: 'Rahman, K., & Chen, L. (2021). A hybrid capsule–transformer network achieving 99.9% accuracy for brain tumor MRI classification. IEEE TMI, 40(7), 2201–2214.', truth: 'problem', cue: 'Invented for this exercise — no DOI, no record anywhere, and a too-good-to-be-true number.' },
      { text: 'Deepak, S., & Ameer, P. M. (2019). Brain tumor classification using deep CNN features via transfer learning. Comput. Biol. Med., 111, 103345.', truth: 'ok', cue: 'Real — DOI 10.1016/j.compbiomed.2019.103345.' },
      { text: 'Swati, Z. N. K., et al. (2019). Brain tumor classification for MR images using transfer learning and fine-tuning. Medical Image Analysis, 58, 101–113.', truth: 'problem', cue: 'Real paper, wrong details — it is in Computerized Medical Imaging and Graphics, 75, 34–46.' },
      { text: 'Badža, M. M., & Barjaktarović, M. Č. (2020). Classification of brain tumors from MRI images using a convolutional neural network. Applied Sciences, 10(6), 1999.', truth: 'ok', cue: 'Real — DOI 10.3390/app10061999.' },
      { text: 'Smith, J., Kumar, A., & Lee, H. (2023). BrainNet-X: Explainable deep learning for glioma detection. Nature Medicine, 29(4), 1120–1131.', truth: 'problem', cue: 'Invented for this exercise — its DOI does not resolve.' },
      { text: 'LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521, 436–444.', truth: 'ok', cue: 'Real — DOI 10.1038/nature14539.' },
      { text: 'Walters, W. H., & Wilder, E. I. (2021). Fabrication and errors in the bibliographic citations generated by ChatGPT. Scientific Reports, 13, 14045.', truth: 'problem', cue: 'Real paper, wrong year — 2023. ChatGPT launched in Nov 2022.' },
    ],
    checks: ['Search the exact title in Google Scholar', 'Paste the DOI into doi.org', 'Compare journal, volume and year with the publisher page'],
    footnote: 'Two references were invented for this exercise and two are real papers with wrong details. Never cite the invented ones.',
    notes:
      '8 min. Admin → Activity 02 → Start (4 min). Students may use a browser. Reveal one reference at a time: the bar shows how many said “Don’t cite”; the matrix counts “Don’t cite” as the positive class. Point: the hardest errors are real papers with wrong details — AI makes these too.',
  },

  /* ================================================================ */
  /* PART 3 — Write & present yourself                                */
  /* ================================================================ */
  {
    id: 'part-3',
    kind: 'section',
    label: 'Part 3 · Writing & profiles',
    part: 'Part 03',
    title: 'Write Well & Be Found',
    subtitle: 'Writing tools with integrity — and your researcher identity.',
    topics: ['Writing tools', 'Toolbox', 'Researcher profiles'],
    illustration: 'shield',
  },
  {
    id: 'writing',
    kind: 'c5-writing',
    label: 'Writing tools',
    eyebrow: 'Topic 9 · AI writing & language tools',
    title: 'Better language — not borrowed thinking',
    tools: [
      { name: 'Grammarly', url: 'https://www.grammarly.com', what: 'Grammar, spelling, clarity and tone', tone: 'primary' },
      { name: 'QuillBot', url: 'https://quillbot.com', what: 'Paraphrasing and summarising — use with care', tone: 'secondary' },
      { name: 'Overleaf', url: 'https://www.overleaf.com', what: 'Online LaTeX editor for papers and theses, built for collaboration', tone: 'support' },
      { name: 'Paperpal', url: 'https://paperpal.com', what: 'Academic-writing language checks for manuscripts', tone: 'soft' },
    ],
    dos: ['Use AI to polish your own ideas', 'Keep the original meaning', 'Cite every source you use', 'Read and approve every edit', 'Disclose AI help where required'],
    donts: ['Paraphrase someone’s work without citing it', 'Let a tool add facts or references', 'Present AI-written text as your own', 'Use “humaniser” tools to hide AI use'],
    detector: {
      value: '61%',
      label: 'of essays by non-native English writers (TOEFL) were wrongly flagged as AI-written by GPT detectors',
      source: SRC5.liang,
    },
    quote: 'Better language does not automatically mean better research.',
    sources: [SRC5.liang, SRC5.elsevier],
    notes:
      'Detector point: tools such as ZeroGPT can be wrong in both directions, and they flag non-native writers more often (Liang et al. 2023: 61.22% of TOEFL essays). Write your own text, keep your drafts and disclose AI use — that protects you better than any detector score.',
  },
  {
    id: 'toolbox',
    kind: 'c5-toolbox',
    label: 'Research toolbox',
    eyebrow: 'Your toolbox · by research stage',
    title: 'One tool for each job',
    stages: [
      { name: 'Ideas & questions', icon: 'bulb', tools: ['ChatGPT', 'Gemini', 'Claude'] },
      { name: 'Search & explore', icon: 'search', tools: ['Perplexity', 'Google Scholar', 'SciSpace'] },
      { name: 'Evidence', icon: 'list', tools: ['Elicit', 'Consensus', 'Scite'] },
      { name: 'Connected papers', icon: 'share', tools: ['ResearchRabbit', 'Connected Papers'] },
      { name: 'Reading', icon: 'book', tools: ['NotebookLM', 'Scholarcy', 'Petal'] },
      { name: 'References', icon: 'link', tools: ['Zotero', 'Mendeley', 'Scholar “Cite”'] },
      { name: 'Writing', icon: 'edit', tools: ['Overleaf', 'Google Docs', 'Grammarly', 'Paperpal', 'ProWritingAid'] },
      { name: 'Journal finders', icon: 'target', tools: ['Elsevier', 'Springer Nature', 'IEEE', 'Wiley'] },
      { name: 'Similarity check', icon: 'shield', tools: ['Turnitin', 'iThenticate'] },
      { name: 'Data & code', icon: 'layers', tools: ['Python', 'Jupyter / Colab', 'Kaggle', 'SPSS', 'GitHub', 'Cursor'] },
      { name: 'Presenting', icon: 'award', tools: ['PowerPoint', 'Canva', 'Gamma', 'Piktochart'] },
    ],
    note: 'You do not need all of them. One reliable tool per stage — and you check its output.',
    notes:
      'Built from the course tool list. Deliberately left out: AI “humanisers” (made to evade AI detection) and SCIgen (a generator of fake computer-science papers, not a journal finder). Click a stage to highlight it.',
  },
  {
    id: 'profiles',
    kind: 'c5-profiles',
    label: 'Researcher profiles',
    eyebrow: 'Topic 10 · Building your researcher profile',
    title: 'Be findable: ORCID, Google Scholar, ResearchGate',
    tools: [
      { name: 'ORCID', url: 'https://orcid.org', what: 'A free, permanent ID that links you to your work', why: 'Journals ask for it at submission', tone: 'primary' },
      { name: 'Google Scholar', url: 'https://scholar.google.com', what: 'A public profile of your papers and citations', why: 'Supervisors look here first', tone: 'secondary' },
      { name: 'ResearchGate', url: 'https://www.researchgate.net', what: 'A network to share work and follow researchers', why: 'Connect with people in your field', tone: 'support' },
    ],
    checklist: [
      'Same name on every platform',
      'Correct institutional affiliation',
      'Academic email address',
      'Research interests',
      'Publications added (and checked)',
      'Verified author information',
      'ORCID iD linked everywhere',
    ],
    warning: 'Never claim publications, citations or affiliations that are not yours.',
    notes: 'Tick the checklist live. Option: register an ORCID iD on screen (takes ~2 minutes). Scholar shows “Verified email at …” only with an institutional address.',
  },

  /* ================================================================ */
  /* Live demonstration                                               */
  /* ================================================================ */
  {
    id: 'part-4',
    kind: 'section',
    label: 'Live demonstration',
    part: 'Live demo',
    title: 'From Idea to Literature Review — Live',
    subtitle: 'One topic, seven steps, every claim checked.',
    topics: ['Refine', 'Discover', 'Evidence', 'Connect', 'Understand', 'Organise', 'Write'],
    illustration: 'curiosity',
  },
  {
    id: 'demo',
    kind: 'c5-demo',
    label: 'Live AI-assisted workflow',
    eyebrow: 'Live demonstration · AI-assisted research workflow',
    title: 'One topic, the whole workflow',
    topic: 'Machine Learning-Based Brain Tumor Classification Using MRI Images',
    steps: [
      {
        tool: 'ChatGPT / Gemini',
        url: 'https://chatgpt.com',
        goal: 'Refine the topic and draft research questions',
        prompt:
          'Act as an academic research mentor in medical image analysis. I am an undergraduate interested in machine learning-based brain tumor classification using MRI images. Suggest three focused research questions that are feasible in six months with public data. For each, give the objective, a suitable public dataset and one main challenge. Do not invent references; say when you are unsure. Present the result as a table.',
        show: ['Compare the answer in two tools', 'Pick one question and narrow it', 'Note any claim to verify'],
        verify: 'Any dataset or fact it names — check that it exists.',
      },
      {
        tool: 'Perplexity',
        url: 'https://www.perplexity.ai',
        goal: 'Understand the area and discover sources',
        prompt:
          'What are the main deep learning approaches for brain tumor classification from MRI images? Which public datasets are used most often, and what limitations do studies report? Cite sources.',
        show: ['Switch on the Academic focus', 'Open two cited sources', 'Collect keywords for searching'],
        verify: 'Open each source — does it really say what the summary says?',
      },
      {
        tool: 'Elicit / Consensus',
        url: 'https://elicit.com',
        goal: 'Find studies and compare their evidence',
        prompt: 'Does transfer learning improve brain tumor classification accuracy on MRI datasets with limited images?',
        show: ['Read the top studies’ findings', 'Add columns: dataset, method, accuracy', 'Check populations and limitations'],
        verify: 'Open the key papers — extracted values can be wrong.',
      },
      {
        tool: 'ResearchRabbit / Connected Papers',
        url: 'https://www.connectedpapers.com',
        goal: 'Map related papers from one seed',
        prompt: 'Seed: Cheng et al. (2015), PLoS ONE — doi:10.1371/journal.pone.0140381',
        show: ['Build the graph from the seed', 'Find prior and derivative works', 'Save 4–5 relevant papers'],
        verify: 'Read titles and abstracts — similar is not always relevant.',
      },
      {
        tool: 'NotebookLM',
        url: 'https://notebooklm.google.com',
        goal: 'Read one paper and summarise it',
        prompt:
          'Using only this paper, give a structured summary: problem, methodology, dataset, main findings, limitations and future work. Cite the passage for each point.',
        show: ['Upload one open-access paper', 'Ask the six questions', 'Click citations to check'],
        verify: 'Click every citation — the passage must support the sentence.',
      },
      {
        tool: 'Literature matrix',
        url: 'https://www.zotero.org',
        goal: 'Organise what you read',
        prompt: 'Columns: Author & year · Objective · Methodology · Dataset · Key findings · Limitations',
        show: ['Fill one row per paper', 'Save the PDFs and references in Zotero', 'Look across rows for a gap'],
        verify: 'Every cell comes from the paper — not from an AI summary.',
      },
      {
        tool: 'Overleaf + Grammarly',
        url: 'https://www.overleaf.com',
        goal: 'Draft and polish the review',
        prompt:
          'Write the first paragraph of the literature review yourself in Overleaf, citing the papers from your matrix. Then check grammar and clarity with Grammarly — accept only edits that keep your meaning.',
        show: ['Start from a template', 'Add the references (BibTeX from Zotero)', 'Run a grammar pass'],
        verify: 'Re-read every accepted edit. Disclose AI help where required.',
      },
    ],
    matrix: {
      columns: ['Author & year', 'Objective', 'Methodology', 'Dataset', 'Key findings', 'Limitations'],
      rows: [
        {
          cite: 'Cheng et al. (2015)',
          url: SRC5.cheng.url,
          cells: ['Improve 3-class tumour classification', 'Augmented tumour region + ring-form partition; histogram, GLCM, BoW features', 'Figshare CE-MRI, 3,064 images, 233 patients', 'Accuracy up to 91.28% (BoW)', 'Read §Discussion'],
        },
        {
          cite: 'Deepak & Ameer (2019)',
          url: SRC5.deepak.url,
          cells: ['Classify tumours with limited data', 'Pre-trained GoogLeNet features + SVM / KNN', 'Figshare CE-MRI', 'Mean accuracy 98% (patient-level 5-fold CV)', 'Read §Discussion'],
        },
        {
          cite: 'Swati et al. (2019)',
          url: SRC5.swati.url,
          cells: ['Multi-class classification by transfer learning', 'VGG19 with block-wise fine-tuning', 'Figshare CE-MRI', 'Accuracy 94.82% (5-fold CV)', 'Read §Discussion'],
        },
        {
          cite: 'Badža & Barjaktarović (2020)',
          url: SRC5.badza.url,
          cells: ['A simpler, faster CNN', 'Custom CNN trained from scratch', 'Figshare CE-MRI (imbalanced)', 'Accuracy 96.56% (10-fold CV)', 'Read §Discussion'],
        },
      ],
      note: 'Rows filled from each paper’s abstract. “Limitations” is left for you on purpose — read the paper. Accuracies use different validation schemes, so they are not directly comparable.',
    },
    notes:
      '25–30 min. Step through 1 → 7 with the arrows. Each step: copy the prompt (button), run it live in the tool (open link), show the three things, then say the verification line out loud. At step 6 the matrix fills from four real papers — click a row to open its DOI. Key message: different validation schemes make the accuracies non-comparable, which is itself a research gap.',
  },
  {
    id: 'activity-3',
    kind: 'c5-workflow',
    label: 'Activity 03 · Build a Workflow',
    live: CLASS05_ACTIVITY3,
    activity: 3,
    title: 'Your Turn: Build an AI-Assisted Research Workflow',
    instruction: 'In groups, run the workflow on the topic yourselves. Submit your question, two verified papers, a gap — and what AI got wrong.',
    minutes: 25,
    topic: 'Machine Learning-Based Brain Tumor Classification Using MRI Images',
    tasks: [
      'Refine the topic into one research question',
      'Discover sources with Perplexity',
      'Find evidence with Elicit or Consensus',
      'Find related papers with a citation map',
      'Read one paper with NotebookLM',
      'Fill two rows of a literature matrix',
      'Note a possible gap and the checks you did',
    ],
    discussion: [
      'Which AI tool was most useful? Why?',
      'Which AI output needed verification?',
      'Did any tool give misleading or incomplete information?',
      'How can AI be used without compromising research integrity?',
    ],
    phases: [
      { name: 'Form groups', minutes: '2' },
      { name: 'Run the workflow', minutes: '15' },
      { name: 'Submit', minutes: '3' },
      { name: 'Present', minutes: '5' },
    ],
    notes:
      '25 min. Admin → Activity 03 → Start (20 min). One phone per group. Links must be a DOI or a full URL — the phone checks the format. The board shows each group’s workflow card; click a card to open it while the group presents. The bars underneath show which tool groups chose at each stage.',
  },

  /* ================================================================ */
  /* Wrap-up                                                          */
  /* ================================================================ */
  {
    id: 'wrapup',
    kind: 'c2-wrapup',
    label: 'Key takeaways',
    eyebrow: 'Key takeaways',
    title: 'Work smarter — think for yourself',
    outcomes: [
      'AI can support every stage of research',
      'Good prompts give better, checkable answers',
      'Different tools do different jobs',
      'Every AI output must be verified',
      'Integrity matters more than speed',
      'A clear profile makes your work visible',
    ],
    challenge: [
      'Your research topic',
      'Refined research question',
      'Five relevant papers (original links)',
      'Short summary of each paper',
      'Preliminary research gap',
      'AI tool used at each stage',
      'How you verified the information',
    ],
    finalThought: 'Use AI to work smarter, but use your own critical thinking to conduct better research.',
    notes: 'Take-home: a short report with these seven parts, with the original link to every paper.',
  },
  {
    id: 'closing',
    kind: 'closing',
    label: 'Q&A',
    title: 'Questions & Answers',
    subtitle: 'Thank you for completing the Research Foundation Course.',
    discussion: ['Which AI tool will you try first?', 'Which output would you never use without checking?', 'What is your next research step?'],
    next: {
      label: 'Course complete',
      title: 'Research Foundation Course · Batch 01 — all five sessions done. Keep going, one verified step at a time.',
      date: 'Session 05 · Saturday, 16 January 2027',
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
      { text: 'Badža, M. M., & Barjaktarović, M. Č. (2020). Classification of brain tumors from MRI images using a convolutional neural network. Applied Sciences, 10(6), 1999.', url: SRC5.badza.url },
      { text: 'Cheng, J., Huang, W., Cao, S., et al. (2015). Enhanced performance of brain tumor classification via tumor region augmentation and partition. PLoS ONE, 10(10), e0140381.', url: SRC5.cheng.url },
      { text: 'Committee on Publication Ethics (2023). Authorship and AI tools — COPE position statement.', url: SRC5.cope.url },
      { text: 'Connected Papers. About Connected Papers.', url: SRC5.connected.url },
      { text: 'Consensus. How Consensus works.', url: SRC5.consensus.url },
      { text: 'Deepak, S., & Ameer, P. M. (2019). Brain tumor classification using deep CNN features via transfer learning. Computers in Biology and Medicine, 111, 103345.', url: SRC5.deepak.url },
      { text: 'Elicit. Elicit’s source for papers (Help Center).', url: SRC5.elicit.url },
      { text: 'Elsevier. Generative AI policies for journals.', url: SRC5.elsevier.url },
      { text: 'Google (2026). NotebookLM is now Gemini Notebook.', url: SRC5.notebook.url },
      { text: 'LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521, 436–444.', url: 'https://doi.org/10.1038/nature14539' },
      { text: 'Liang, W., Yuksekgonul, M., Mao, Y., Wu, E., & Zou, J. (2023). GPT detectors are biased against non-native English writers. Patterns, 4(7), 100779.', url: SRC5.liang.url },
      { text: 'Perplexity. Academic filter guide.', url: SRC5.perplexity.url },
      { text: 'Swati, Z. N. K., Zhao, Q., Kabir, M., et al. (2019). Brain tumor classification for MR images using transfer learning and fine-tuning. Computerized Medical Imaging and Graphics, 75, 34–46.', url: SRC5.swati.url },
      { text: 'Walters, W. H., & Wilder, E. I. (2023). Fabrication and errors in the bibliographic citations generated by ChatGPT. Scientific Reports, 13, 14045.', url: SRC5.walters.url },
    ],
  },
];
