// frontend/src/components/class/reports/ReportsManager.tsx
//
// Reports and analytics for Admin / Super Admin (reports.view).
// Overview of everything, and a deep report for one batch. Read only.

'use client';

import { useEffect, useState } from 'react';
import { FiAlertTriangle, FiDownload, FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  getBatchReport,
  getReportsOverview,
  listReportBatches,
  REASON_LABEL,
  type BatchReport,
  type ReportsOverview,
} from '@/lib/class/classReportsApi';
import { downloadCsv } from '@/lib/class/csv';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { EmptyBox, ErrorBox, PageHeader, Pill, useBatchData } from '../assess/AssessUi';
import { BUCKET_TONES, BucketBars, ChartCard, ColumnChart, percentText, Stat } from './ReportCharts';
import Avatar from '../shared/Avatar';

const monthName = (value: string) => {
  const [year, month] = value.split('-').map(Number);

  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' });
};

const csvButton = 'inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55]';
const th = 'px-4 py-3';

export default function ReportsManager() {
  const [tab, setTab] = useState<'overview' | 'batch'>('overview');
  const [openBatch, setOpenBatch] = useState('');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Reports</h1>
        <p className="mt-1 text-sm text-slate-500">How the platform and each batch are doing. Everything here is read only.</p>
      </div>

      <div role="tablist" className="inline-flex gap-1 rounded-xl bg-slate-100 p-1 text-sm font-bold">
        {([['overview', 'Overview'], ['batch', 'Batch report']] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`rounded-lg px-4 py-2 ${tab === key ? 'bg-white text-[#263D55] shadow-xs' : 'text-slate-500'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? (
        <Overview
          onOpenBatch={(id) => {
            setOpenBatch(id);
            setTab('batch');
          }}
        />
      ) : (
        <BatchReportView initialBatchId={openBatch} />
      )}
    </div>
  );
}

/* --------------------------------------------------------------- overview */

function Overview({ onOpenBatch }: { onOpenBatch: (id: string) => void }) {
  const [data, setData] = useState<ReportsOverview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError('');

    try {
      setData(await getReportsOverview());
    } catch (err) {
      setError(apiError(err, 'Unable to load the overview.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function csv(report: ReportsOverview) {
    downloadCsv('batches-overview.csv', [
      ['Batch', 'Course', 'Status', 'Students', 'Classes taken', 'Avg attendance %', 'Avg result %', 'Need attention', 'Certificates'],
      ...report.batchRows.map((b) => [b.code, b.courseTitle, b.status, b.students, b.classesTaken, b.averageAttendance, b.averageResult, b.needAttention, b.certificatesIssued]),
    ]);
  }

  if (!data) {
    return (
      <>
        <ErrorBox message={error} />
        {!error && (
          <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
            <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
          </div>
        )}
      </>
    );
  }

  const running = data.batches.byStatus.running ?? 0;

  return (
    <div className="space-y-6">
      <ErrorBox message={error} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Updated {formatDhaka(data.generatedAt)}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
          </button>
          <button type="button" onClick={() => csv(data)} className={csvButton}>
            <FiDownload aria-hidden="true" /> CSV
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Students" value={data.people.students} hint={data.people.studentsDisabled ? `${data.people.studentsDisabled} disabled` : 'all active'} />
        <Stat label="Active this week" value={data.people.activeLastWeek} hint="students who logged in (7 days)" />
        <Stat label="Batches" value={data.batches.total} hint={`${running} running · ${data.courses.published}/${data.courses.total} courses published`} />
        <Stat label="Enrollments" value={data.enrollments.byStatus.active ?? 0} hint={`active of ${data.enrollments.total} in total`} />
        <Stat label="Teachers" value={data.people.teachers} />
        <Stat label="Admins" value={data.people.admins} />
        <Stat label="Certificates issued" value={data.certificates.issued} hint={data.certificates.revoked ? `${data.certificates.revoked} revoked` : undefined} tone="good" />
        <Stat label="Failed messages" value={data.certificates.deliveryFailed} hint={data.certificates.deliveryFailed ? 'certificate email / SMS to send again' : 'no certificate message failed'} tone={data.certificates.deliveryFailed ? 'warn' : 'normal'} />
      </div>

      <ChartCard title="New enrollments" text="Last 6 months (Bangladesh time).">
        <ColumnChart
          ariaLabel="New enrollments per month"
          unit=""
          max={1}
          data={data.enrollmentsByMonth.map((m) => ({ label: monthName(m.month), value: m.count }))}
        />
      </ChartCard>

      {data.batchRows.length === 0 ? (
        <EmptyBox>No batch yet.</EmptyBox>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#F5F8FB] text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className={th}>Batch</th>
                <th className={th}>Students</th>
                <th className={th}>Classes taken</th>
                <th className={th}>Attendance</th>
                <th className={th}>Result</th>
                <th className={th}>Need attention</th>
                <th className={th}>Certificates</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.batchRows.map((batch) => (
                <tr key={batch.id}>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => onOpenBatch(batch.id)} className="text-left">
                      <span className="font-bold text-[#3A5A78] underline-offset-2 hover:underline">{batch.code}</span>
                      <span className="block text-xs text-slate-500">{batch.courseTitle}</span>
                    </button>
                  </td>
                  <td className="px-4 py-3 font-semibold">{batch.students}</td>
                  <td className="px-4 py-3">{batch.classesTaken}</td>
                  <td className={`px-4 py-3 font-bold ${batch.averageAttendance !== null && batch.averageAttendance < 70 ? 'text-red-600' : 'text-[#263D55]'}`}>{percentText(batch.averageAttendance)}</td>
                  <td className="px-4 py-3 font-bold text-[#263D55]">{percentText(batch.averageResult)}</td>
                  <td className="px-4 py-3">
                    {batch.needAttention ? <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">{batch.needAttention}</span> : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-4 py-3">{batch.certificatesIssued}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ----------------------------------------------------------- batch report */

function BatchReportView({ initialBatchId }: { initialBatchId: string }) {
  const { batches, batchId, setBatchId, data, loading, error, load, noBatches } = useBatchData(
    getBatchReport,
    'the report',
    listReportBatches,
  );

  // Coming from the overview: jump to the chosen batch.
  useEffect(() => {
    if (initialBatchId && batches.some((b) => b.id === initialBatchId)) setBatchId(initialBatchId);
  }, [initialBatchId, batches, setBatchId]);

  function csv(report: BatchReport) {
    downloadCsv(`report-${report.batch.code}.csv`, [
      ['Student ID', 'Name', 'Classes attended', 'Classes counted', 'Attendance %', 'Result %', 'Exams taken', 'Exams total', 'Assignments done', 'Assignments total', 'Certificate', 'Needs attention'],
      ...report.rows.map((r) => [
        r.studentId, r.fullName, r.attendance.attended, r.attendance.total, r.attendance.percent, r.resultPercent,
        r.examsTaken, r.examsTotal, r.assignmentsDone, r.assignmentsTotal, r.certificate ?? '',
        r.reasons.map((x) => REASON_LABEL[x]).join(' + '),
      ]),
    ]);
  }

  const attention = data?.rows.filter((r) => r.reasons.length) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batch report"
        text="Attendance, results, exams, assignments and certificates of one batch."
        batches={batches}
        batchId={batchId}
        onBatch={setBatchId}
        loading={loading}
        onRefresh={() => void load()}
        action={
          data ? (
            <button type="button" onClick={() => csv(data)} className={csvButton}>
              <FiDownload aria-hidden="true" /> CSV
            </button>
          ) : undefined
        }
      />

      <ErrorBox message={error} />
      {noBatches && <EmptyBox>No batch yet.</EmptyBox>}

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Students" value={data.kpis.students} />
            <Stat label="Classes taken" value={`${data.kpis.classesTaken} / ${data.kpis.classesTotal}`} hint="cancelled classes not counted" />
            <Stat label="Average attendance" value={percentText(data.kpis.averageAttendance)} tone={data.kpis.averageAttendance !== null && data.kpis.averageAttendance < data.thresholds.attendance ? 'warn' : 'normal'} />
            <Stat label="Average result" value={percentText(data.kpis.averageResult)} />
            <Stat label="Need attention" value={data.kpis.needAttention} hint={`attendance < ${data.thresholds.attendance}% or result < ${data.thresholds.result}%`} tone={data.kpis.needAttention ? 'warn' : 'good'} />
            <Stat label="Certificates" value={data.kpis.certificatesIssued} hint={data.kpis.certificatesRevoked ? `${data.kpis.certificatesRevoked} revoked` : 'issued'} tone="good" />
          </div>

          <ChartCard title="Attendance by class" text={`Share of students who came (Present + Late). Red = below ${data.thresholds.attendance}%.`}>
            {data.attendanceByClass.length === 0 ? (
              <p className="text-sm text-slate-400">No attendance has been taken yet.</p>
            ) : (
              <ColumnChart
                ariaLabel="Attendance percent per class"
                lowBelow={data.thresholds.attendance}
                data={data.attendanceByClass.map((c, i) => ({
                  label: String(i + 1),
                  value: c.percent,
                  title: `${c.title}: ${c.present} present, ${c.late} late, ${c.absent} absent, ${c.excused} excused`,
                }))}
              />
            )}
          </ChartCard>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Students by attendance">
              <BucketBars data={data.attendanceBuckets} tones={BUCKET_TONES} />
            </ChartCard>
            <ChartCard title="Students by result">
              <BucketBars data={data.resultBuckets} tones={BUCKET_TONES} />
            </ChartCard>
          </div>

          {data.exams.length > 0 && (
            <ReportTable title="Exams" head={['Exam', 'Took it', 'Average', 'Highest', 'Lowest', 'Pass rate']}>
              {data.exams.map((exam) => (
                <tr key={exam.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{exam.title} <span className="font-normal text-slate-400">/ {exam.totalMarks}</span></td>
                  <td className="px-4 py-3">{exam.attempted} <span className="text-xs text-slate-400">({percentText(exam.participation)})</span></td>
                  <td className="px-4 py-3">{exam.average ?? '—'}</td>
                  <td className="px-4 py-3">{exam.highest ?? '—'}</td>
                  <td className="px-4 py-3">{exam.lowest ?? '—'}</td>
                  <td className="px-4 py-3">{percentText(exam.passRate)}</td>
                </tr>
              ))}
            </ReportTable>
          )}

          {data.assignments.length > 0 && (
            <ReportTable title="Assignments" head={['Assignment', 'Submitted', 'Late', 'Graded', 'Average']}>
              {data.assignments.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{a.title} <span className="font-normal text-slate-400">/ {a.maxMarks}</span></td>
                  <td className="px-4 py-3">{a.submitted} <span className="text-xs text-slate-400">({percentText(a.submitRate)})</span></td>
                  <td className="px-4 py-3">{a.late}</td>
                  <td className="px-4 py-3">{a.graded}</td>
                  <td className="px-4 py-3">{a.average ?? '—'}</td>
                </tr>
              ))}
            </ReportTable>
          )}

          {attention.length > 0 && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
              <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-amber-900">
                <FiAlertTriangle aria-hidden="true" /> Students who need attention ({attention.length})
              </h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {attention.map((r) => (
                  <li key={r.userId} className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-sm shadow-xs">
                    <Avatar userId={r.userId} name={r.fullName} avatar={r.avatar} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-slate-900">{r.fullName}</span>
                      <span className="text-xs text-slate-500">
                        {r.reasons.map((x) => REASON_LABEL[x]).join(' · ')} — attendance {percentText(r.attendance.percent)}, result {percentText(r.resultPercent)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data.top.length > 0 && (
            <ChartCard title="Top students" text="By result percent.">
              <ol className="space-y-2">
                {data.top.map((s, index) => (
                  <li key={s.userId} className="flex items-center gap-3 text-sm">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F5F8FB] text-xs font-extrabold text-[#3A5A78]">{index + 1}</span>
                    <Avatar userId={s.userId} name={s.fullName} avatar={s.avatar} size={30} />
                    <span className="min-w-0 flex-1 truncate font-semibold text-slate-900">{s.fullName}</span>
                    <span className="font-bold text-[#263D55]">{percentText(s.resultPercent)}</span>
                  </li>
                ))}
              </ol>
            </ChartCard>
          )}

          <ReportTable title="All students" head={['Student', 'Attendance', 'Result', 'Exams', 'Assignments', 'Certificate']}>
            {data.rows.map((r) => (
              <tr key={r.userId}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar userId={r.userId} name={r.fullName} avatar={r.avatar} size={34} />
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{r.fullName}</p>
                      <p className="text-xs text-slate-400">{r.studentId ?? ''}</p>
                    </div>
                  </div>
                </td>
                <td className={`px-4 py-3 font-bold ${r.reasons.includes('low_attendance') ? 'text-red-600' : 'text-[#263D55]'}`}>{percentText(r.attendance.percent)}</td>
                <td className={`px-4 py-3 font-bold ${r.reasons.includes('low_result') ? 'text-red-600' : 'text-[#263D55]'}`}>{percentText(r.resultPercent)}</td>
                <td className="px-4 py-3">{r.examsTaken} / {r.examsTotal}</td>
                <td className="px-4 py-3">{r.assignmentsDone} / {r.assignmentsTotal}</td>
                <td className="px-4 py-3">
                  {r.certificate ? <Pill tone={r.certificate === 'issued' ? 'published' : 'failed'}>{r.certificate === 'issued' ? 'Issued' : 'Revoked'}</Pill> : <span className="text-slate-300">—</span>}
                </td>
              </tr>
            ))}
          </ReportTable>
        </>
      )}
    </div>
  );
}

function ReportTable({ title, head, children }: { title: string; head: string[]; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 font-display text-base font-extrabold text-[#263D55]">{title}</h3>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-[#F5F8FB] text-xs uppercase tracking-wider text-slate-500">
            <tr>{head.map((h) => <th key={h} className={th}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">{children}</tbody>
        </table>
      </div>
    </section>
  );
}