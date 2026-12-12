// src/data/fc-batch01/class-04/slides.ts
//
// Research Foundation Course — Batch 01 · Session 04
// "Introducing AI/ML, Data Science, Data Analytics using Python: Experimental Design"
//
// Follows the course-module topics. Every number on the slides comes from a
// cited source or from running the demo notebook on the real dataset
// (public/fc-batch01/class-04/session04-live-demo.ipynb). Practice examples
// are labelled as illustrative.

import type { FcDeckMeta, FcSlide, FcSpeaker } from '../types';
import { fcCourse, speakers } from '../course';
import { CLASS04_ACTIVITY1, CLASS04_ACTIVITY2, CLASS04_ICEBREAKER } from './activities';

export const class04Meta: FcDeckMeta = {
  slug: 'class-04',
  course: `${fcCourse.title} ${fcCourse.year}`,
  batch: fcCourse.batch,
  session: 'Session 04',
  title: 'Introducing AI/ML, Data Science and Data Analytics using Python: Experimental Design',
  date: 'Saturday, 9 January 2027',
  exitHref: '/fc-batch01',
  printHref: '/fc-batch01/class-04/print',
};

const anichurGuest: FcSpeaker = {
  ...speakers.anichur,
  role: 'Guest Speaker',
  highlights: speakers.anichur.highlights.slice(0, 3),
};

const REPO = 'moududi2002/Research-Ustad-Class';
const NOTEBOOK_PATH = 'public/fc-batch01/class-04/session04-live-demo.ipynb';

