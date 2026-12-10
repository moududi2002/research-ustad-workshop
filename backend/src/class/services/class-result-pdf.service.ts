// backend/src/class/services/class-result-pdf.service.ts
//
// A one page PDF "result sheet" of a student in a batch (exam and assignment
// marks, attendance, total, letter grade). It is drawn from HTML by the same
// headless Chromium that the certificates use (CHROME_PATH).

import { Injectable, InternalServerErrorException, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { promises as fs } from 'fs';
import { join } from 'path';
import puppeteer, { Browser } from 'puppeteer-core';

import { gradeOf } from '../utils/class-grade-helpers';
import type { BatchPerformance } from './class-performance.service';

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (s) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[s]!,
  );

const num = (n: number | null | undefined) =>
  n === null || n === undefined ? '-' : String(Math.round(n * 100) / 100);

const dhaka = (d: Date) =>
  d.toLocaleString('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

// How many sheets may be drawn at once (Chromium pages are heavy).
const MAX_PARALLEL = 3;

@Injectable()
export class ClassResultPdfService implements OnModuleDestroy {
  private browser: Browser | null = null;
  private starting: Promise<Browser> | null = null;
  private running = 0;

  constructor(private readonly config: ConfigService) {}

  async onModuleDestroy() {
    await this.browser?.close().catch(() => undefined);
  }

  private async getBrowser(): Promise<Browser> {
    if (this.browser?.connected) return this.browser;

    if (!this.starting) {
      this.starting = puppeteer
        .launch({
          executablePath: this.config.get<string>('CHROME_PATH', '/usr/bin/chromium'),
          headless: true,
          args: ['--no-sandbox', '--disable-setuid-sandbox'],
        })
        .then((b) => {
          this.browser = b;
          return b;
        })
        .finally(() => {
          this.starting = null;
        });
    }

    return this.starting;
  }

  private async logo(): Promise<string> {
    try {
      const file = await fs.readFile(join(process.cwd(), 'assets', 'certificate', 'logo.png'));
      return `<img class="logo" src="data:image/png;base64,${file.toString('base64')}" alt="" />`;
    } catch {
      // The sheet is fine without the logo.
      return '';
    }
  }

  // The HTML of the sheet (kept separate so it can be tested without Chromium).
  async html(data: BatchPerformance, now = new Date()): Promise<string> {
    const { student, batch, summary, exams, assignments, attendance } = data;
    const grade = summary.grade ?? gradeOf(summary.percent);
    const provisional = data.waitingCount > 0 || data.missingCount > 0 || batch.status !== 'completed';

    const examRows = exams.length
      ? exams
          .map((e) => {
            const status = e.pending
              ? 'Pending'
              : e.score === null
                ? 'Not taken'
                : e.passed === null
                  ? 'Marked'
                  : e.passed
                    ? 'Passed'
                    : 'Failed';
            const percent =
              e.score !== null && e.totalMarks ? `${Math.round((e.score / e.totalMarks) * 1000) / 10}%` : '-';

            return `<tr><td>${esc(e.title)}</td><td class="n">${num(e.score)}</td><td class="n">${num(e.totalMarks)}</td><td class="n">${percent}</td><td>${status}</td></tr>`;
          })
          .join('')
      : '<tr><td colspan="5" class="none">No exams.</td></tr>';

    const assignmentRows = assignments.length
      ? assignments
          .map((a) => {
            const status =
              a.status === 'graded'
                ? 'Marked'
                : a.status === 'not_submitted'
                  ? 'Not submitted'
                  : a.status === 'returned'
                    ? 'Sent back'
                    : 'Waiting';
            const percent =
              a.marks !== null && a.maxMarks ? `${Math.round((a.marks / a.maxMarks) * 1000) / 10}%` : '-';

            return `<tr><td>${esc(a.title)}</td><td class="n">${num(a.marks)}</td><td class="n">${num(a.maxMarks)}</td><td class="n">${percent}</td><td>${status}</td></tr>`;
          })
          .join('')
      : '<tr><td colspan="5" class="none">No assignments.</td></tr>';

    const notes: string[] = [];

    if (data.waitingCount > 0) notes.push(`${data.waitingCount} item(s) are still waiting to be marked and are not counted yet.`);
    if (data.missingCount > 0) {
      notes.push(
        `${data.missingCount} item(s) were not handed in. They are not included in the total above; the teacher's gradebook counts them as zero.`,
      );
    }
    if (summary.percent === null) notes.push('Nothing has been marked yet, so there is no total or grade.');

    return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<style>
  *{box-sizing:border-box} html,body{margin:0;padding:0;background:#fff}
  body{font-family:'Noto Sans Bengali','Noto Sans',Arial,Helvetica,sans-serif;color:#1f2937;font-size:12px;line-height:1.45}
  .page{padding:34px 40px}
  .head{display:flex;align-items:center;gap:14px;border-bottom:3px solid #263D55;padding-bottom:14px}
  .logo{height:54px;width:auto}
  .brand{flex:1} .brand b{display:block;font-size:18px;color:#263D55} .brand span{color:#6b7280;font-size:11px;letter-spacing:.08em;text-transform:uppercase}
  .title{font-size:20px;font-weight:700;color:#263D55;text-align:right}
  .tag{display:inline-block;margin-top:4px;border:1px solid #f59e0b;color:#b45309;border-radius:999px;padding:2px 10px;font-size:10px;font-weight:700}
  .info{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;margin:18px 0;padding:12px 14px;background:#F5F8FB;border-radius:8px}
  .info div span{display:block;color:#6b7280;font-size:10px;text-transform:uppercase;letter-spacing:.06em}
  .info div b{font-size:13px}
  h2{font-size:13px;color:#263D55;margin:18px 0 6px}
  table{width:100%;border-collapse:collapse} th{background:#263D55;color:#fff;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.05em;padding:6px 8px}
  td{padding:6px 8px;border-bottom:1px solid #e5e7eb} td.n,th.n{text-align:right;white-space:nowrap} td.none{color:#9ca3af;text-align:center}
  .totals{display:flex;gap:12px;margin-top:20px}
  .box{flex:1;border:1px solid #d1d9e2;border-radius:8px;padding:10px 12px;text-align:center}
  .box span{display:block;color:#6b7280;font-size:10px;text-transform:uppercase;letter-spacing:.06em}
  .box b{display:block;font-size:20px;color:#263D55;margin-top:2px}
  .box small{display:block;color:#6b7280;font-size:10px;margin-top:2px}
  .box.grade{background:#263D55;border-color:#263D55} .box.grade span{color:#F0C9BE} .box.grade b{color:#fff;font-size:26px}
  .notes{margin-top:14px;padding:10px 12px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:8px;color:#92400e}
  .notes p{margin:2px 0}
  .foot{margin-top:26px;border-top:1px solid #e5e7eb;padding-top:8px;color:#9ca3af;font-size:10px;display:flex;justify-content:space-between}
</style></head><body><div class="page">
  <div class="head">
    ${await this.logo()}
    <div class="brand"><b>Research Ustad</b><span>Learning Platform</span></div>
    <div><div class="title">Result Sheet</div>${provisional ? '<div class="tag" style="float:right">PROVISIONAL</div>' : ''}</div>
  </div>

  <div class="info">
    <div><span>Student</span><b>${esc(student.fullName)}</b></div>
    <div><span>Student ID</span><b>${esc(student.studentId ?? '-')}</b></div>
    <div><span>Course</span><b>${esc(batch.courseTitle || '-')}</b></div>
    <div><span>Batch</span><b>${esc(batch.name)} (${esc(batch.code)})</b></div>
  </div>

  <h2>Exams</h2>
  <table><thead><tr><th>Exam</th><th class="n">Marks</th><th class="n">Out of</th><th class="n">%</th><th>Status</th></tr></thead><tbody>${examRows}</tbody></table>

  <h2>Assignments</h2>
  <table><thead><tr><th>Assignment</th><th class="n">Marks</th><th class="n">Out of</th><th class="n">%</th><th>Status</th></tr></thead><tbody>${assignmentRows}</tbody></table>

  <div class="totals">
    <div class="box"><span>Total marks</span><b>${num(summary.earned)} / ${num(summary.possible)}</b></div>
    <div class="box"><span>Percentage</span><b>${summary.percent === null ? '-' : `${summary.percent}%`}</b></div>
    <div class="box"><span>Attendance</span><b>${attendance.percent === null ? '-' : `${attendance.percent}%`}</b>${attendance.total ? `<small>${attendance.attended} of ${attendance.total} classes</small>` : ''}</div>
    <div class="box grade"><span>Grade</span><b>${grade ? esc(grade.letter) : '-'}</b>${grade ? `<small style="color:#F0C9BE">GPA ${grade.point.toFixed(2)}${grade.passed ? '' : ' - Not passed'}</small>` : ''}</div>
  </div>

  ${notes.length ? `<div class="notes">${notes.map((n) => `<p>${esc(n)}</p>`).join('')}</div>` : ''}

  <div class="foot"><span>Prepared by the Research Ustad learning platform. This is not a certificate.</span><span>${esc(dhaka(now))} (Dhaka time)</span></div>
</div></body></html>`;
  }

  async render(data: BatchPerformance): Promise<Buffer> {
    if (this.running >= MAX_PARALLEL) {
      throw new InternalServerErrorException('The server is busy making PDFs. Please try again in a moment.');
    }

    this.running += 1;

    try {
      const html = await this.html(data);
      const browser = await this.getBrowser();
      const page = await browser.newPage();

      try {
        // The page is built from our own HTML only: nothing is fetched.
        await page.setJavaScriptEnabled(false);
        await page.setContent(html, { waitUntil: 'load', timeout: 20000 });

        const pdf = await page.pdf({
          format: 'A4',
          printBackground: true,
          margin: { top: '0', right: '0', bottom: '0', left: '0' },
        });

        return Buffer.from(pdf);
      } finally {
        await page.close().catch(() => undefined);
      }
    } catch (error) {
      if (error instanceof InternalServerErrorException) throw error;

      throw new InternalServerErrorException('Unable to make the result PDF.');
    } finally {
      this.running -= 1;
    }
  }
}