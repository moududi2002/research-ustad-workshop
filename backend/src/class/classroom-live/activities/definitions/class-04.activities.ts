// backend/src/class/classroom-live/activities/definitions/class-04.activities.ts
//
// Class 04 · AI, ML & Experimental Research — live activities.
// These use the plug-in kinds in ../kinds (one file per kind).
// Slugs must match src/data/fc-batch01/class-04/activities.ts.
//
// Dataset facts were checked against the original data / dataset pages:
//  · Pima Indians Diabetes (768 × 9; 500 / 268; zeros: Glucose 5,
//    BloodPressure 35, SkinThickness 227, Insulin 374, BMI 11)
//  · UCI Phishing Websites — Mohammad & McCluskey (11,055 × 30 + Result,
//    values −1/0/1, no missing values; only 5,849 rows are distinct,
//    arXiv:2605.17891)
//  · UCI Student Performance, maths — Cortez & Silva 2008 (395 × 33,
//    17 text columns, r(G1,G3) = 0.80, r(G2,G3) = 0.90, 38 rows G3 = 0)

import type { MindMeterDefinition } from '../kinds/mind-meter.kind';
import type { HumanClassifierDefinition } from '../kinds/human-classifier.kind';
import type { ExperimentBuilderDefinition } from '../kinds/experiment-builder.kind';

const PIMA_COLUMNS = ['Pregnancies', 'Glucose', 'BloodPressure', 'SkinThickness', 'Insulin', 'BMI', 'DiabetesPedigreeFunction', 'Age', 'Outcome'];

const PHISHING_COLUMNS = [
  'having_IP_Address', 'URL_Length', 'Shortining_Service', 'having_At_Symbol', 'double_slash_redirecting', 'Prefix_Suffix',
  'having_Sub_Domain', 'SSLfinal_State', 'Domain_registeration_length', 'Favicon', 'port', 'HTTPS_token', 'Request_URL',
  'URL_of_Anchor', 'Links_in_tags', 'SFH', 'Submitting_to_email', 'Abnormal_URL', 'Redirect', 'on_mouseover', 'RightClick',
  'popUpWidnow', 'Iframe', 'age_of_domain', 'DNSRecord', 'web_traffic', 'Page_Rank', 'Google_Index', 'Links_pointing_to_page',
  'Statistical_report', 'Result',
];

const STUDENT_COLUMNS = [
  'school', 'sex', 'age', 'address', 'famsize', 'Pstatus', 'Medu', 'Fedu', 'Mjob', 'Fjob', 'reason', 'guardian', 'traveltime',
  'studytime', 'failures', 'schoolsup', 'famsup', 'paid', 'activities', 'nursery', 'higher', 'internet', 'romantic', 'famrel',
  'freetime', 'goout', 'Dalc', 'Walc', 'health', 'absences', 'G1', 'G2', 'G3',
];

const asOptions = (cols: string[]) => cols.map((c) => ({ id: c, label: c }));

export const CLASS04_ICEBREAKER: MindMeterDefinition = {
  kind: 'mind-meter',
  slug: 'fc-batch01-class04-icebreaker',
  title: 'Ice-breaker · Can Machines Think and Learn?',
  defaultDurationSec: 150,
  systems: [
    { id: 'cat', label: 'Recognise a cat in an image', icon: 'image' },
    { id: 'spam', label: 'Predict whether an email is spam', icon: 'mail' },
    { id: 'network', label: 'Detect suspicious network activity', icon: 'shield' },
    { id: 'disease', label: 'Predict a patient’s disease risk', icon: 'heart' },
  ],
  learn: {
    question: 'How does a computer learn to do these tasks?',
    options: [
      { id: 'rules', label: 'A programmer writes a rule for every case' },
      { id: 'examples', label: 'It learns patterns from many labelled examples' },
      { id: 'search', label: 'It searches the internet for each answer' },
      { id: 'think', label: 'It thinks and reasons the way we do' },
    ],
    best: 'examples',
    why: 'Machine learning finds patterns in example data instead of being given a rule for every case.',
  },
  understand: {
    question: 'Does a computer understand information like a human?',
    left: 'Not at all',
    right: 'Exactly like us',
  },
  data: {
    question: 'Which data would each system need?',
    options: [
      { id: 'images', label: 'Photos labelled cat / not cat' },
      { id: 'emails', label: 'Emails marked spam / not spam' },
      { id: 'traffic', label: 'Network logs labelled normal / attack' },
      { id: 'records', label: 'Patient records with diagnoses' },
    ],
    key: { cat: 'images', spam: 'emails', network: 'traffic', disease: 'records' },
  },
};