const SRC4 = {
  aima: { label: 'Russell & Norvig, AI: A Modern Approach, 4th ed. (2020)' },
  mitchell: { label: 'Mitchell, Machine Learning (1997)' },
  lecun: { label: 'LeCun, Bengio & Hinton, Nature (2015)', url: 'https://doi.org/10.1038/nature14539' },
  chollet: { label: 'Chollet, Deep Learning with Python, 2nd ed. (2021)' },
  dbir: { label: 'Verizon 2025 Data Breach Investigations Report', url: 'https://www.verizon.com/business/resources/reports/dbir/' },
  octoverse: { label: 'GitHub Octoverse 2024', url: 'https://github.blog/news-insights/octoverse/octoverse-2024/' },
  sklearn: { label: 'Pedregosa et al., JMLR (2011)', url: 'https://jmlr.org/papers/v12/pedregosa11a.html' },
  kapoor: { label: 'Kapoor & Narayanan, Patterns (2023)', url: 'https://doi.org/10.1016/j.patter.2023.100804' },
  raschka: { label: 'Raschka, arXiv:1811.12808 (2018)', url: 'https://arxiv.org/abs/1811.12808' },
  sokolova: { label: 'Sokolova & Lapalme, Inf. Process. Manag. (2009)', url: 'https://doi.org/10.1016/j.ipm.2009.03.002' },
  pima: { label: 'Smith et al. (1988) · Pima Indians Diabetes data', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2245318/' },
  phishing: { label: 'Mohammad & McCluskey · UCI Phishing Websites', url: 'https://doi.org/10.24432/C51W2X' },
  figshare: { label: 'Cheng · Figshare brain tumor dataset', url: 'https://figshare.com/articles/dataset/brain_tumor_dataset/1512427' },
};

export const class04Slides: FcSlide[] = [
  /* ================================================================ */
  /* Introduction                                                     */
  /* ================================================================ */
  {
    id: 'cover',
    kind: 'cover',
    label: 'Introduction',
    course: `${fcCourse.title} ${fcCourse.year}`,
    batch: fcCourse.batch,
    session: 'Session 04 · AI, ML & Experimental Research',
    title: 'Introducing AI/ML, Data Science and Data Analytics using Python',
    subtitle: 'Experimental design — from a dataset to a fair evaluation.',
    date: 'Saturday, 9 January 2027',
    time: '8:00 PM (BST)',
    speakers: [speakers.mahir.name, speakers.tashrif.name, speakers.anichur.name],
    background: '/images/fc-batch01/class-04/cover.png',
    notes:
      'Recap: Session 03 = how to design a study. Today the study is an ML experiment: data → model → evaluation. No heavy maths or programming — the goal is to understand the workflow and see it run once.',
  },
  {
    id: 'speakers',
    kind: 'c4-speakers',
    label: 'Meet your speakers',
    eyebrow: 'Your speakers today',
    title: 'Meet the people guiding Session 04',
    speakers: [speakers.mahir, speakers.tashrif, anichurGuest],
    notes: 'Roles as listed on the course page. Mahir and Tashrif co-authored arXiv:2503.04783 (DeepSeek vs ChatGPT vs Gemini) with Anichur Rahman.',
  },
  {
    id: 'objectives',
    kind: 'c4-objectives',
    label: 'Learning objectives',
    eyebrow: 'By the end of this session you will…',
    title: 'Seven things you will take home',
    objectives: [
      { text: 'Tell AI, machine learning and deep learning apart', icon: 'cpu' },
      { text: 'Spot research opportunities in AI, ML & cybersecurity', icon: 'search' },
      { text: 'Read a dataset: features, labels, preprocessing', icon: 'database' },
      { text: 'Explain the stages of an ML experiment', icon: 'layers' },
      { text: 'Use training, validation and test sets correctly', icon: 'activity' },
      { text: 'Interpret accuracy, precision, recall and F1', icon: 'chart' },
      { text: 'Follow a simple Python analysis workflow', icon: 'code' },
    ],
    footer: 'Two live activities · one live Python demo · no heavy maths',
  },
  {
    id: 'icebreaker',
    kind: 'c4-icebreaker',
    label: 'Ice-breaker',
    live: CLASS04_ICEBREAKER,
    title: 'Can Machines Think and Learn?',
    intro: 'Imagine one computer system that can…',
    systems: [
      { id: 'cat', label: 'Recognise a cat in an image', icon: 'image' },
      { id: 'spam', label: 'Predict whether an email is spam', icon: 'mail' },
      { id: 'network', label: 'Detect suspicious network activity', icon: 'shield' },
      { id: 'disease', label: 'Predict a patient’s disease risk', icon: 'heart' },
    ],
    questions: [
      'How does a computer learn to do these tasks?',
      'Does a computer understand information like a human?',
      'Which data would each system need?',
    ],
    steps: ['Think', 'Answer on your phone', 'Discuss & share'],
    learnOptions: [
      'A programmer writes a rule for every case',
      'It learns patterns from many labelled examples',
      'It searches the internet for each answer',
      'It thinks and reasons the way we do',
    ],
    learnBest: 1,
    dataOptions: ['Photos labelled cat / not cat', 'Emails marked spam / not spam', 'Network logs labelled normal / attack', 'Patient records with diagnoses'],
    understandEnds: ['Not at all', 'Exactly like us'],
    notes:
      '5 min. Admin → Class 04 → Ice-breaker → Start (2.5 min). Three panels fill live: learning (bars), “understand like us?” (0–10 dots), data matrix. Ask one student from each end of the 0–10 scale to explain. Then “Show answer key”. Point: a model finds statistical patterns — it does not “understand” like a person.',
  },

  /* ================================================================ */
  /* PART 1 — AI, ML & DL                                             */
  /* ================================================================ */
  {
    id: 'part-1',
    kind: 'section',
    label: 'Part 1 · AI, ML & DL',
    part: 'Part 01',
    title: 'AI, Machine Learning & Deep Learning',
    subtitle: 'What they are — and where the research is.',
    topics: ['AI', 'ML & DL', 'Opportunities'],
    illustration: 'curiosity',
  },
  {
    id: 'ai',
    kind: 'c4-ai',
    label: 'What is AI?',
    eyebrow: 'Introduction to artificial intelligence',
    title: 'What is artificial intelligence?',
    definition: 'A field of computer science that builds systems able to do tasks that normally need human intelligence.',
    applications: [
      { name: 'Natural language processing', example: 'Chatbots, translation', icon: 'message' },
      { name: 'Computer vision', example: 'Face and object recognition', icon: 'eye' },
      { name: 'Speech recognition', example: 'Voice typing, assistants', icon: 'mic' },
      { name: 'Recommendation systems', example: 'YouTube, online shops', icon: 'thumbs' },
      { name: 'Autonomous systems', example: 'Self-driving, drones', icon: 'truck' },
      { name: 'Decision support', example: 'Diagnosis, fraud alerts', icon: 'activity' },
    ],
    everyday: ['ChatGPT & Gemini', 'Google Maps', 'Face unlock', 'YouTube recommendations', 'Smart assistants'],
    keyIdea: 'AI lets machines perform tasks we call “intelligent”.',
    sources: [SRC4.aima],
    notes: 'Click a card to highlight it. Ask: which of the “everyday” tools did you use today?',
  },
  {
    id: 'ai-ml-dl',
    kind: 'c4-nested',
    label: 'AI ⊃ ML ⊃ DL',
    eyebrow: 'Understanding AI, ML and DL',
    title: 'How are they connected?',
    layers: [
      { name: 'Artificial intelligence', short: 'AI', definition: 'The broad field of building intelligent systems — rules, search, planning or learning.', example: 'A virtual assistant' },
      { name: 'Machine learning', short: 'ML', definition: 'A subset of AI: computers learn patterns from data instead of being programmed for every case.', example: 'Predicting house prices from past sales' },
      { name: 'Deep learning', short: 'DL', definition: 'A subset of ML: multi-layer neural networks learn complex patterns from large data.', example: 'Finding tumours in medical images' },
    ],
    programming: {
      traditional: ['Rules', 'Data', 'Answers'],
      ml: ['Data', 'Answers', 'Rules'],
    },
    remember: 'DL ⊂ ML ⊂ AI — every deep-learning model is machine learning, not the other way round.',
    sources: [SRC4.mitchell, SRC4.lecun, SRC4.chollet],
    notes: 'Click each ring. Then the right panel: traditional programming = we write the rules; ML = we give data + answers and the computer finds the rules.',
  },
  {
    id: 'opportunities',
    kind: 'c4-opportunities',
    label: 'Research opportunities',
    eyebrow: 'Research opportunities in AI, ML & cybersecurity',
    title: 'Where can you do research?',
    areas: [
      { name: 'AI & ML', icon: 'cpu', topics: ['Medical image classification', 'Disease prediction', 'Natural language processing', 'Recommendation systems', 'Human activity recognition'] },
      { name: 'Deep learning', icon: 'layers', topics: ['Brain tumour detection from MRI', 'Object detection', 'Image segmentation', 'Speech & emotion recognition'] },
      { name: 'Cybersecurity', icon: 'lock', topics: ['Intrusion detection systems', 'Phishing website detection', 'Malware classification', 'Network traffic anomaly detection', 'ML-based threat detection'] },
    ],
    question: 'How can machine learning improve the accuracy and efficiency of detecting cybersecurity threats?',
    stat: { value: '60%', label: 'of 12,195 confirmed breaches involved a human element — e.g. falling for phishing', source: SRC4.dbir },
    sources: [SRC4.dbir],
    notes: 'Click an area to focus. The stat explains why phishing detection is a live research problem (and leads into Activity 01).',
  },

  /* ================================================================ */
  /* PART 2 — Data science with Python                                */
  /* ================================================================ */
  {
    id: 'part-2',
    kind: 'section',
    label: 'Part 2 · Data with Python',
    part: 'Part 02',
    title: 'Data Science & Data Analytics with Python',
    subtitle: 'Datasets, features, labels and clean data.',
    topics: ['Python', 'Datasets', 'Preprocessing'],
    illustration: 'compass',
  },
  {
    id: 'python',
    kind: 'c4-python',
    label: 'Data science with Python',
    eyebrow: 'Introduction to data science & analytics using Python',
    title: 'Why Python for research?',
    dataScience: 'Combines statistics, programming and domain knowledge to extract insight from data.',
    dataAnalytics: 'Examines data to find patterns, trends and useful information.',
    why: 'Simple to read, free, and a huge scientific ecosystem.',
    libraries: [
      { name: 'NumPy', role: 'Numerical computing', code: 'np.mean(x)' },
      { name: 'Pandas', role: 'Data tables & analysis', code: 'pd.read_csv("data.csv")' },
      { name: 'Matplotlib', role: 'Visualisation', code: 'plt.hist(x)' },
      { name: 'Seaborn', role: 'Statistical plots', code: 'sns.boxplot(data=df)' },
      { name: 'Scikit-learn', role: 'Machine learning', code: 'model.fit(X, y)' },
    ],
    workflow: ['Collect', 'Clean', 'Analyse', 'Visualise', 'Interpret'],
    stat: { value: '#1', label: 'Python became the most-used language on GitHub in 2024, driven by data science and AI', source: SRC4.octoverse },
    sources: [SRC4.octoverse, SRC4.sklearn],
    notes: 'Hover a library to see a one-line example. No need to teach syntax — the demo will show it in action.',
  },
  {
    id: 'dataset',
    kind: 'c4-dataset',
    label: 'Datasets',
    eyebrow: 'Understanding datasets',
    title: 'Anatomy of a dataset',
    definition: 'A structured collection of data used for analysis, experiments or building models.',
    terms: [
      { id: 'observation', name: 'Observation / sample', text: 'One record — one row' },
      { id: 'feature', name: 'Feature (X)', text: 'An input the model uses' },
      { id: 'label', name: 'Label (y)', text: 'The target to predict' },
      { id: 'dataset', name: 'Dataset', text: 'All observations together' },
    ],
    table: {
      columns: ['Study hours', 'Attendance', 'Previous GPA', 'Result'],
      rows: [
        [3, '85%', 3.2, 'Pass'],
        [1, '60%', 2.1, 'Fail'],
        [5, '95%', 3.8, 'Pass'],
      ],
      label: 'Result',
    },
    footnote: 'Illustrative example.',
    notes: 'Click each term — the table highlights a row, the feature columns, the label column or everything.',
  },
  {
    id: 'preprocessing',
    kind: 'c4-preprocess',
    label: 'Data preprocessing',
    eyebrow: 'Data preprocessing',
    title: 'Prepare the data before you model it',
    steps: [
      { id: 'missing', name: 'Missing values', what: 'Fill or remove empty cells', before: 'BMI = —', after: 'BMI = 32.3 (median)' },
      { id: 'duplicates', name: 'Duplicates', what: 'Drop repeated records', before: '2 identical rows', after: '1 row' },
      { id: 'outliers', name: 'Outliers', what: 'Check extreme values', before: 'Age = 230', after: 'Flag & check' },
      { id: 'encoding', name: 'Encoding', what: 'Turn categories into numbers', before: 'sex = F / M', after: 'sex_F = 1 / 0' },
      { id: 'scaling', name: 'Feature scaling', what: 'Put features on one scale', before: 'Income 45,000 · Age 21', after: '0.62 · −1.1' },
      { id: 'transform', name: 'Transformation', what: 'Reshape skewed data', before: 'Insulin: long tail', after: 'log(Insulin)' },
    ],
    keyIdea: 'Poor-quality data → unreliable findings.',
    realExample: {
      text: 'The Pima diabetes data’s original description says “missing values: none” — yet 374 rows have Insulin = 0, which really means “not measured”.',
      source: SRC4.pima,
    },
    notes: 'Click each step to see before → after (illustrative values). The real example comes back in the live demo.',
  },

  /* ================================================================ */
  /* PART 3 — Experimental design & evaluation                        */
  /* ================================================================ */
  {
    id: 'part-3',
    kind: 'section',
    label: 'Part 3 · Experiments',
    part: 'Part 03',
    title: 'Experimental Design & Evaluation',
    subtitle: 'A fair test of a model.',
    topics: ['Design', 'Split', 'Metrics'],
    illustration: 'path',
  },
  {
    id: 'experiment',
    kind: 'c4-experiment',
    label: 'Experimental design',
    eyebrow: 'Experimental design in research',
    title: 'Plan the experiment before you run it',
    definition: 'A systematic plan for how to run an experiment, collect data and test a hypothesis or research question.',
    components: ['Research problem', 'Question or hypothesis', 'Dataset & source', 'Experimental setup', 'Baseline method', 'Proposed method', 'Evaluation metrics', 'Result analysis'],
    example: {
      problem: 'Existing approaches may struggle to detect phishing websites accurately.',
      question: 'Can a machine-learning model improve phishing website detection?',
      plan: ['Collect a labelled phishing dataset', 'Preprocess the data', 'Select relevant features', 'Train an ML model', 'Evaluate its performance', 'Compare with a baseline'],
    },
    important: 'A good experiment is reproducible, fair and scientifically justified.',
    notes: 'Stress “baseline”: without one you cannot say your model is better. Link back to Session 03 — this is a methodology section for an ML study.',
  },
  {
    id: 'split',
    kind: 'c4-split',
    label: 'Train · validate · test',
    eyebrow: 'Features, labels, training, validation & testing',
    title: 'How does a model learn — and how do we test it?',
    features: 'Features (X) — the input information',
    labels: 'Labels (y) — the correct answers to predict',
    parts: [
      { name: 'Training', share: 70, use: 'The model learns from it' },
      { name: 'Validation', share: 15, use: 'Tune settings, compare models' },
      { name: 'Test', share: 15, use: 'Final check on unseen data — once' },
    ],
    total: 1000,
    workflow: ['Dataset', 'Preprocess', 'Train', 'Validate', 'Final test', 'Evaluate'],
    fit: [
      { name: 'Underfitting', text: 'Too simple — misses the pattern' },
      { name: 'Good fit', text: 'Learns the pattern, works on new data' },
      { name: 'Overfitting', text: 'Memorises training data, fails on new data' },
    ],
    leakage: { value: '294', label: 'papers in 17 fields were affected by data leakage — test information sneaking into training', source: SRC4.kapoor },
    note: '70 : 15 : 15 is an example, not a rule.',
    notes: 'Drag the complexity slider: training error keeps falling, validation error turns back up → overfitting. Golden rule: touch the test set once, at the end.',
  },
  {
    id: 'activity-1',
    kind: 'c4-classifier',
    label: 'Activity 01 · You Are the Model',
    live: CLASS04_ACTIVITY1,
    activity: 1,
    title: 'You Are the Model: Phishing or Legitimate?',
    instruction: 'Label 8 links on your phone. Then the class becomes one classifier — and we measure it.',
    minutes: 6,
    positive: 'Phishing',
    negative: 'Legitimate',
    items: [
      { text: 'https://www.ustadbank.com.bd/login', truth: 'legit', cue: 'The bank’s own domain, HTTPS, a short clean path.' },
      { text: 'http://203.0.113.24/ustadbank/login.php', truth: 'phish', cue: 'A raw IP address instead of a domain name.' },
      { text: 'https://ustadbank.com.bd.account-verify.top/signin', truth: 'phish', cue: 'The bank’s name is only a sub-domain — the real domain is account-verify.top.' },
      { text: 'https://login.ustadbank.com.bd/', truth: 'legit', cue: 'A sub-domain of the bank’s own domain.' },
      { text: 'https://ustad-bank-kyc-update.com/secure', truth: 'phish', cue: 'A look-alike domain with hyphens. HTTPS alone proves nothing.' },
      { text: 'https://www.ustadbank.com.bd/offers/eid-2027', truth: 'legit', cue: 'The bank’s own domain with an ordinary path.' },
      { text: 'http://ustadbank.com.bd@198.51.100.7/verify', truth: 'phish', cue: 'Everything before “@” is ignored — the browser goes to 198.51.100.7.' },
      { text: 'https://www.ustadbank.com.bd/help/contact-us', truth: 'legit', cue: 'The bank’s own domain, nothing unusual.' },
    ],
    footnote: 'UstadBank is fictional. Cues follow features of the UCI phishing dataset.',
    notes:
      '6 min. Admin → Activity 01 → Start (3 min). Phones label all 8 links. Then click each link (or “Reveal all”) — the class confusion matrix and metrics build up live. Phones show each student’s own matrix. Lead into the next slide: “What do these four numbers mean?”',
  },
  {
    id: 'metrics',
    kind: 'c4-metrics',
    label: 'Model evaluation',
    eyebrow: 'Model evaluation',
    title: 'How do we measure performance?',
    intro: 'Judge a model on unseen data — with the metric that fits the problem.',
    metrics: [
      { name: 'Accuracy', formula: '(TP + TN) / all', question: 'How many predictions are correct overall?' },
      { name: 'Precision', formula: 'TP / (TP + FP)', question: 'Of the predicted positives, how many are real?' },
      { name: 'Recall', formula: 'TP / (TP + FN)', question: 'Of the real positives, how many did we find?' },
      { name: 'F1-score', formula: '2 · P · R / (P + R)', question: 'One number balancing precision and recall' },
    ],
    presets: [
      { name: 'Demo model (real)', tp: 27, fp: 18, fn: 27, tn: 82, note: 'Logistic regression on 154 test patients — see the live demo.' },
      { name: '“Always healthy”', tp: 0, fp: 0, fn: 54, tn: 100, note: 'The real baseline: 65% accurate, yet finds no patient with diabetes.' },
      { name: 'Rare disease', tp: 0, fp: 0, fn: 1, tn: 99, note: 'Illustrative: 99% accuracy, 0% recall — the accuracy paradox.' },
    ],
    important: 'The right metric depends on the problem and the cost of each error.',
    sources: [SRC4.sokolova],
    notes: 'Click the presets, then drag the cells. Disease detection: a missed patient (FN) is costly → watch recall. Spam filter: a lost real email (FP) is costly → watch precision.',
  },

  /* ================================================================ */
  /* Live demonstration                                               */
  /* ================================================================ */
  {
    id: 'part-demo',
    kind: 'section',
    label: 'Live demo',
    part: 'Live demo',
    title: 'A Simple Python Data-Analysis Workflow',
    subtitle: 'One real dataset · nine cells · from CSV to evaluation.',
    topics: ['Load', 'Explore', 'Evaluate'],
    illustration: 'compass',
  },
  {
    id: 'demo',
    kind: 'c4-demo',
    label: 'Live demo · Python',
    eyebrow: 'Live demonstration',
    title: 'Can routine measurements predict diabetes?',
    colabUrl: `https://colab.research.google.com/github/${REPO}/blob/main/${NOTEBOOK_PATH}`,
    notebookUrl: '/fc-batch01/class-04/session04-live-demo.ipynb',
    csvUrl: '/fc-batch01/class-04/diabetes.csv',
    dataset: {
      name: 'Pima Indians Diabetes',
      facts: ['768 women, 21+', '8 measurements', 'Outcome 1 = diabetes'],
      source: SRC4.pima,
    },
    cells: [
      {
        title: 'Load the CSV',
        code: 'import pandas as pd\ndf = pd.read_csv("diabetes.csv")\ndf.head()',
        output: {
          type: 'table',
          columns: ['Pregnancies', 'Glucose', 'BloodPressure', 'SkinThickness', 'Insulin', 'BMI', 'DiabetesPedigreeFunction', 'Age', 'Outcome'],
          rows: [
            [6, 148, 72, 35, 0, 33.6, 0.627, 50, 1],
            [1, 85, 66, 29, 0, 26.6, 0.351, 31, 0],
            [8, 183, 64, 0, 0, 23.3, 0.672, 32, 1],
            [1, 89, 66, 23, 94, 28.1, 0.167, 21, 0],
            [0, 137, 40, 35, 168, 43.1, 2.288, 33, 1],
          ],
        },
        say: 'head() shows the first five rows. Each row is one patient (observation).',
      },
      {
        title: 'Explore: shape & info()',
        code: 'df.shape\ndf.info()',
        output: {
          type: 'text',
          text: '(768, 9)\n\nRangeIndex: 768 entries, 0 to 767\nData columns (total 9 columns):\n Pregnancies      768 non-null  int64\n Glucose          768 non-null  int64\n BloodPressure    768 non-null  int64\n …\n Outcome          768 non-null  int64\ndtypes: float64(2), int64(7)',
        },
        say: '768 rows, 9 columns, every column 768 non-null — looks complete. Is it?',
      },
      {
        title: 'Check missing values',
        code: 'df.isna().sum()',
        output: { type: 'text', text: 'Pregnancies               0\nGlucose                   0\nBloodPressure             0\nSkinThickness             0\nInsulin                   0\nBMI                       0\nDiabetesPedigreeFunction  0\nAge                       0\nOutcome                   0' },
        say: 'Zero missing values… according to pandas.',
      },
      {
        title: 'Look closer: impossible zeros',
        code: 'cols = ["Glucose", "BloodPressure",\n        "SkinThickness", "Insulin", "BMI"]\n(df[cols] == 0).sum()',
        output: {
          type: 'bars',
          title: 'Rows with a value of 0',
          bars: [
            { label: 'Glucose', value: 5, tone: 'a' },
            { label: 'BloodPressure', value: 35, tone: 'a' },
            { label: 'SkinThickness', value: 227, tone: 'b' },
            { label: 'Insulin', value: 374, tone: 'b' },
            { label: 'BMI', value: 11, tone: 'a' },
          ],
        },
        say: 'A blood pressure of 0 is impossible: these zeros are hidden missing values. We replace them with NaN.',
      },
      {
        title: 'Visualise',
        code: 'df["Outcome"].value_counts().plot.bar()\nplt.hist(df[df.Outcome == 0]["Glucose"])\nplt.hist(df[df.Outcome == 1]["Glucose"])',
        output: {
          type: 'hist',
          title: 'Glucose by outcome (500 without · 268 with diabetes)',
          bins: [40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200],
          series: [
            { name: 'No diabetes (0)', tone: 'a', counts: [1, 3, 7, 24, 59, 84, 89, 68, 66, 34, 25, 19, 7, 4, 3, 4] },
            { name: 'Diabetes (1)', tone: 'b', counts: [0, 0, 0, 1, 4, 9, 28, 26, 36, 27, 29, 22, 24, 21, 25, 14] },
          ],
        },
        say: 'Patients with diabetes have higher glucose (median 140 vs 107) — but the groups overlap. And the classes are imbalanced: 500 vs 268.',
      },
      {
        title: 'Features (X) and label (y)',
        code: 'X = df.drop(columns="Outcome")\ny = df["Outcome"]\nX.shape, y.shape',
        output: { type: 'text', text: '((768, 8), (768,))' },
        say: 'Eight features in, one label out.',
      },
      {
        title: 'Train–test split',
        code: 'from sklearn.model_selection import train_test_split\nX_train, X_test, y_train, y_test = train_test_split(\n    X, y, test_size=0.2, stratify=y, random_state=42)',
        output: { type: 'text', text: 'train: (614, 8)   test: (154, 8)' },
        say: '80 % to learn, 20 % kept unseen. stratify keeps the 65 / 35 balance in both; random_state makes it reproducible.',
      },
      {
        title: 'Baseline, then a simple model',
        code: 'baseline = DummyClassifier(strategy="most_frequent")\nmodel = make_pipeline(SimpleImputer(strategy="median"),\n                      StandardScaler(), LogisticRegression())\nmodel.fit(X_train, y_train)',
        output: { type: 'text', text: 'Baseline accuracy: 0.649\nBaseline recall:   0.0\n\nTrain accuracy: 0.796   Test accuracy: 0.708' },
        say: 'Always say “no diabetes” → 65 % accurate but useless. The pipeline fills missing values with the training median, so nothing leaks from the test set.',
      },
      {
        title: 'Evaluate on the test set',
        code: 'pred = model.predict(X_test)\naccuracy_score(y_test, pred), precision_score(y_test, pred)\nrecall_score(y_test, pred), f1_score(y_test, pred)',
        output: {
          type: 'metrics',
          rows: [
            { name: 'Accuracy', baseline: 0.649, model: 0.708 },
            { name: 'Precision', baseline: 0, model: 0.6 },
            { name: 'Recall', baseline: 0, model: 0.5 },
            { name: 'F1-score', baseline: 0, model: 0.545 },
          ],
          matrix: { tn: 82, fp: 18, fn: 27, tp: 27 },
        },
        say: 'Better than the baseline — but recall 0.5: half the patients with diabetes are missed. That is the honest result to report, and the starting point for the next experiment.',
      },
    ],
    notes:
      'Run it live in Colab (button) — or step through the cells here with → / “Run cell” if the internet is slow. All outputs on this slide come from running the notebook on the real data (scikit-learn 1.9, random_state = 42; Colab versions may differ slightly).',
  },
  {
    id: 'cases',
    kind: 'c4-cases',
    label: 'Case studies',
    eyebrow: 'Real-world research case studies',
    title: 'Two research problems, one workflow',
    cases: [
      {
        title: 'Medical image classification',
        objective: 'Detect brain tumours from MRI images',
        icon: 'eye',
        pipeline: [
          { step: 'Input', value: 'MRI images' },
          { step: 'Features', value: 'Learned image representations' },
          { step: 'Model', value: 'CNN / deep learning' },
          { step: 'Output', value: 'Tumour class' },
          { step: 'Evaluation', value: 'Accuracy, precision, recall, F1' },
        ],
        dataset: { name: 'Figshare brain tumour dataset', detail: '3,064 T1-weighted contrast-enhanced MRI slices from 233 patients — glioma 1,426 · meningioma 708 · pituitary 930', source: SRC4.figshare },
      },
      {
        title: 'Phishing website detection',
        objective: 'Identify malicious websites',
        icon: 'lock',
        pipeline: [
          { step: 'Input', value: 'Website-related features' },
          { step: 'Features', value: 'URL length, domain info, IP, “@”, …' },
          { step: 'Model', value: 'Random forest / SVM' },
          { step: 'Output', value: 'Phishing or legitimate' },
          { step: 'Evaluation', value: 'Precision, recall, F1' },
        ],
        dataset: { name: 'UCI Phishing Websites', detail: '11,055 websites · 30 features coded −1 / 0 / 1 · collected from PhishTank, MillerSmiles and Google', source: SRC4.phishing },
      },
    ],
    discussion: 'Which dataset, features and metrics fit each problem — and why?',
    notes: 'Same five-step pipeline for both. Ask: why is F1 listed for phishing but accuracy too for MRI? (Class balance and cost of errors.) Watch-out for MRI: slices of one patient must not be in both train and test.',
  },
  {
    id: 'activity-2',
    kind: 'c4-builder',
    label: 'Activity 02 · Dataset → Evaluation',
    live: CLASS04_ACTIVITY2,
    activity: 2,
    title: 'From Dataset to Experimental Evaluation',
    instruction: 'Groups explore a real dataset and plan a complete ML experiment on one phone.',
    minutes: 25,
    tasks: [
      'Identify the research problem',
      'Explore the dataset structure',
      'Identify features and the label',
      'Find data-quality issues',
      'Choose preprocessing steps',
      'Decide how to split the data',
      'Select an evaluation metric',
      'Say what could make results unreliable',
    ],
    datasets: [
      { id: 'pima', label: 'Health', title: 'Pima Indians Diabetes' },
      { id: 'phishing', label: 'Cybersecurity', title: 'UCI Phishing Websites' },
      { id: 'student', label: 'Education', title: 'UCI Student Performance' },
    ],
    discussion: [
      'What problem are we trying to solve?',
      'What information does the dataset contain?',
      'How will we evaluate the model?',
      'What could make our results unreliable?',
    ],
    phases: [
      { name: 'Groups & dataset', minutes: '2' },
      { name: 'Plan the experiment', minutes: '12' },
      { name: 'Expert check', minutes: '3' },
      { name: 'Present', minutes: '8' },
    ],
    notes:
      '25 min. Admin → Activity 02 → Start (15 min). One phone per group, 3–5 people. The board shows each group’s pipeline as it arrives. Then “Show expert check” — every plan is auto-checked on 7 points and each dataset shows its hidden trap (zeros in Pima, duplicates in phishing, G1/G2 leakage in student data). Click a group to open its full plan while they present.',
  },

  /* ================================================================ */
  /* Wrap-up                                                          */
  /* ================================================================ */
  {
    id: 'wrapup',
    kind: 'c2-wrapup',
    label: 'Key takeaways',
    eyebrow: 'Key takeaways',
    title: 'From data to a fair experiment',
    outcomes: [
      'AI ⊃ ML ⊃ DL, with rich research opportunities',
      'Python gives you the tools for data & ML',
      'Preprocessing is part of the research',
      'Experimental design makes results reliable',
      'Features, labels & splits are the foundation',
      'Metrics must fit the problem',
    ],
    challenge: [
      'Research title',
      'Research problem',
      'Research objective',
      'Required dataset',
      'Features & target label',
      'Proposed ML approach',
      'Evaluation metrics',
    ],
    finalThought: 'Your research journey continues — next stop: an AI-powered workflow.',
    notes: 'Take-home: a one-page experiment plan on a problem from AI, ML or cybersecurity, with these seven parts. The demo notebook is linked from the demo slide.',
  },
  {
    id: 'closing',
    kind: 'closing',
    label: 'Q&A',
    title: 'Questions & Answers',
    subtitle: 'Let’s talk about your ML research ideas.',
    discussion: ['Which dataset would you use for your topic?', 'Which metric matters most for your problem?', 'What could leak into your test set?'],
    next: {
      label: 'Next session',
      title: 'AI-Powered Research Workflow: Technological Tools and Live Prompt Engineering for Researchers',
      date: 'Saturday, 16 January 2027',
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
      { text: 'Cheng, J. (2015; v8 2024). Brain tumor dataset. Figshare.', url: 'https://figshare.com/articles/dataset/brain_tumor_dataset/1512427' },
      { text: 'Chollet, F. (2021). Deep Learning with Python (2nd ed.). Manning.' },
      { text: 'Cortez, P., & Silva, A. (2008). Using data mining to predict secondary school student performance. Proc. FUBUTEC 2008. Data: UCI ML Repository.', url: 'https://archive.ics.uci.edu/dataset/320/student+performance' },
      { text: 'GitHub (2024). Octoverse 2024: AI leads Python to top language.', url: 'https://github.blog/news-insights/octoverse/octoverse-2024/' },
      { text: 'Kapoor, S., & Narayanan, A. (2023). Leakage and the reproducibility crisis in machine-learning-based science. Patterns, 4(9), 100804.', url: 'https://doi.org/10.1016/j.patter.2023.100804' },
      { text: 'LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521, 436–444.', url: 'https://doi.org/10.1038/nature14539' },
      { text: 'Mitchell, T. M. (1997). Machine Learning. McGraw-Hill.' },
      { text: 'Mohammad, R., & McCluskey, L. (2012). Phishing Websites [Dataset]. UCI Machine Learning Repository.', url: 'https://doi.org/10.24432/C51W2X' },
      { text: 'Pedregosa, F., et al. (2011). Scikit-learn: Machine learning in Python. JMLR, 12, 2825–2830.', url: 'https://jmlr.org/papers/v12/pedregosa11a.html' },
      { text: 'Rahman, A., Mahir, S. H., Tashrif, M. T. A., et al. (2025). Comparative analysis based on DeepSeek, ChatGPT, and Google Gemini. arXiv:2503.04783.', url: 'https://arxiv.org/abs/2503.04783' },
      { text: 'Raschka, S. (2018). Model evaluation, model selection, and algorithm selection in machine learning. arXiv:1811.12808.', url: 'https://arxiv.org/abs/1811.12808' },
      { text: 'Russell, S., & Norvig, P. (2020). Artificial Intelligence: A Modern Approach (4th ed.). Pearson.' },
      { text: 'Smith, J. W., et al. (1988). Using the ADAP learning algorithm to forecast the onset of diabetes mellitus. Proc. Annu. Symp. Comput. Appl. Med. Care, 261–265.', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2245318/' },
      { text: 'Sokolova, M., & Lapalme, G. (2009). A systematic analysis of performance measures for classification tasks. Inf. Process. Manag., 45(4), 427–437.', url: 'https://doi.org/10.1016/j.ipm.2009.03.002' },
      { text: 'Verizon (2025). Data Breach Investigations Report.', url: 'https://www.verizon.com/business/resources/reports/dbir/' },
      { text: 'Duplicate rows in the UCI phishing data: arXiv:2605.17891 (2026).', url: 'https://arxiv.org/abs/2605.17891' },
    ],
  },
];
