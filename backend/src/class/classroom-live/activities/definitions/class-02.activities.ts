// backend/src/class/classroom-live/activities/definitions/class-02.activities.ts
//
// Class 02 · Topic Selection & Literature Review — live activities.
// Keep ids in sync with src/data/fc-batch01/class-02/activities.ts.
//
// Activity 01 and 02 statements are illustrative scenarios written for
// practice — they do not describe specific published studies.
// Activity 03 uses three real, peer-reviewed papers (details on the slide).

import type { ActivityDefinition } from '../activities.definition';

export const CLASS02_ACTIVITIES: ActivityDefinition[] = [
  {
    kind: 'quiz',
    slug: 'fc-batch01-class02-activity1',
    title: 'Activity 01 · Area, Problem or Topic?',
    defaultDurationSec: 240,
    options: [
      { id: 'area', label: 'Area', hint: 'A broad field — too wide to study as it is' },
      { id: 'problem', label: 'Problem', hint: 'A specific issue that needs investigation' },
      { id: 'topic', label: 'Topic', hint: 'A focused, researchable title' },
    ],
    items: [
      {
        id: 'q1',
        text: 'Renewable energy',
        answer: 'area',
        why: 'A whole field with hundreds of possible studies — not yet a problem or a topic.',
      },
      {
        id: 'q2',
        text: 'Early detection of brain tumours from MRI images remains challenging.',
        answer: 'problem',
        why: 'It names a specific difficulty that needs investigation, but not yet how you will study it.',
      },
      {
        id: 'q3',
        text: 'Deep learning-based brain tumour classification using MRI images',
        answer: 'topic',
        why: 'Method + task + data are all named — a focused, researchable title.',
      },
      {
        id: 'q4',
        text: 'Digital marketing',
        answer: 'area',
        why: 'A broad field of business — it must be narrowed to a problem first.',
      },
      {
        id: 'q5',
        text: 'Small online sellers struggle to turn social-media followers into paying customers.',
        answer: 'problem',
        why: 'A real, specific issue — the next step is to decide what exactly to study about it.',
      },
      {
        id: 'q6',
        text: 'Factors influencing university students’ adoption of mobile financial services',
        answer: 'topic',
        why: 'Population, behaviour and focus are clear — ready for research questions.',
      },
    ],
  },
  {
    kind: 'quiz',
    slug: 'fc-batch01-class02-activity2',
    title: 'Activity 02 · Name That Gap',
    defaultDurationSec: 240,
    options: [
      { id: 'knowledge', label: 'Knowledge', hint: 'Important information is still missing' },
      { id: 'methodological', label: 'Methodological', hint: 'Existing methods have limitations' },
      { id: 'population', label: 'Population', hint: 'A group of people is understudied' },
      { id: 'contextual', label: 'Contextual', hint: 'Not studied in this setting' },
      { id: 'empirical', label: 'Empirical', hint: 'A claim lacks evidence' },
    ],
    items: [
      {
        id: 'q1',
        text: 'Studies on mobile-banking adoption mostly surveyed young urban users; older adults in rural areas are rarely included.',
        answer: 'population',
        why: 'A group of people is missing from the evidence.',
      },
      {
        id: 'q2',
        text: 'Every earlier study measured students’ study time with self-report questionnaires; none used objective learning-platform logs.',
        answer: 'methodological',
        why: 'The way earlier studies collected data limits what they can claim.',
      },
      {
        id: 'q3',
        text: 'Ride-sharing safety has been studied in several large cities abroad, but hardly in Dhaka.',
        answer: 'contextual',
        why: 'The problem is known, but this setting has not been studied enough.',
      },
      {
        id: 'q4',
        text: 'Many articles claim AI chatbots improve students’ writing, but few controlled studies have tested the claim.',
        answer: 'empirical',
        why: 'A popular claim without enough empirical evidence behind it.',
      },
      {
        id: 'q5',
        text: 'No published study has yet explained how first-generation university students choose their thesis supervisor.',
        answer: 'knowledge',
        why: 'Basic information about the question is still missing.',
      },
    ],
  },
  {
    kind: 'gap-matrix',
    slug: 'fc-batch01-class02-activity3',
    title: 'Activity 03 · Become a Research Detective',
    defaultDurationSec: 900,
    papers: [
      { id: 'P1', label: 'Cheng et al. (2015) · PLOS ONE' },
      { id: 'P2', label: 'Badža & Barjaktarović (2020) · Applied Sciences' },
      { id: 'P3', label: 'Chakrabarty et al. (2021) · Radiology: AI' },
    ],
    fields: [
      { key: 'area', label: 'Broad research area', maxLength: 80 },
      { key: 'existing', label: 'What have the papers studied?', maxLength: 200 },
      { key: 'methods', label: 'Common methods and data', maxLength: 200 },
      { key: 'findings', label: 'Key findings', maxLength: 200 },
      { key: 'limitations', label: 'Limitations stated by the authors', maxLength: 240, evidence: true },
      { key: 'gap', label: 'Potential research gap', maxLength: 240, evidence: true },
      { key: 'verify', label: 'How will you check the gap is still open?', maxLength: 200 },
      { key: 'topic', label: 'Proposed research topic', maxLength: 160 },
      { key: 'why', label: 'Why is it worth investigating?', maxLength: 200 },
    ],
    modelAnswer: [
      {
        gap: 'Do the models work on new patients and new hospitals?',
        type: 'Methodological / empirical',
        evidence:
          'P2: on the same augmented data, 10-fold accuracy is 96.56% record-wise but 88.48% subject-wise. P1 and P2 use one dataset from two hospitals; P3 says its non-glioma classes need validation on an independent dataset.',
      },
      {
        gap: 'Meningioma is the hardest class to separate.',
        type: 'Knowledge',
        evidence:
          'P2 reports the lowest sensitivity and specificity for meningioma; P1 notes region augmentation increased meningioma–glioma confusion.',
      },
      {
        gap: 'Only one MRI sequence is used.',
        type: 'Methodological',
        evidence:
          'P3 calls a single imaging modality its main limitation; P1 and P2 use only 2D T1-weighted contrast-enhanced slices.',
      },
      {
        gap: 'No data from South Asian hospitals in these three papers.',
        type: 'Contextual / population',
        evidence:
          'P1/P2 data come from two hospitals in China; P3 from US institutions and public datasets. Search newer studies (“Cited by”) before claiming it — it may already be addressed.',
      },
    ],
  },
];
