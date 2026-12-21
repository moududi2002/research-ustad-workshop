// backend/src/class/classroom-live/activities/definitions/class-05.activities.ts
//
// Class 05 · AI-Powered Research Workflow — live activities (plug-in kinds).
// Slugs must match src/data/fc-batch01/class-05/activities.ts.
//
// Activity 02 references: the four “ok” references were checked against
// their DOI / publisher pages. Items c2 and c6 were INVENTED for this
// exercise and do not exist; c4 and c8 are real papers cited with wrong
// details (journal / year).

import type { RankPollDefinition } from '../kinds/rank-poll.kind';
import type { PromptBuilderDefinition } from '../kinds/prompt-builder.kind';
import type { HumanClassifierDefinition } from '../kinds/human-classifier.kind';
import type { GroupFormDefinition } from '../kinds/group-form.kind';

export const CLASS05_ICEBREAKER: RankPollDefinition = {
  kind: 'rank-poll',
  slug: 'fc-batch01-class05-icebreaker',
  title: 'Ice-breaker · Can AI Help You Become a Better Researcher?',
  defaultDurationSec: 120,
  question: 'If you had an AI research assistant, which tasks would you give it first?',
  picks: 3,
  items: [
    { id: 'start', label: 'Help me decide where to start' },
    { id: 'papers', label: 'Find relevant research papers' },
    { id: 'gaps', label: 'Identify research gaps' },
    { id: 'understand', label: 'Explain complex articles' },
    { id: 'organize', label: 'Organise my literature review' },
    { id: 'write', label: 'Write the paper for me', note: 'Let’s talk about this one' },
  ],
};

export const CLASS05_ACTIVITY1: PromptBuilderDefinition = {
  kind: 'prompt-builder',
  slug: 'fc-batch01-class05-activity1',
  title: 'Activity 01 · Prompt Lab',
  defaultDurationSec: 180,
  scenario: 'You want research topic ideas on brain MRI analysis for your undergraduate thesis.',
  slots: [
    {
      id: 'role',
      label: 'Role',
      hint: 'Who should the AI be?',
      options: [
        { id: 'r1', text: 'Act as an academic research mentor in Computer Science.', quality: 'good', why: 'A clear, relevant role sets the level and tone.' },
        { id: 'r2', text: 'You are the world’s greatest professor and you are never wrong.', quality: 'risky', why: 'Flattery does not add knowledge — and “never wrong” invites over-confident answers.' },
        { id: 'r3', text: '(no role)', quality: 'weak', why: 'Works, but answers tend to be generic.' },
      ],
    },
    {
      id: 'context',
      label: 'Context',
      hint: 'What should it know about you?',
      options: [
        { id: 'c1', text: 'I am an undergraduate interested in AI and medical image analysis, with about six months for my thesis.', quality: 'good', why: 'Level, interest and time make the suggestions feasible.' },
        { id: 'c2', text: 'I need a thesis fast.', quality: 'weak', why: 'Says nothing about your field, level or resources.' },
        { id: 'c3', text: '(no context)', quality: 'weak', why: 'The AI has to guess who you are.' },
      ],
    },
    {
      id: 'task',
      label: 'Task',
      hint: 'What exactly should it do?',
      options: [
        { id: 't1', text: 'Suggest five feasible topics on brain MRI analysis; for each give the problem, objectives, a public dataset and the main challenges.', quality: 'good', why: 'Specific, bounded and checkable.' },
        { id: 't2', text: 'Give me research topics about AI.', quality: 'weak', why: 'Too broad — you will get a generic list.' },
        { id: 't3', text: 'Write my literature review with 20 references.', quality: 'risky', why: 'Invites fabricated references and is not your own work.' },
      ],
    },
    {
      id: 'constraints',
      label: 'Constraints',
      hint: 'What rules must it follow?',
      options: [
        { id: 'k1', text: 'Do not invent findings or references; say when you are unsure, and do not claim a topic is novel without evidence.', quality: 'good', why: 'Directly reduces hallucinations and over-claiming.' },
        { id: 'k2', text: 'Make every topic sound completely novel.', quality: 'risky', why: 'Pushes the AI to over-claim novelty it cannot verify.' },
        { id: 'k3', text: '(no constraints)', quality: 'weak', why: 'Nothing stops made-up details.' },
      ],
    },
    {
      id: 'format',
      label: 'Output format',
      hint: 'How should the answer look?',
      options: [
        { id: 'f1', text: 'Present the results as a table with one row per topic.', quality: 'good', why: 'Easy to compare and to check.' },
        { id: 'f2', text: 'One long paragraph.', quality: 'weak', why: 'Hard to scan and compare.' },
        { id: 'f3', text: '(no format)', quality: 'weak', why: 'Format will vary from run to run.' },
      ],
    },
  ],
};

