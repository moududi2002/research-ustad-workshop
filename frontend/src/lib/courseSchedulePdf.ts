// frontend/src/lib/courseSchedulePdf.ts
//
// Builds the "Course Schedule" PDF from the SAME data the #schedule section uses
// (COURSE, COURSE_FACTS, COURSE_SESSIONS in '@/data/researchFoundationCourse').
// Nothing about the schedule is written here: change the data file and the PDF follows.

import type { jsPDF } from 'jspdf';
import type { CourseSession } from '@/data/researchFoundationCourse';

export interface SchedulePdfInput {
  course: { name: string; batch: string; medium: string };
  facts: ReadonlyArray<{ label: string; value: string; note: string }>;
  sessions: ReadonlyArray<CourseSession>;
  siteUrl: string; // e.g. https://workshop.researchustad.org
  registerUrl: string; // clickable "Register" link inside the PDF
  logo?: { dataUrl: string; width: number; height: number };
}

type RGB = readonly [number, number, number];

const C = {
  navy: [38, 61, 85] as RGB,
  blue: [58, 90, 120] as RGB,
  rose: [201, 149, 137] as RGB,
  roseDark: [176, 116, 104] as RGB,
  roseLight: [240, 201, 190] as RGB,
  soft: [245, 248, 251] as RGB,
  line: [226, 232, 240] as RGB,
  text: [30, 41, 59] as RGB,
  muted: [100, 116, 139] as RGB,
  white: [255, 255, 255] as RGB,
  zoom: [45, 140, 255] as RGB,
};

const PAGE_W = 297; // A4 landscape, mm
const PAGE_H = 210;
const M = 12;
const CW = PAGE_W - M * 2;
const FOOTER_H = 16;
const PT = 0.3528; // 1pt in mm

// Column layout: date | session | topics | activity & speakers
const COL_W = [26, 52, 124, CW - 26 - 52 - 124] as const;
const COL_X = [M, M + COL_W[0], M + COL_W[0] + COL_W[1], M + COL_W[0] + COL_W[1] + COL_W[2]] as const;
const PAD = 4;

// The built-in PDF fonts have no Taka sign; spell it out so it never renders as garbage.
const safe = (s: string) => s.replace(/৳/g, 'BDT ');

const fill = (d: jsPDF, c: RGB) => d.setFillColor(c[0], c[1], c[2]);
const ink = (d: jsPDF, c: RGB) => d.setTextColor(c[0], c[1], c[2]);
const stroke = (d: jsPDF, c: RGB) => d.setDrawColor(c[0], c[1], c[2]);
const lineH = (size: number, k = 1.38) => size * PT * k;

function wrap(d: jsPDF, text: string, width: number, size: number, style: 'normal' | 'bold' | 'italic' = 'normal') {
  d.setFont('helvetica', style);
  d.setFontSize(size);
  return d.splitTextToSize(safe(text), width) as string[];
}

/** Draws wrapped lines; returns the y after the block. With dry=true only measures. */
function block(
  d: jsPDF,
  dry: boolean,
  lines: string[],
  x: number,
  y: number,
  size: number,
  style: 'normal' | 'bold' | 'italic',
  color: RGB,
  opts?: { align?: 'left' | 'center' | 'right'; k?: number },
) {
  const h = lineH(size, opts?.k);
  if (!dry) {
    d.setFont('helvetica', style);
    d.setFontSize(size);
    ink(d, color);
    lines.forEach((ln, i) => d.text(ln, x, y + h * 0.78 + i * h, { align: opts?.align ?? 'left' }));
  }
  return y + lines.length * h;
}

function drawZoomIcon(d: jsPDF, x: number, y: number, s: number) {
  fill(d, C.zoom);
  d.roundedRect(x, y, s, s, s * 0.28, s * 0.28, 'F');
  fill(d, C.white);
  d.roundedRect(x + s * 0.16, y + s * 0.31, s * 0.46, s * 0.38, s * 0.07, s * 0.07, 'F');
  d.triangle(x + s * 0.63, y + s * 0.5, x + s * 0.85, y + s * 0.32, x + s * 0.85, y + s * 0.68, 'F');
}

function findFact(facts: SchedulePdfInput['facts'], label: string) {
  return facts.find((f) => f.label === label);
}

/* ------------------------------------------------------------------ header */

