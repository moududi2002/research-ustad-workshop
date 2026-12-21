// backend/src/class/classroom-live/activities/definitions/class-03.activities.ts
//
// Class 03 · Research Methodology & Study Design — live activities.
// Four new interaction styles (different from Classes 01–02):
//   path-poll   → every answer becomes a path; the slide draws a live flow (Sankey)
//   speed-quiz  → timed rounds, points for speed, live leaderboard and podium
//   flaw-spot   → tap the flawed lines of a questionnaire; live heat map
//   design-swap → groups design a study, then swap and review another group's
//                 design for reproducibility
// Keep ids in sync with src/data/fc-batch01/class-03/*.ts.
// Scenarios in Activities 01–02 are illustrative practice items.

import type { ActivityDefinition } from '../activities.definition';

export const CLASS03_ACTIVITIES: ActivityDefinition[] = [
  {
    kind: 'path-poll',
    slug: 'fc-batch01-class03-icebreaker',
    title: 'Ice-breaker · How Would You Investigate This?',
    defaultDurationSec: 120,
    steps: [
      {
        id: 'who',
        label: 'Whom would you study?',
        options: [
          { id: 'one-uni', label: 'Students of one university' },
          { id: 'many-uni', label: 'Students of several universities' },
          { id: 'heavy', label: 'Only heavy phone users' },
          { id: 'others', label: 'Teachers or parents' },
        ],
      },
      {
        id: 'info',
        label: 'What information would you collect?',
        options: [
          { id: 'screen', label: 'Screen time & app usage' },
          { id: 'grades', label: 'Grades / CGPA' },
          { id: 'habits', label: 'Sleep & study habits' },
          { id: 'views', label: 'Opinions & experiences' },
        ],
      },
      {
        id: 'decide',
        label: 'How would you decide if phone use affects grades?',
        options: [
          { id: 'compare', label: 'Compare heavy vs light users' },
          { id: 'correlate', label: 'Relate screen time to CGPA' },
          { id: 'experiment', label: 'Experiment: limit phone use' },
          { id: 'ask', label: 'Ask students what they think' },
        ],
      },
      {
        id: 'approach',
        label: 'Choose your approach',
        options: [
          { id: 'A', label: 'A · Questionnaire survey' },
          { id: 'B', label: 'B · Interview students' },
          { id: 'C', label: 'C · Records + usage data' },
          { id: 'D', label: 'D · Combine approaches' },
        ],
      },
    ],
  },
  {
    kind: 'speed-quiz',
    slug: 'fc-batch01-class03-activity1',
    title: 'Activity 01 · Design Match — Speed Round',
    defaultDurationSec: 20,
    items: [
      {
        id: 'q1',
        text: 'Students are randomly assigned to an old or a new teaching method; test scores are compared.',
        options: ['Experimental (RCT)', 'Descriptive survey', 'Case study', 'Exploratory study'],
        answer: 0,
        why: 'The researcher changes one factor and assigns groups at random.',
      },
      {
        id: 'q2',
        text: 'What share of students in Dhaka universities use AI tools right now?',
        options: ['Exploratory study', 'Descriptive survey', 'Experimental study', 'Case study'],
        answer: 1,
        why: 'It describes how common something is at one point in time.',
      },
      {
        id: 'q3',
        text: 'Almost nothing is known about how rickshaw pullers use digital payments. Researchers want first insights.',
        options: ['Experimental study', 'Descriptive survey', 'Exploratory study', 'Cohort study'],
        answer: 2,
        why: 'A new, little-understood problem — explore it first.',
      },
      {
        id: 'q4',
        text: 'An in-depth look at how one university moved all its exams online.',
        options: ['Descriptive survey', 'Experimental study', 'Cohort study', 'Case study'],
        answer: 3,
        why: 'One bounded case, studied in depth in its real setting.',
      },
      {
        id: 'q5',
        text: 'Follow 500 first-year students for four years: does less sleep in year one predict a lower final CGPA?',
        options: ['Prospective cohort study', 'Case study', 'Descriptive survey', 'Exploratory study'],
        answer: 0,
        why: 'A group is followed forward in time.',
      },
      {
        id: 'q6',
        text: 'Which of three machine-learning models predicts diabetes best on the same public dataset?',
        options: ['Case study', 'Experimental model comparison', 'Exploratory study', 'Descriptive survey'],
        answer: 1,
        why: 'Models are compared under the same data split and metrics.',
      },
      {
        id: 'q7',
        text: 'Hospital records from 2018–2023 are used to find factors linked to readmission.',
        options: ['Prospective cohort study', 'Experimental study', 'Retrospective records study', 'Case study'],
        answer: 2,
        why: 'Uses information already collected about past events.',
      },
    ],
  },
  {
    kind: 'flaw-spot',
    slug: 'fc-batch01-class03-activity2',
    title: 'Activity 02 · Fix the Questionnaire',
    defaultDurationSec: 180,
    lines: [
      { id: 'l1', text: 'How many hours per day do you use your smartphone? (0–1 · 1–3 · 3–5 · 5+)', flaw: null, why: 'Clear, with non-overlapping options.' },
      { id: 'l2', text: 'Don’t you agree that smartphones ruin students’ grades?', flaw: 'Leading', why: 'Pushes the respondent toward “yes”. Ask neutrally instead.' },
      { id: 'l3', text: 'How satisfied are you with your phone’s battery and your university’s Wi-Fi?', flaw: 'Double-barrelled', why: 'Two things in one question — split it into two.' },
      { id: 'l4', text: 'Do you use your phone often?', flaw: 'Vague', why: '“Often” means different things to different people — give a time frame or count.' },
      { id: 'l5', text: 'What was your CGPA last semester?', flaw: null, why: 'Specific and answerable (sensitive data — keep it confidential).' },
      { id: 'l6', text: 'Rate your focus while studying: 1 = very poor … 5 = excellent', flaw: null, why: 'Clear scale with labelled ends.' },
      { id: 'l7', text: 'Rate how distracting notifications are: 1 = not at all … 5 = extremely', flaw: 'Inconsistent scale', why: 'Here 5 is bad, in the previous item 5 is good — keep scale directions consistent or recode.' },
      { id: 'l8', text: 'As a responsible student, you never use your phone in class, right?', flaw: 'Loaded', why: 'Invites the socially desirable answer — remove the judgement.' },
    ],
  },
  {
    kind: 'design-swap',
    slug: 'fc-batch01-class03-activity3',
    title: 'Activity 03 · Research Designer — Swap & Review',
    defaultDurationSec: 720,
    scenarios: [
      { id: 'A', label: 'Education', title: 'Factors Influencing Academic Performance Among University Students' },
      { id: 'B', label: 'Artificial Intelligence', title: 'Comparative Performance of Machine Learning Models for Disease Prediction' },
      { id: 'C', label: 'Technology Adoption', title: 'Factors Influencing University Students’ Adoption of AI Tools' },
    ],
    fields: [
      { key: 'rq', label: 'Research question', type: 'text', maxLength: 180 },
      { key: 'approach', label: 'Research approach', type: 'choice', options: ['Quantitative', 'Qualitative', 'Mixed methods'] },
      {
        key: 'design',
        label: 'Study design',
        type: 'choice',
        options: ['Exploratory', 'Descriptive (survey)', 'Experimental / RCT', 'Experimental (model comparison)', 'Case study', 'Cohort / case-control', 'Other'],
      },
      { key: 'population', label: 'Population / dataset', type: 'text', maxLength: 160 },
      { key: 'sampling', label: 'Sample / sampling strategy', type: 'text', maxLength: 160 },
      { key: 'collection', label: 'Data collection', type: 'text', maxLength: 180 },
      { key: 'analysis', label: 'Data analysis', type: 'text', maxLength: 180 },
      {
        key: 'ethics',
        label: 'Ethical considerations (pick at least two)',
        type: 'multi',
        min: 2,
        options: ['Informed consent', 'Privacy & confidentiality', 'Secure data storage', 'Ethics approval', 'Dataset licence / permission', 'No fabrication or falsification'],
      },
    ],
    checks: [
      { id: 'c1', label: 'The research question is clear and answerable' },
      { id: 'c2', label: 'The study design fits the question' },
      { id: 'c3', label: 'We know who / what is studied and how it is selected' },
      { id: 'c4', label: 'We could collect the data the same way' },
      { id: 'c5', label: 'We know exactly which analysis to run' },
    ],
  },
];
