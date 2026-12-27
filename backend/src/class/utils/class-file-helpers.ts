// backend/src/class/utils/class-file-helpers.ts
//
// Pure helpers of the file upload: what may be uploaded (checked from the
// bytes, not from the name), safe names and download headers.

import { ObjectId } from 'mongodb';
import {
  ClassFile,
  ClassFileInfo,
  FileKind,
  FilePurpose,
} from '../types/class-file.types';

const MB = 1024 * 1024;

/* ------------------------------------------------------------ limits */

export interface PurposeRule {
  label: string;
  kinds: FileKind[];
  maxBytes: number;
  // When set, only these extensions are accepted.
  onlyExt?: string[];
}

const ALL_KINDS: FileKind[] = ['image', 'pdf', 'office', 'archive', 'text'];

export const FILE_PURPOSES: Record<FilePurpose, PurposeRule> = {
  resource: { label: 'Resource file', kinds: ALL_KINDS, maxBytes: 20 * MB },
  resource_instruction: {
    label: 'Teacher instruction',
    kinds: ['pdf', 'text'],
    maxBytes: 5 * MB,
    onlyExt: ['md', 'pdf'],
  },
  exam_question_image: { label: 'Question image', kinds: ['image'], maxBytes: 5 * MB },
  exam_answer: { label: 'Exam answer file', kinds: ALL_KINDS, maxBytes: 10 * MB },
  assignment_submission: { label: 'Assignment file', kinds: ALL_KINDS, maxBytes: 10 * MB },
  assignment_instruction: {
    label: 'Assignment instruction',
    kinds: ['pdf'],
    maxBytes: 20 * MB,
    onlyExt: ['pdf'],
  },
  finance_invoice: { label: 'Invoice', kinds: ['pdf', 'image', 'office'], maxBytes: 10 * MB },
};

// Finance invoices are not part of any batch; this fixed id stands in for it.
export const FINANCE_FILE_SCOPE = new ObjectId('000000000000000000000000');

export const FILE_PURPOSE_KEYS = Object.keys(FILE_PURPOSES) as FilePurpose[];

// The biggest of all, used as the hard limit of the upload parser.
export const MAX_UPLOAD_BYTES = Math.max(
  ...Object.values(FILE_PURPOSES).map((p) => p.maxBytes),
);

// Total stored per user.
export const QUOTA_STUDENT_BYTES = 150 * MB;
export const QUOTA_STAFF_BYTES = 2048 * MB;

// Uploads per user in 10 minutes.
export const UPLOAD_RATE = { limit: 20, windowMs: 10 * 60 * 1000 };

// A file nobody attached is deleted after this time.
export const ORPHAN_AFTER_MS = 24 * 60 * 60 * 1000;

/* ------------------------------------------------------------- types */

interface TypeRule {
  mime: string;
  kind: FileKind;
  // True when the bytes really look like this type.
  check: (buffer: Buffer) => boolean;
}

const startsWith = (buffer: Buffer, bytes: number[], offset = 0) =>
  buffer.length >= offset + bytes.length &&
  bytes.every((byte, index) => buffer[offset + index] === byte);

const isZip = (buffer: Buffer) =>
  startsWith(buffer, [0x50, 0x4b, 0x03, 0x04]) ||
  startsWith(buffer, [0x50, 0x4b, 0x05, 0x06]);

// Office files are zip files with this entry and a folder of their own.
const officeZip = (folder: string) => (buffer: Buffer) =>
  startsWith(buffer, [0x50, 0x4b, 0x03, 0x04]) &&
  buffer.includes('[Content_Types].xml') &&
  buffer.includes(folder);

// Text: valid UTF-8 and no NUL byte (a binary file renamed to .txt).
const isText = (buffer: Buffer) => {
  if (buffer.length === 0) return false;
  if (buffer.includes(0)) return false;

  try {
    new TextDecoder('utf-8', { fatal: true }).decode(buffer);

    return true;
  } catch {
    return false;
  }
};

const TEXT_TYPE: TypeRule = { mime: 'text/plain; charset=utf-8', kind: 'text', check: isText };

const TEXT_EXTENSIONS = [
  'txt', 'md', 'csv', 'json', 'ipynb', 'py', 'js', 'ts', 'java', 'c', 'cpp', 'h',
  'cs', 'go', 'rs', 'sql', 'r', 'm', 'yml', 'yaml', 'xml', 'tex', 'bib',
];