export const CLASS05_ACTIVITY2: HumanClassifierDefinition = {
  kind: 'human-classifier',
  slug: 'fc-batch01-class05-activity2',
  title: 'Activity 02 · Citation Detective',
  defaultDurationSec: 240,
  positive: { id: 'problem', label: 'Don’t cite' },
  negative: { id: 'ok', label: 'Verified' },
  items: [
    {
      id: 'c1',
      text: 'Cheng, J., Huang, W., Cao, S., et al. (2015). Enhanced performance of brain tumor classification via tumor region augmentation and partition. PLoS ONE, 10(10), e0140381.',
      truth: 'ok',
      cue: 'Real — DOI 10.1371/journal.pone.0140381 resolves to this paper (and its open dataset on Figshare).',
    },
    {
      id: 'c2',
      text: 'Rahman, K., & Chen, L. (2021). A hybrid capsule–transformer network achieving 99.9% accuracy for brain tumor MRI classification. IEEE Transactions on Medical Imaging, 40(7), 2201–2214.',
      truth: 'problem',
      cue: 'Invented for this exercise. No DOI, no record in Google Scholar or the journal’s archive — and a “too good to be true” number.',
    },
    {
      id: 'c3',
      text: 'Deepak, S., & Ameer, P. M. (2019). Brain tumor classification using deep CNN features via transfer learning. Computers in Biology and Medicine, 111, 103345.',
      truth: 'ok',
      cue: 'Real — DOI 10.1016/j.compbiomed.2019.103345.',
    },
    {
      id: 'c4',
      text: 'Swati, Z. N. K., Zhao, Q., Kabir, M., et al. (2019). Brain tumor classification for MR images using transfer learning and fine-tuning. Medical Image Analysis, 58, 101–113.',
      truth: 'problem',
      cue: 'Real paper, wrong details: it appeared in Computerized Medical Imaging and Graphics, 75, 34–46. Always copy details from the publisher page.',
    },
    {
      id: 'c5',
      text: 'Badža, M. M., & Barjaktarović, M. Č. (2020). Classification of brain tumors from MRI images using a convolutional neural network. Applied Sciences, 10(6), 1999.',
      truth: 'ok',
      cue: 'Real — DOI 10.3390/app10061999 (open access).',
    },
    {
      id: 'c6',
      text: 'Smith, J., Kumar, A., & Lee, H. (2023). BrainNet-X: Explainable deep learning for glioma detection. Nature Medicine, 29(4), 1120–1131. doi:10.1038/s41591-023-99999-x',
      truth: 'problem',
      cue: 'Invented for this exercise. The DOI does not resolve — paste it into doi.org to check.',
    },
    {
      id: 'c7',
      text: 'LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521, 436–444.',
      truth: 'ok',
      cue: 'Real — DOI 10.1038/nature14539.',
    },
    {
      id: 'c8',
      text: 'Walters, W. H., & Wilder, E. I. (2021). Fabrication and errors in the bibliographic citations generated by ChatGPT. Scientific Reports, 13, 14045.',
      truth: 'problem',
      cue: 'Real paper, wrong year: published in 2023. A 2021 paper about ChatGPT is impossible — it launched in November 2022.',
    },
  ],
};