function drawFirstHeader(d: jsPDF, inp: SchedulePdfInput): number {
  // Navy band with a soft decorative circle
  fill(d, C.navy);
  d.rect(0, 0, PAGE_W, 46, 'F');
  d.saveGraphicsState();
  const GState = d.GState as unknown as new (p: { opacity: number }) => Parameters<jsPDF['setGState']>[0];
  d.setGState(new GState({ opacity: 0.18 }));
  fill(d, C.rose);
  d.circle(PAGE_W - 22, -6, 34, 'F');
  d.restoreGraphicsState();

  // Logo on a white tile (clickable)
  fill(d, C.white);
  d.roundedRect(M, 10, 26, 26, 4, 4, 'F');
  if (inp.logo) {
    const box = 22;
    const ratio = inp.logo.width / inp.logo.height;
    const w = ratio >= 1 ? box : box * ratio;
    const h = ratio >= 1 ? box / ratio : box;
    d.addImage(inp.logo.dataUrl, 'PNG', M + 2 + (box - w) / 2, 12 + (box - h) / 2, w, h);
  }
  d.link(M, 10, 26, 26, { url: inp.siteUrl });

  const tx = M + 32;
  block(d, false, ['Research Ustad'], tx, 11, 21, 'bold', C.white);
  block(d, false, ['LEARNING ACADEMY'], tx, 21, 8, 'bold', C.roseLight);
  block(d, false, [safe(inp.course.name)], tx, 28.5, 13, 'bold', C.white);

  // Batch pill (right)
  const pillW = 38;
  const pillX = PAGE_W - M - pillW;
  fill(d, C.rose);
  d.roundedRect(pillX, 11, pillW, 9, 4.5, 4.5, 'F');
  block(d, false, [safe(inp.course.batch).toUpperCase()], pillX + pillW / 2, 11 + (9 - lineH(9.5)) / 2, 9.5, 'bold', C.navy, { align: 'center' });
  block(d, false, ['COURSE SCHEDULE'], PAGE_W - M, 25, 10, 'bold', C.white, { align: 'right' });
  block(d, false, ['Tentative schedule · may be updated'], PAGE_W - M, 31, 8, 'normal', C.roseLight, { align: 'right' });

  // Info cards
  const sessionTime = findFact(inp.facts, 'Session Time');
  const duration = findFact(inp.facts, 'Duration');
  const pattern = findFact(inp.facts, 'Session Pattern');
  const total = findFact(inp.facts, 'Total Sessions');

  const cards: { label: string; value: string; sub: string; zoom?: boolean }[] = [
    { label: 'ONLINE CLASS', value: 'Live on Zoom', sub: inp.course.medium, zoom: true },
    {
      label: 'BATCH',
      value: inp.course.batch,
      sub: [total && `${total.value} live sessions`, pattern && `${pattern.value}${pattern.note ? ` · ${pattern.note}` : ''}`]
        .filter(Boolean)
        .join(' · '),
    },
    {
      label: 'COURSE TIME SLOT',
      value: sessionTime?.value ?? 'TBA',
      sub: sessionTime?.note ?? '',
    },
    {
      label: 'DURATION',
      value: duration?.value ?? '',
      sub: duration?.note ?? '',
    },
  ];

  const gap = 4;
  const cw = (CW - gap * 3) / 4;
  const cy = 52;
  const ch = 27;
  cards.forEach((c, i) => {
    const cx = M + i * (cw + gap);
    fill(d, C.soft);
    stroke(d, C.line);
    d.setLineWidth(0.25);
    d.roundedRect(cx, cy, cw, ch, 2.5, 2.5, 'FD');

    let tx0 = cx + 4;
    let innerW = cw - 8;
    if (c.zoom) {
      drawZoomIcon(d, cx + 4, cy + 4.5, 10);
      tx0 = cx + 17;
      innerW = cw - 21;
    }
    let y = cy + 3.6;
    y = block(d, false, [c.label], tx0, y, 6.8, 'bold', C.roseDark);
    y = block(d, false, wrap(d, c.value, innerW, 11.5, 'bold'), tx0, y + 0.4, 11.5, 'bold', C.navy);
    block(d, false, wrap(d, c.sub, innerW, 7.4), tx0, y + 0.6, 7.4, 'normal', C.muted, { k: 1.3 });
  });

  return cy + ch + 8;
}

function drawContinuationHeader(d: jsPDF, inp: SchedulePdfInput): number {
  fill(d, C.navy);
  d.rect(0, 0, PAGE_W, 12, 'F');
  block(d, false, ['Research Ustad'], M, 3.2, 9.5, 'bold', C.white);
  block(d, false, [safe(`${inp.course.name} · ${inp.course.batch} · Course Schedule`)], PAGE_W - M, 3.6, 8.5, 'normal', C.roseLight, { align: 'right' });
  return 18;
}