// UstadBank is a fictional bank. IP addresses are from documentation-only
// ranges (RFC 5737). Cues follow features of the UCI phishing dataset.
export const CLASS04_ACTIVITY1: HumanClassifierDefinition = {
  kind: 'human-classifier',
  slug: 'fc-batch01-class04-activity1',
  title: 'Activity 01 · You Are the Model',
  defaultDurationSec: 180,
  positive: { id: 'phish', label: 'Phishing' },
  negative: { id: 'legit', label: 'Legitimate' },
  items: [
    { id: 'u1', text: 'https://www.ustadbank.com.bd/login', truth: 'legit', cue: 'The bank’s own domain, HTTPS, a short clean path.' },
    { id: 'u2', text: 'http://203.0.113.24/ustadbank/login.php', truth: 'phish', cue: 'A raw IP address instead of a domain name (feature: having_IP_Address).' },
    { id: 'u3', text: 'https://ustadbank.com.bd.account-verify.top/signin', truth: 'phish', cue: 'The bank’s name is only a sub-domain — the real domain is account-verify.top (feature: having_Sub_Domain).' },
    { id: 'u4', text: 'https://login.ustadbank.com.bd/', truth: 'legit', cue: 'A sub-domain of the bank’s own domain — the registered domain is still ustadbank.com.bd.' },
    { id: 'u5', text: 'https://ustad-bank-kyc-update.com/secure', truth: 'phish', cue: 'A look-alike domain joined with hyphens (feature: Prefix_Suffix). HTTPS alone proves nothing.' },
    { id: 'u6', text: 'https://www.ustadbank.com.bd/offers/eid-2027', truth: 'legit', cue: 'The bank’s own domain with an ordinary page path.' },
    { id: 'u7', text: 'http://ustadbank.com.bd@198.51.100.7/verify', truth: 'phish', cue: 'Everything before “@” is ignored — the browser goes to 198.51.100.7 (feature: having_At_Symbol).' },
    { id: 'u8', text: 'https://www.ustadbank.com.bd/help/contact-us', truth: 'legit', cue: 'The bank’s own domain, nothing unusual.' },
  ],
};