const STAGE_TOOLS = {
  idea: ['ChatGPT', 'Gemini', 'Claude', 'Other'],
  search: ['Perplexity', 'Google Scholar', 'Other'],
  evidence: ['Elicit', 'Consensus', 'Other'],
  connected: ['ResearchRabbit', 'Connected Papers', 'Litmaps', 'Other'],
  reading: ['NotebookLM / Gemini Notebook', 'ChatGPT / Claude with the PDF', 'Read it myself', 'Other'],
  writing: ['Overleaf', 'Grammarly', 'QuillBot', 'Google Docs'],
};
const opts = (labels: string[]) => labels.map((label, i) => ({ id: `o${i + 1}`, label }));

export const CLASS05_ACTIVITY3: GroupFormDefinition = {
  kind: 'group-form',
  slug: 'fc-batch01-class05-activity3',
  title: 'Activity 03 · Build an AI-Assisted Research Workflow',
  defaultDurationSec: 1200,
  intro: 'Topic: Machine Learning-Based Brain Tumor Classification Using MRI Images. One phone per group.',
  titleField: 'name',
  fields: [
    { id: 'name', type: 'text', label: 'Group name', min: 2, max: 40, placeholder: 'e.g. Team Verify' },
    { id: 'question', type: 'text', section: '1 · Idea', label: 'Your refined research question', min: 10, max: 200, placeholder: 'What exactly will you investigate?' },
    { id: 'toolIdea', type: 'choice', label: 'Tool used to refine the idea', options: opts(STAGE_TOOLS.idea) },
    { id: 'toolSearch', type: 'choice', section: '2 · Discover', label: 'Tool used for literature discovery', options: opts(STAGE_TOOLS.search) },
    { id: 'toolEvidence', type: 'choice', label: 'Tool used for evidence', options: opts(STAGE_TOOLS.evidence) },
    { id: 'toolConnected', type: 'choice', label: 'Tool used for connected papers', options: opts(STAGE_TOOLS.connected) },
    { id: 'paper1', type: 'text', section: '3 · Verified papers', label: 'Paper 1 — title', min: 5, max: 220 },
    { id: 'link1', type: 'link', label: 'Paper 1 — DOI or official link', placeholder: '10.xxxx/… or https://…' },
    { id: 'paper2', type: 'text', label: 'Paper 2 — title', min: 5, max: 220 },
    { id: 'link2', type: 'link', label: 'Paper 2 — DOI or official link', placeholder: '10.xxxx/… or https://…' },
    { id: 'toolReading', type: 'choice', section: '4 · Understand', label: 'How did you read paper 1?', options: opts(STAGE_TOOLS.reading) },
    { id: 'gap', type: 'text', label: 'A possible research gap you noticed', min: 5, max: 200 },
    {
      id: 'verified',
      type: 'multi',
      section: '5 · Verify',
      label: 'Which checks did you do?',
      min: 2,
      options: [
        { id: 'v1', label: 'Opened the original paper' },
        { id: 'v2', label: 'Checked the DOI resolves' },
        { id: 'v3', label: 'Checked authors & year' },
        { id: 'v4', label: 'Checked the journal / venue' },
        { id: 'v5', label: 'Compared two AI tools' },
        { id: 'v6', label: 'Read the abstract & method' },
      ],
    },
    { id: 'wrong', type: 'text', label: 'What did an AI tool get wrong — or need checking?', min: 3, max: 200 },
    { id: 'toolWriting', type: 'choice', section: '6 · Write', label: 'Tool you would write in', options: opts(STAGE_TOOLS.writing) },
  ],
};

export const CLASS05_ACTIVITIES = [CLASS05_ICEBREAKER, CLASS05_ACTIVITY1, CLASS05_ACTIVITY2, CLASS05_ACTIVITY3];