/* ------------------------------------------------------------------- table */

function drawTableHeader(d: jsPDF, y: number): number {
  const h = 9;
  fill(d, C.navy);
  d.rect(M, y, CW, h, 'F');
  const labels = ['DATE', 'SESSION', 'TOPICS COVERED', 'ACTIVITY & SPEAKERS'];
  labels.forEach((l, i) => block(d, false, [l], COL_X[i] + PAD, y + (h - lineH(7.5)) / 2, 7.5, 'bold', C.white));
  return y + h;
}

/** Renders one session row at y. dry=true measures only. Returns the row height. */
function renderRow(d: jsPDF, s: CourseSession, y: number, dry: boolean): number {
  const top = y + 5;

  // Column 1: date
  const cx = COL_X[0] + COL_W[0] / 2;
  let y1 = top;
  y1 = block(d, dry, [s.date.month], cx, y1, 8.5, 'bold', C.blue, { align: 'center' });
  y1 = block(d, dry, [s.date.day], cx, y1, 25, 'bold', C.navy, { align: 'center', k: 1.15 });
  y1 = block(d, dry, [s.date.weekday], cx, y1, 8, 'normal', C.muted, { align: 'center' });
  y1 += 2;
  y1 = block(d, dry, [`SESSION ${String(s.number).padStart(2, '0')}`], cx, y1, 6.8, 'bold', C.roseDark, { align: 'center' });
  if (s.part) {
    y1 = block(d, dry, [`PART ${s.part}`], cx, y1, 6.8, 'bold', C.roseDark, { align: 'center' });
  }

  // Column 2: tag + title
  const w2 = COL_W[1] - PAD * 2;
  const x2 = COL_X[1] + PAD;
  let y2 = top;
  y2 = block(d, dry, wrap(d, s.tag.toUpperCase(), w2, 7.2, 'bold'), x2, y2, 7.2, 'bold', C.roseDark);
  y2 += 1.6;
  y2 = block(d, dry, wrap(d, s.title, w2, 10, 'bold'), x2, y2, 10, 'bold', C.navy, { k: 1.3 });

  // Column 3: topics, flowed into two balanced columns (read top-to-bottom, left then right)
  const gutter = 5;
  const bullet = 4;
  const colW3 = (COL_W[2] - PAD * 2 - gutter) / 2;
  const items = s.topics.map((t) => {
    const lines = wrap(d, t, colW3 - bullet, 8.5);
    return { lines, h: lines.length * lineH(8.5, 1.3) + 1.1 };
  });
  let split = items.length;
  let bestMax = Infinity;
  for (let k = 0; k <= items.length; k++) {
    const a = items.slice(0, k).reduce((n, it) => n + it.h, 0);
    const b = items.slice(k).reduce((n, it) => n + it.h, 0);
    if (Math.max(a, b) < bestMax) {
      bestMax = Math.max(a, b);
      split = k;
    }
  }
  let y3 = top;
  [items.slice(0, split), items.slice(split)].forEach((col, ci) => {
    const xc = COL_X[2] + PAD + ci * (colW3 + gutter);
    let yc = top;
    col.forEach((it) => {
      if (!dry) {
        fill(d, C.rose);
        d.rect(xc, yc + lineH(8.5, 1.3) / 2 - 0.55, 1.2, 1.2, 'F');
      }
      yc = block(d, dry, it.lines, xc + bullet, yc, 8.5, 'normal', C.text, { k: 1.3 }) + 1.1;
    });
    y3 = Math.max(y3, yc);
  });

  // Column 4: activity + speakers
  const w4 = COL_W[3] - PAD * 2;
  const x4 = COL_X[3] + PAD;
  let y4 = top;
  const actLines = wrap(d, s.activity, w4 - 3.5, 8.5);
  const actTop = y4;
  y4 = block(d, dry, ['INTERACTIVE ACTIVITY'], x4 + 3.5, y4, 6.8, 'bold', C.roseDark);
  y4 = block(d, dry, actLines, x4 + 3.5, y4 + 0.4, 8.5, 'normal', C.text, { k: 1.3 });
  y4 = block(d, dry, ['Followed by Q&A Session'], x4 + 3.5, y4 + 0.8, 7.5, 'italic', C.muted);
  if (!dry) {
    fill(d, C.rose);
    d.rect(x4, actTop, 0.8, y4 - actTop, 'F');
  }
  y4 += 3.5;
  (
    [
      ['KEYNOTE SPEAKER', s.keynote],
      ['GUEST SPEAKER', s.guest],
    ] as const
  ).forEach(([label, p]) => {
    if (!p) return;
    y4 = block(d, dry, [label], x4, y4, 6.8, 'bold', C.muted);
    y4 = block(d, dry, wrap(d, p.name, w4, 9, 'bold'), x4, y4 + 0.3, 9, 'bold', C.navy);
    y4 = block(d, dry, wrap(d, p.role, w4, 8), x4, y4, 8, 'normal', C.muted);
    y4 = block(
      d,
      dry,
      wrap(d, p.designation, w4, 7.5),
      x4,
      y4 + 0.2,
      7.5,
      'italic',
      C.blue
    );
    y4 += 2.4;
  });

  return Math.max(y1, y2, y3, y4) - y + 5;
}