export const CLASS04_ACTIVITY2: ExperimentBuilderDefinition = {
  kind: 'experiment-builder',
  slug: 'fc-batch01-class04-activity2',
  title: 'Activity 02 · From Dataset to Experimental Evaluation',
  defaultDurationSec: 900,
  datasets: [
    {
      id: 'pima',
      label: 'Health',
      title: 'Pima Indians Diabetes',
      task: 'Predict whether a patient has diabetes (Outcome = 1) from routine measurements.',
      source: 'NIDDK · Smith et al. (1988) · via Kaggle (UCI ML)',
      facts: ['768 patients · 8 measurements + Outcome', 'Women aged 21+ of Pima heritage', 'Outcome: 500 without · 268 with diabetes'],
      columns: PIMA_COLUMNS,
      sample: [
        [6, 148, 72, 35, 0, 33.6, 0.627, 50, 1],
        [1, 85, 66, 29, 0, 26.6, 0.351, 31, 0],
        [8, 183, 64, 0, 0, 23.3, 0.672, 32, 1],
      ],
      rowOptions: ['9', '268', '768', '11,055'],
      rowsKey: '768',
      labelOptions: asOptions(PIMA_COLUMNS),
      labelKey: 'Outcome',
      labelColumn: 'Outcome',
      leakFeatures: [],
      issues: [
        { id: 'zeros', label: 'Zeros stand in for missing values (e.g. Insulin = 0)', real: true },
        { id: 'imbalance', label: 'Classes are imbalanced (500 vs 268)', real: true },
        { id: 'small', label: 'Small dataset — under 1,000 rows', real: true },
        { id: 'text', label: 'Many text columns need encoding', real: false },
        { id: 'dups', label: 'Many duplicate rows', real: false },
        { id: 'leak', label: 'A column almost repeats the answer', real: false },
      ],
      prepKey: ['missing', 'scaling'],
      metricBest: ['recall', 'f1'],
      keyNotes: [
        'isna() reports 0 missing values — yet 374 rows have Insulin = 0 and 35 have blood pressure 0: impossible values that really mean “missing”.',
        'Always predicting “no diabetes” is already 65% accurate. Report recall / F1 and compare against that baseline.',
      ],
    },
    {
      id: 'phishing',
      label: 'Cybersecurity',
      title: 'UCI Phishing Websites',
      task: 'Classify a website as phishing (Result = −1) or legitimate (Result = 1).',
      source: 'Mohammad & McCluskey · UCI ML Repository · CC BY 4.0',
      facts: ['11,055 websites · 30 features + Result', 'Every feature is coded −1 / 0 / 1', 'UCI lists no missing values'],
      columns: PHISHING_COLUMNS,
      sample: [],
      rowOptions: ['31', '1,353', '11,055', '768'],
      rowsKey: '11,055',
      labelOptions: asOptions(PHISHING_COLUMNS),
      labelKey: 'Result',
      labelColumn: 'Result',
      leakFeatures: [],
      issues: [
        { id: 'dups', label: 'Many rows are exact duplicates', real: true },
        { id: 'dupleak', label: 'Duplicates can land in both train and test sets', real: true },
        { id: 'missing', label: 'Lots of missing values', real: false },
        { id: 'text', label: 'Text columns need encoding', real: false },
        { id: 'scale', label: 'Features on very different scales', real: false },
      ],
      prepKey: ['duplicates'],
      metricBest: ['precision', 'recall', 'f1'],
      keyNotes: [
        'UCI lists no missing values — but only 5,849 of the 11,055 rows are distinct (arXiv:2605.17891). Remove duplicates before splitting, or test rows leak into training.',
        'Missing a phishing site and blocking a real one both have a cost — look at precision and recall, not accuracy alone.',
      ],
    },
    {
      id: 'student',
      label: 'Education',
      title: 'UCI Student Performance (Maths)',
      task: 'Early in the year, predict whether a student will pass the final exam (G3 ≥ 10 out of 20).',
      source: 'Cortez & Silva (2008) · UCI ML Repository · CC BY 4.0',
      facts: ['395 students · 32 attributes + final grade G3', 'G1, G2, G3 = period grades on a 0–20 scale', '17 columns are text (school, sex, Mjob …)'],
      columns: STUDENT_COLUMNS,
      sample: [
        ['GP', 'F', 18, 'U', 'GT3', 'A', 4, 4, 'at_home', 'teacher', 'course', 'mother', 2, 2, 0, 'yes', 'no', 'no', 'no', 'yes', 'yes', 'no', 'no', 4, 3, 4, 1, 1, 3, 6, 5, 6, 6],
        ['GP', 'F', 17, 'U', 'GT3', 'T', 1, 1, 'at_home', 'other', 'course', 'father', 1, 2, 0, 'no', 'yes', 'no', 'no', 'no', 'yes', 'yes', 'no', 5, 3, 3, 1, 1, 3, 4, 5, 5, 6],
        ['GP', 'F', 15, 'U', 'LE3', 'T', 1, 1, 'at_home', 'other', 'other', 'mother', 1, 2, 3, 'yes', 'no', 'yes', 'no', 'yes', 'yes', 'yes', 'no', 4, 3, 2, 2, 3, 3, 10, 7, 8, 10],
      ],
      rowOptions: ['33', '395', '649', '768'],
      rowsKey: '395',
      labelOptions: [{ id: 'G3pass', label: 'G3 → pass (≥ 10) / fail' }, ...asOptions(STUDENT_COLUMNS.filter((c) => c !== 'G3'))],
      labelKey: 'G3pass',
      labelColumn: 'G3',
      leakFeatures: ['G1', 'G2'],
      issues: [
        { id: 'text', label: '17 text columns need encoding', real: true },
        { id: 'grades', label: 'G1 and G2 are very strongly related to G3', real: true },
        { id: 'small', label: 'Small dataset — under 400 rows', real: true },
        { id: 'zeroG3', label: '38 students have a final grade of 0', real: true },
        { id: 'missing', label: 'Many missing values', real: false },
        { id: 'dups', label: 'Many duplicate rows', real: false },
      ],
      prepKey: ['encoding'],
      metricBest: ['recall', 'f1'],
      keyNotes: [
        'For an early warning G1 and G2 are not known yet — using them leaks the answer (r = 0.80 and 0.90 with G3). UCI notes that predicting without them is harder but far more useful.',
        'Text columns (school, sex, Mjob …) must be encoded before most models can use them.',
      ],
    },
  ],
  prep: [
    { id: 'missing', label: 'Handle missing values' },
    { id: 'duplicates', label: 'Remove duplicate records' },
    { id: 'outliers', label: 'Handle outliers' },
    { id: 'encoding', label: 'Encode categorical variables' },
    { id: 'scaling', label: 'Feature scaling' },
    { id: 'transform', label: 'Data transformation' },
  ],
  splits: [
    { id: 'tvt', label: '70 / 15 / 15 — train / validation / test', valid: true },
    { id: 'strat', label: 'Stratified 80 / 20, cross-validation on the 80%', valid: true },
    { id: 'cv', label: '5-fold cross-validation', valid: true },
    { id: 'same', label: 'Train and test on the same data', valid: false },
  ],
  metrics: [
    { id: 'accuracy', label: 'Accuracy' },
    { id: 'precision', label: 'Precision' },
    { id: 'recall', label: 'Recall' },
    { id: 'f1', label: 'F1-score' },
  ],
  risks: [
    { id: 'leakage', label: 'Data leakage' },
    { id: 'baseline', label: 'No baseline to compare with' },
    { id: 'sametest', label: 'Testing on training data' },
    { id: 'imbalance', label: 'Accuracy hiding class imbalance' },
    { id: 'small', label: 'Small test set' },
    { id: 'onerun', label: 'Only one random split / one run' },
  ],
  checks: [
    { id: 'rows', label: 'Size' },
    { id: 'label', label: 'Label' },
    { id: 'features', label: 'No leaky features' },
    { id: 'issues', label: 'Quality issues' },
    { id: 'prep', label: 'Preprocessing' },
    { id: 'split', label: 'Split' },
    { id: 'metric', label: 'Metric' },
  ],
};

export const CLASS04_ACTIVITIES = [CLASS04_ICEBREAKER, CLASS04_ACTIVITY1, CLASS04_ACTIVITY2];
