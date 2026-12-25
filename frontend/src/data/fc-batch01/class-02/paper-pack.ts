// src/data/fc-batch01/class-02/paper-pack.ts
//
// The three real, open-access papers used in Activity 03 ("Research
// Detective"). Every number is taken from the paper itself:
//   P1 https://doi.org/10.1371/journal.pone.0140381
//   P2 https://doi.org/10.3390/app10061999
//   P3 https://doi.org/10.1148/ryai.2021200301 (PMC8489441)
// The model answer mirrors backend/.../definitions/class-02.activities.ts.

import type { C2Paper } from './slide-types';

export const CLASS02_PAPERS: C2Paper[] = [
  {
    id: 'P1',
    short: 'Cheng et al. (2015)',
    title: 'Enhanced Performance of Brain Tumor Classification via Tumor Region Augmentation and Partition',
    venue: 'PLOS ONE 10(10): e0140381',
    url: 'https://doi.org/10.1371/journal.pone.0140381',
    objective: 'Classify three brain tumour types (meningioma, glioma, pituitary) on MRI.',
    method:
      'Enlarge the tumour region, split it into ring sub-regions; intensity-histogram, GLCM and bag-of-words features; SVM classifier.',
    data: '3,064 T1-weighted contrast-enhanced slices from 233 patients, two hospitals in China (2005–2010); 5-fold cross-validation split by patient.',
    findings: 'Bag-of-words accuracy rose from 83.54% to 91.28% with region augmentation + ring partition.',
    limitations: [
      'Works on 2D slices — a 3D model is hard to build from sparse clinical data.',
      'Region augmentation increased meningioma–glioma confusion.',
      'The best dilation radius was chosen by trying several values.',
    ],
    pdf: {
      base: '/papers/class-02/p1',
      fileName: 'P1-Cheng-2015-PLOS-ONE.pdf',
      pages: 13,
      width: 1105,
      height: 1430,
      licence: 'CC BY · PLOS ONE',
    },
  },
  {
    id: 'P2',
    short: 'Badža & Barjaktarović (2020)',
    title: 'Classification of Brain Tumors from MRI Images Using a Convolutional Neural Network',
    venue: 'Applied Sciences 10(6): 1999',
    url: 'https://doi.org/10.3390/app10061999',
    objective: 'Build a simpler CNN for the same three tumour types and test it in several ways.',
    method:
      '22-layer CNN (~4.3 M weights); record-wise vs subject-wise 10-fold cross-validation; augmentation by rotation and flipping.',
    data: 'The same public dataset as P1 (3,064 slices, 233 patients), augmented to 9,192 images.',
    findings: 'Augmented data, 10-fold: 96.56% record-wise but 88.48% subject-wise accuracy.',
    limitations: [
      'Augmentation added images per patient, not new patients.',
      'Meningioma had the lowest sensitivity and specificity in every test.',
      'Future work: more subjects, a 3D system, use during surgery.',
    ],
    pdf: {
      base: '/papers/class-02/p2',
      fileName: 'P2-Badza-2020-Applied-Sciences.pdf',
      pages: 13,
      width: 1075,
      height: 1521,
      licence: 'CC BY 4.0 · MDPI Applied Sciences',
    },
  },
  {
    id: 'P3',
    short: 'Chakrabarty et al. (2021)',
    title:
      'MRI-based Identification and Classification of Major Intracranial Tumor Types by Using a 3D Convolutional Neural Network',
    venue: 'Radiology: Artificial Intelligence 3(5): e200301',
    url: 'https://doi.org/10.1148/ryai.2021200301',
    objective: 'Classify six tumour types and healthy tissue from one MRI volume, without manual segmentation.',
    method: '3D CNN on a single post-contrast T1-weighted volume, compared with a 2D ResNet50.',
    data: '1,757 patients for development (one US hospital + public glioma sets); external test of 348 glioma patients.',
    findings: 'Accuracy 93.35% on the internal test set and 91.95% on the external test set.',
    limitations: [
      'Main limitation: a single imaging modality.',
      'Non-glioma classes come from one institution — need validation on an independent dataset.',
      'Future work: additional tumour types.',
    ],
    // © RSNA, no open licence: we may link to the free copy but not host it.
    freeCopy: {
      site: 'PubMed Central',
      read: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8489441/',
      pdf: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8489441/pdf/ryai.2021200301.pdf',
    },
  },
];

export const CLASS02_MODEL_ANSWER = [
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
];