/* --------------------------------------------------------------------- CTA */

function drawCta(d: jsPDF, inp: SchedulePdfInput, y: number) {
  const h = 20;
  fill(d, C.navy);
  d.roundedRect(M, y, CW, h, 3, 3, 'F');
  block(d, false, [safe(`Ready to join ${inp.course.batch}?`)], M + 8, y + 4.2, 13, 'bold', C.white);
  block(d, false, ['Register online and receive the Zoom session links in the course WhatsApp group.'], M + 8, y + 11.2, 8.5, 'normal', C.roseLight);

  const bw = 46;
  const bx = PAGE_W - M - 8 - bw;
  fill(d, C.rose);
  d.roundedRect(bx, y + 5, bw, 10, 5, 5, 'F');
  block(d, false, ['Register Now  >'], bx + bw / 2, y + 5 + (10 - lineH(9.5)) / 2, 9.5, 'bold', C.navy, { align: 'center' });
  d.link(bx, y + 5, bw, 10, { url: inp.registerUrl });
}

/* ------------------------------------------------------------------- build */

export function buildSchedulePdf(d: jsPDF, inp: SchedulePdfInput): void {
  d.setProperties({
    title: `${inp.course.name} · ${inp.course.batch} · Course Schedule`,
    subject: 'Course Schedule',
    author: 'Research Ustad',
    creator: 'Research Ustad',
  });

  const limit = PAGE_H - FOOTER_H;
  let y = drawFirstHeader(d, inp);

  // Section title
  block(d, false, ['Course Schedule'], M, y, 14, 'bold', C.navy);
  block(d, false, [`${inp.sessions.length} sessions`], PAGE_W - M, y + 1.4, 8, 'normal', C.muted, { align: 'right' });
  y += 10;

  y = drawTableHeader(d, y);

  inp.sessions.forEach((s, i) => {
    const h = renderRow(d, s, y, true);
    if (y + h > limit) {
      d.addPage();
      y = drawTableHeader(d, drawContinuationHeader(d, inp));
    }
    // zebra background + column separators + bottom rule
    if (i % 2 === 1) {
      fill(d, C.soft);
      d.rect(M, y, CW, h, 'F');
    }
    stroke(d, C.line);
    d.setLineWidth(0.25);
    for (let c = 1; c < COL_X.length; c++) d.line(COL_X[c], y, COL_X[c], y + h);
    d.line(M, y + h, M + CW, y + h);
    renderRow(d, s, y, false);
    y += h;
  });

  y += 8;
  if (y + 20 > limit) {
    d.addPage();
    y = drawContinuationHeader(d, inp) + 2;
  }
  drawCta(d, inp, y);

  // Footer on every page
  const pages = d.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    d.setPage(p);
    stroke(d, C.line);
    d.setLineWidth(0.3);
    d.line(M, PAGE_H - 12, PAGE_W - M, PAGE_H - 12);
    block(d, false, [safe(`Research Ustad · ${inp.course.name} · ${inp.course.batch}`)], M, PAGE_H - 10.5, 7.5, 'normal', C.muted);
    const host = inp.siteUrl.replace(/^https?:\/\//, '');
    block(d, false, [host], PAGE_W / 2, PAGE_H - 10.5, 7.5, 'bold', C.blue, { align: 'center' });
    d.link(PAGE_W / 2 - 30, PAGE_H - 11.5, 60, 5, { url: inp.siteUrl });
    block(d, false, [`Page ${p} of ${pages}`], PAGE_W - M, PAGE_H - 10.5, 7.5, 'normal', C.muted, { align: 'right' });
  }
}

export function schedulePdfFileName(course: { name: string; batch: string }) {
  const slug = `${course.name}-${course.batch}-Schedule`.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${slug}.pdf`;
}