// Not allowed on purpose: html, svg, js-in-image tricks, exe, and the old
// binary Office formats (doc, xls, ppt), which can carry macros.
export const ALLOWED_TYPES: Record<string, TypeRule> = {
  png: {
    mime: 'image/png',
    kind: 'image',
    check: (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
  jpg: { mime: 'image/jpeg', kind: 'image', check: (b) => startsWith(b, [0xff, 0xd8, 0xff]) },
  jpeg: { mime: 'image/jpeg', kind: 'image', check: (b) => startsWith(b, [0xff, 0xd8, 0xff]) },
  gif: {
    mime: 'image/gif',
    kind: 'image',
    check: (b) => b.subarray(0, 6).toString('latin1') === 'GIF87a' || b.subarray(0, 6).toString('latin1') === 'GIF89a',
  },
  webp: {
    mime: 'image/webp',
    kind: 'image',
    check: (b) =>
      b.length > 12 &&
      b.subarray(0, 4).toString('latin1') === 'RIFF' &&
      b.subarray(8, 12).toString('latin1') === 'WEBP',
  },
  pdf: {
    mime: 'application/pdf',
    kind: 'pdf',
    check: (b) => b.subarray(0, 1024).includes('%PDF-'),
  },
  docx: {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    kind: 'office',
    check: officeZip('word/'),
  },
  xlsx: {
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    kind: 'office',
    check: officeZip('xl/'),
  },
  pptx: {
    mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    kind: 'office',
    check: officeZip('ppt/'),
  },
  zip: { mime: 'application/zip', kind: 'archive', check: isZip },
  ...Object.fromEntries(TEXT_EXTENSIONS.map((ext) => [ext, TEXT_TYPE])),
};

export const ALLOWED_EXTENSIONS = Object.keys(ALLOWED_TYPES);

export function extensionOf(name: string): string {
  const match = /\.([A-Za-z0-9]{1,8})$/.exec((name || '').trim());

  return match ? match[1].toLowerCase() : '';
}

export type DetectResult =
  | { ok: true; ext: string; mime: string; kind: FileKind }
  | { ok: false; message: string };

// Decides if the file may be stored. The extension picks the expected type
// and the bytes must really be that type.
export function detectFile(
  name: string,
  buffer: Buffer,
  purpose: FilePurpose,
): DetectResult {
  const rule = FILE_PURPOSES[purpose];
  const ext = extensionOf(name);
  const type = ext ? ALLOWED_TYPES[ext] : undefined;

  if (!buffer || buffer.length === 0) {
    return { ok: false, message: 'The file is empty.' };
  }

  if (!type) {
    return {
      ok: false,
      message: `This file type is not allowed. Allowed: ${allowedLabel(rule.kinds)}.`,
    };
  }

  if (rule.onlyExt && !rule.onlyExt.includes(ext)) {
    return {
      ok: false,
      message: `${rule.label} must be a .${rule.onlyExt.join(' or .')} file.`,
    };
  }

  if (!rule.kinds.includes(type.kind)) {
    return {
      ok: false,
      message: `${rule.label} must be ${allowedLabel(rule.kinds)}.`,
    };
  }

  if (buffer.length > rule.maxBytes) {
    return {
      ok: false,
      message: `The file is too large. The limit is ${Math.round(rule.maxBytes / MB)} MB.`,
    };
  }

  if (!type.check(buffer)) {
    return {
      ok: false,
      message: 'The content of the file does not match its type (.' + ext + ').',
    };
  }

  return { ok: true, ext: ext === 'jpeg' ? 'jpg' : ext, mime: type.mime, kind: type.kind };
}

function allowedLabel(kinds: FileKind[]) {
  const names: Record<FileKind, string> = {
    image: 'images (png, jpg, gif, webp)',
    pdf: 'PDF',
    office: 'Word / Excel / PowerPoint (docx, xlsx, pptx)',
    archive: 'zip',
    text: 'text and code files (txt, csv, py, java ...)',
  };

  return kinds.map((kind) => names[kind]).join(', ');
}

/* ------------------------------------------------------------- names */

// The upload parser reads file names as latin1. Browsers send UTF-8, so a
// Bengali name arrives garbled; this turns it back.
export function fixUploadName(name: string): string {
  if (!name) return '';

  // Already real Unicode (a character above latin1): leave it.
  if (/[^\u0000-\u00ff]/.test(name)) return name;

  const decoded = Buffer.from(name, 'latin1').toString('utf8');

  return decoded.includes('\ufffd') ? name : decoded;
}


// A readable file name without anything that can be dangerous in a header,
// a path or a page.
export function safeFileName(name: string, ext: string): string {
  let base = (name || '')
    .normalize('NFC')
    // Some browsers send the full Windows path.
    .split(/[\\/]/)
    .pop() as string;

  base = base
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[<>:"|?*;`$&'%#{}[\]^~!@+=,]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();

  // Remove the extension, it is added back from the detected type.
  base = base.replace(/\.[A-Za-z0-9]{1,8}$/, '').replace(/^\.+/, '').trim();

  if (!base) base = 'file';

  base = Array.from(base).slice(0, 80).join('');

  return `${base}.${ext}`;
}

// Content-Disposition for a download: ASCII fallback + UTF-8 name.
export function contentDisposition(name: string, inline: boolean) {
  const fallback = name.replace(/[^\x20-\x7e]/g, '_').replace(/"/g, '');
  const encoded = encodeURIComponent(name).replace(
    /['()*]/g,
    (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase(),
  );

  return `${inline ? 'inline' : 'attachment'}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

/* -------------------------------------------------------- references */

// A file inside an exam answer is stored as "file:<id>".
export const FILE_REF = /^file:([a-f0-9]{24})$/;

export const fileRef = (id: string) => `file:${id}`;

export function parseFileRef(value: unknown): string | null {
  if (typeof value !== 'string') return null;

  const match = FILE_REF.exec(value.trim());

  return match ? match[1] : null;
}

export function toFileInfo(file: ClassFile): ClassFileInfo {
  return {
    id: file._id.toHexString(),
    name: file.originalName,
    size: file.size,
    mime: file.mime,
    kind: file.kind,
  };
}