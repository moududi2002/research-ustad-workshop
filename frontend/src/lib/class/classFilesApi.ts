// frontend/src/lib/class/classFilesApi.ts
//
// Upload / download of LMS files. The server decides what is allowed (it
// reads the content of the file); the checks here only give a quick answer.

import { classApi } from './classApi';

export type FilePurpose =
  | 'resource'
  // A note (.md or .pdf) from an Admin for the teachers of one class.
  | 'resource_instruction'
  | 'exam_question_image'
  | 'exam_answer'
  | 'assignment_submission'
  // The question paper of an assignment (PDF).
  | 'assignment_instruction'
  // Invoice / receipt of an Investment & Earning record.
  | 'finance_invoice';

export type FileKind = 'image' | 'pdf' | 'office' | 'archive' | 'text';

export interface FileInfo {
  id: string;
  name: string;
  size: number;
  mime: string;
  kind: FileKind;
}

export interface UploadContext {
  batchId?: string;
  examId?: string;
  assignmentId?: string;
}

const MB = 1024 * 1024;

const IMAGES = ['png', 'jpg', 'jpeg', 'gif', 'webp'];
const DOCS = ['pdf', 'docx', 'xlsx', 'pptx', 'zip'];
const TEXTS = [
  'txt', 'md', 'csv', 'json', 'ipynb', 'py', 'js', 'ts', 'java', 'c', 'cpp', 'h',
  'cs', 'go', 'rs', 'sql', 'r', 'm', 'yml', 'yaml', 'xml', 'tex', 'bib',
];

export const PURPOSE_RULES: Record<
  FilePurpose,
  { extensions: string[]; maxBytes: number; hint: string }
> = {
  resource: {
    extensions: [...IMAGES, ...DOCS, ...TEXTS],
    maxBytes: 20 * MB,
    hint: 'PDF, Word, Excel, PowerPoint, images, zip or text files. Up to 20 MB.',
  },
  resource_instruction: {
    extensions: ['md', 'pdf'],
    maxBytes: 5 * MB,
    hint: 'A .md or .pdf file. Up to 5 MB.',
  },
  exam_question_image: {
    extensions: IMAGES,
    maxBytes: 5 * MB,
    hint: 'PNG, JPG, GIF or WebP image. Up to 5 MB.',
  },
  exam_answer: {
    extensions: [...IMAGES, ...DOCS, ...TEXTS],
    maxBytes: 10 * MB,
    hint: 'PDF, Word, images, zip or code files. Up to 10 MB.',
  },
  assignment_submission: {
    extensions: [...IMAGES, ...DOCS, ...TEXTS],
    maxBytes: 10 * MB,
    hint: 'PDF, Word, images, zip or code files. Up to 10 MB.',
  },
  assignment_instruction: {
    extensions: ['pdf'],
    maxBytes: 20 * MB,
    hint: 'A PDF file. Up to 20 MB.',
  },
  finance_invoice: {
    extensions: [...IMAGES, 'pdf', 'docx', 'xlsx'],
    maxBytes: 10 * MB,
    hint: 'PDF, image (JPG / PNG), Word or Excel. Up to 10 MB.',
  },
};

export const acceptAttr = (purpose: FilePurpose) =>
  PURPOSE_RULES[purpose].extensions.map((ext) => `.${ext}`).join(',');

export function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < MB) return `${(size / 1024).toFixed(1)} KB`;

  return `${(size / MB).toFixed(1)} MB`;
}

// A message when the file is clearly not allowed, otherwise ''.
export function quickCheck(file: File, purpose: FilePurpose): string {
  const rule = PURPOSE_RULES[purpose];
  const match = /\.([A-Za-z0-9]{1,8})$/.exec(file.name);
  const ext = match ? match[1].toLowerCase() : '';

  if (!ext || !rule.extensions.includes(ext)) {
    return `This file type is not allowed. ${rule.hint}`;
  }

  if (file.size === 0) return 'The file is empty.';

  if (file.size > rule.maxBytes) {
    return `The file is too large (${formatBytes(file.size)}). ${rule.hint}`;
  }

  return '';
}

export async function uploadClassFile(
  purpose: FilePurpose,
  file: File,
  context: UploadContext,
  onProgress?: (percent: number) => void,
): Promise<FileInfo> {
  const form = new FormData();

  form.append('purpose', purpose);
  if (context.batchId) form.append('batchId', context.batchId);
  if (context.examId) form.append('examId', context.examId);
  if (context.assignmentId) form.append('assignmentId', context.assignmentId);
  // The file goes last so the other fields are read first.
  form.append('file', file, file.name);

  const { data } = await classApi.post<{ file: FileInfo }>('/files', form, {
    // The browser adds the multipart boundary itself.
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    },
  });

  return data.file;
}

export async function deleteClassFile(id: string) {
  await classApi.delete(`/files/${id}`);
}

async function fetchBlob(id: string, inline: boolean) {
  const { data } = await classApi.get<Blob>(`/files/${id}`, {
    responseType: 'blob',
    params: inline ? { inline: 1 } : undefined,
  });

  return data;
}

// The whole file as bytes (for the preview in the browser).
export async function fetchClassFileBlob(id: string) {
  return fetchBlob(id, false);
}

export type PreviewKind = 'image' | 'pdf' | 'docx' | 'markdown' | 'text';

const TEXT_PREVIEW = [
  'txt', 'md', 'csv', 'json', 'py', 'js', 'ts', 'java', 'c', 'cpp', 'h', 'cs', 'go',
  'rs', 'sql', 'r', 'm', 'yml', 'yaml', 'xml', 'tex', 'bib',
];

// What the browser can show by itself. Old .doc files cannot be shown (and are not accepted).
export function previewKindOf(name: string): PreviewKind | null {
  const ext = (/\.([A-Za-z0-9]{1,8})$/.exec(name)?.[1] ?? '').toLowerCase();

  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) return 'image';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'docx') return 'docx';
  if (ext === 'md') return 'markdown';
  if (TEXT_PREVIEW.includes(ext)) return 'text';

  return null;
}

// Saves the file with its own name.
export async function downloadClassFile(info: Pick<FileInfo, 'id' | 'name'>) {
  const blob = await fetchBlob(info.id, false);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = info.name;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

// An address that can be used in <img src>. Call revoke when done.
export async function imageObjectUrl(id: string) {
  return URL.createObjectURL(await fetchBlob(id, true));
}