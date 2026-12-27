// frontend/src/lib/class/assignmentTemplates.ts
//
// Ready-made sections for "New assignment". Everything can be edited after
// loading. First one: Class 2 of the Research Foundation Course.

import type { SectionBody } from './classAssessApi';

export interface AssignmentTemplate {
  key: string;
  label: string;
  title: string;
  instructions: string;
  sections: SectionBody[];
}

const base = { text: 'off', link: 'off', files: [], table: null } as const;

export const ASSIGNMENT_TEMPLATES: AssignmentTemplate[] = [
  {
    key: 'interest-to-gap',
    label: 'From Research Interest to Research Gap (20 marks)',
    title: 'Assignment: From Research Interest to Research Gap',
    instructions:
      'This is an individual assignment. Total marks: 20.\nAnswer every section below. Your answers are saved while you write. Press Submit at the end when every section is complete.',
    sections: [
      {
        ...base,
        files: [],
        title: 'Research Topic Selection',
        question:
          '1. Identify a research area of your interest.\n2. Identify a specific research problem within that area.\n3. Explain why the problem is important.\n4. Propose a tentative research title.',
        marks: 3,
        text: 'required',
      },
      {
        ...base,
        files: [],
        title: 'Literature Search',
        question:
          '1. Find at least five published research papers relevant to your selected topic.\n2. Select papers published between 2022 and 2026 in reputable journals or conferences.\n3. Provide the DOI or paper link for each selected paper.',
        marks: 3,
        table: {
          columns: ['Paper title', 'Year', 'Journal or conference', 'DOI or paper link'],
          rowCount: 5,
          rowLabel: 'Paper',
        },
      },
      {
        ...base,
        title: 'Paper Reading and Highlighting',
        question:
          'Select at least two of the five papers and highlight the relevant sections in their PDFs using this color scheme:\n\n• Research Objective: Yellow\n• Methodology: Green\n• Dataset: Blue\n• Key Findings: Pink\n• Limitations: Orange\n• Future Directions: Purple',
        marks: 4,
        files: [
          { label: 'Highlighted paper 1', required: true, pdfOnly: true },
          { label: 'Highlighted paper 2', required: true, pdfOnly: true },
        ],
      },
      {
        ...base,
        title: 'Literature Review Matrix',
        question:
          'Read all five papers and complete the literature review matrix. Fill in the table below, or upload your matrix as a file.',
        marks: 5,
        files: [{ label: 'Matrix file (instead of the table)', required: false, pdfOnly: false }],
        table: {
          columns: [
            'Paper & Year',
            'Objective',
            'Methodology',
            'Dataset',
            'Key Findings',
            'Limitations',
            'Future Directions',
          ],
          rowCount: 5,
          rowLabel: 'Paper',
        },
      },
      {
        ...base,
        files: [],
        title: 'Research Gap Identification',
        question:
          '1. What are the common limitations of the existing studies?\n2. What problems remain unexplored or unsolved?\n3. Identify at least two potential research gaps.\n4. Explain how you would address one of these research gaps.\n5. Propose a revised research title based on your findings.',
        marks: 5,
        text: 'required',
      },
      {
        ...base,
        title: 'Final Report',
        question:
          'Upload your assignment report as one PDF (4–6 pages). Put the references at the end in IEEE format.',
        marks: 0,
        files: [{ label: 'Assignment report', required: true, pdfOnly: true }],
      },
    ],
  },
];
