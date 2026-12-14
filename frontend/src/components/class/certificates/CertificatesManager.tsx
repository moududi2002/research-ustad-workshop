// frontend/src/components/class/certificates/CertificatesManager.tsx
//
// Admin / Super Admin: pick the students of a batch, issue certificates,
// follow the email / SMS delivery, view or download any certificate,
// revoke or restore it. The PDF is drawn on request and never stored.

'use client';

import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiAward, FiDownload, FiEye, FiRotateCcw, FiSend, FiSlash } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  formatCertDate,
  getCertificateRecords,
  getCertificateStudents,
  issueCertificates,
  listCertificateBatches,
  restoreCertificate,
  retryCertificate,
  revokeCertificate,
  type CertificateRecord,
  type CertificateStudentRow,
  type PdfSource,
} from '@/lib/class/classCertificateApi';
import { downloadCsv } from '@/lib/class/csv';
import { EmptyBox, ErrorBox, PageHeader, Pill, useBatchData } from '../assess/AssessUi';
import Avatar from '../shared/Avatar';
import ModalFrame, { Field, FormError, inputClass } from '../shared/ModalFrame';
import CertificateViewerModal from './CertificateViewerModal';
import { DeliveryPill, useCertificateDownload } from './certificateUi';

const todayDhaka = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

type Tab = 'students' | 'issued';

export default function CertificatesManager() {
  const students = useBatchData(getCertificateStudents, 'students', listCertificateBatches);
  const { batches, batchId, setBatchId, data, loading, error, load, noBatches, noBatchText } = students;

  const [tab, setTab] = useState<Tab>('students');
  const [records, setRecords] = useState<CertificateRecord[] | null>(null);
  const [recordsError, setRecordsError] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [minAttendance, setMinAttendance] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [revoking, setRevoking] = useState<CertificateRecord | null>(null);
  const [viewing, setViewing] = useState<{ source: PdfSource; title: string } | null>(null);
  const { busy, download } = useCertificateDownload();

  async function loadRecords() {
    if (!batchId) return;

    setRecordsError('');

    try {
      setRecords((await getCertificateRecords(batchId)).rows);
    } catch (err) {
      setRecordsError(apiError(err, 'Unable to load the issued certificates.'));
    }
  }

  async function refreshAll() {
    setSelected(new Set());
    await Promise.all([load(), tab === 'issued' ? loadRecords() : Promise.resolve()]);
  }

  function openTab(next: Tab) {
    setTab(next);
    if (next === 'issued') void loadRecords();
  }

  function changeBatch(id: string) {
    setBatchId(id);
    setSelected(new Set());
    setRecords(null);
  }

  // Students without an issued certificate can be selected (a revoked one
  // does not count: a new certificate can be issued).
  const open = useMemo(
    () => (data?.rows ?? []).filter((row) => row.certificate?.status !== 'issued'),
    [data],
  );

  function toggle(userId: string) {
    setSelected((current) => {
      const next = new Set(current);

      if (next.has(userId)) next.delete(userId);
      else next.add(userId);

      return next;
    });
  }

  function selectWhere(test: (row: CertificateStudentRow) => boolean) {
    setSelected(new Set(open.filter(test).map((row) => row.userId)));
  }

  function selectMatching() {
    const min = Number(minAttendance);

    selectWhere((row) => minAttendance === '' || (row.attendance.percent !== null && row.attendance.percent >= min));
  }

  async function retry(record: CertificateRecord) {
    try {
      await retryCertificate(record.id);
      toast.success('Queued again. It will be sent in a few seconds.');
      await loadRecords();
    } catch (err) {
      toast.error(apiError(err, 'Unable to send again.'));
    }
  }

  async function restore(record: CertificateRecord) {
    try {
      await restoreCertificate(record.id);
      toast.success('Certificate restored');
      await Promise.all([loadRecords(), load()]);
    } catch (err) {
      toast.error(apiError(err, 'Unable to restore the certificate.'));
    }
  }

  function csv() {
    if (!records) return;

    downloadCsv(`certificates-${data?.batch.code ?? 'batch'}.csv`, [
      ['Certificate ID', 'Student ID', 'Name', 'Email', 'Phone', 'Course', 'Completed on', 'Status', 'Email', 'SMS'],
      ...records.map((r) => [
        r.certificateId, r.studentId, r.fullName, r.email, r.phone, r.title,
        r.completionDate, r.status, r.emailStatus, r.smsStatus,
      ]),
    ]);
  }

  const issuedCount = (data?.rows ?? []).filter((row) => row.certificate?.status === 'issued').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Certificates"
        text="Issue certificates to the students who completed a batch. The student gets an email and an SMS, and finds the PDF on their dashboard."
        batches={batches}
        batchId={batchId}
        onBatch={changeBatch}
        loading={loading}
        onRefresh={() => void refreshAll()}
      />

      <div role="tablist" className="inline-flex gap-1 rounded-xl bg-slate-100 p-1 text-sm font-bold">
        {([['students', 'Students'], ['issued', `Issued${issuedCount ? ` (${issuedCount})` : ''}`]] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => openTab(key)} className={`rounded-lg px-4 py-2 ${tab === key ? 'bg-white text-[#263D55] shadow-xs' : 'text-slate-500'}`}>
            {label}
          </button>
        ))}
      </div>

      <ErrorBox message={error || recordsError} />
      {noBatches && <EmptyBox>{noBatchText}</EmptyBox>}

      {tab === 'students' && data && data.rows.length === 0 && (
        <EmptyBox>No active student in this batch yet.</EmptyBox>
      )}

      {tab === 'students' && data && data.rows.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
            <label className="text-xs font-bold text-slate-600">
              Minimum attendance %
              <input
                type="number"
                min={0}
                max={100}
                value={minAttendance}
                onChange={(e) => setMinAttendance(e.target.value)}
                placeholder="e.g. 70"
                className="mt-1 block w-32 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-hidden focus:border-[#3A5A78]"
              />
            </label>
            <button type="button" onClick={selectMatching} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
              Select matching
            </button>
            <button type="button" onClick={() => selectWhere(() => true)} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
              Select all who can get one ({open.length})
            </button>
            <button type="button" onClick={() => setSelected(new Set())} disabled={selected.size === 0} className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-50 disabled:opacity-40">
              Clear
            </button>

            <button
              type="button"
              disabled={selected.size === 0}
              onClick={() => setConfirm(true)}
              className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-40"
            >
              <FiAward aria-hidden="true" /> Issue to {selected.size} student{selected.size === 1 ? '' : 's'}
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-[#F5F8FB] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-12 px-4 py-3"><span className="sr-only">Select</span></th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Attendance</th>
                  <th className="px-4 py-3">Result</th>
                  <th className="px-4 py-3">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.rows.map((row) => (
                  <tr key={row.userId} className={row.certificate?.status === 'issued' ? 'bg-slate-50/60' : ''}>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${row.fullName}`}
                        disabled={row.certificate?.status === 'issued'}
                        checked={selected.has(row.userId)}
                        onChange={() => toggle(row.userId)}
                        className="h-4 w-4 accent-[#3A5A78]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar userId={row.userId} name={row.fullName} avatar={row.avatar} size={38} />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">{row.fullName}</p>
                          <p className="text-xs text-slate-400">{row.studentId ?? ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {row.attendance.percent === null ? (
                        <span className="text-slate-300">—</span>
                      ) : (
                        <span className={`font-bold ${row.attendance.percent < 70 ? 'text-red-600' : 'text-[#263D55]'}`}>
                          {row.attendance.percent}%
                          <span className="ml-1 text-xs font-normal text-slate-400">({row.attendance.attended}/{row.attendance.total})</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#263D55]">
                      {row.resultPercent === null ? <span className="font-normal text-slate-300">—</span> : `${row.resultPercent}%`}
                    </td>
                    <td className="px-4 py-3">
                      {row.certificate ? (
                        <span className="inline-flex flex-wrap items-center gap-2">
                          <Pill tone={row.certificate.status === 'issued' ? 'published' : 'failed'}>
                            {row.certificate.status === 'issued' ? 'Issued' : 'Revoked'}
                          </Pill>
                          <span className="font-mono text-xs text-slate-500">{row.certificate.certificateId}</span>
                          {row.certificate.status === 'revoked' && (
                            <span className="text-xs text-slate-400">· can be issued again</span>
                          )}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Not issued</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-500">
            Attendance counts Present and Late; Result is the total over everything graded in the batch. Both are for your guidance only: you decide who gets a certificate.
          </p>
        </div>
      )}

      {tab === 'issued' && !records && !recordsError && !noBatches && (
        <p className="py-8 text-center text-sm text-slate-500">Loading...</p>
      )}

      {tab === 'issued' && records && records.length === 0 && (
        <EmptyBox>No certificate has been issued in this batch yet.</EmptyBox>
      )}

      {tab === 'issued' && records && records.length > 0 && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button type="button" onClick={csv} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55]">
              <FiDownload aria-hidden="true" /> CSV
            </button>
          </div>

          <ul className="space-y-3">
            {records.map((record) => {
              const source: PdfSource = { kind: 'admin', id: record.id, certificateId: record.certificateId };
              const failed = record.emailStatus === 'failed' || record.smsStatus === 'failed';

              return (
                <li key={record.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-bold text-slate-900">
                        <Avatar userId={record.userId} name={record.fullName} avatar={record.avatar} size={38} />
                        {record.fullName}
                        <Pill tone={record.status === 'issued' ? 'published' : 'failed'}>
                          {record.status === 'issued' ? 'Issued' : 'Revoked'}
                        </Pill>
                      </p>
                      <p className="mt-1 break-all font-mono text-xs text-slate-500">{record.certificateId}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {record.email}{record.phone ? ` · ${record.phone}` : ''} · {formatCertDate(record.completionDate)} · by {record.issuedByName}
                      </p>

                      {record.status === 'revoked' && record.revokeReason && (
                        <p className="mt-2 text-xs text-red-700">Reason: {record.revokeReason}</p>
                      )}

                      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        Email <DeliveryPill status={record.emailStatus} />
                        SMS <DeliveryPill status={record.smsStatus} />
                      </p>

                      {(record.emailError || record.smsError) && (
                        <p className="mt-2 text-xs text-red-700">
                          {[record.emailError && `Email: ${record.emailError}`, record.smsError && `SMS: ${record.smsError}`].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => setViewing({ source, title: record.fullName })} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
                        <FiEye aria-hidden="true" /> View
                      </button>
                      <button type="button" disabled={busy === record.certificateId} onClick={() => void download(source)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
                        <FiDownload aria-hidden="true" /> {busy === record.certificateId ? 'Preparing...' : 'PDF'}
                      </button>
                      {failed && record.status === 'issued' && (
                        <button type="button" onClick={() => void retry(record)} className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600">
                          <FiSend aria-hidden="true" /> Send again
                        </button>
                      )}
                      {record.status === 'issued' ? (
                        <button type="button" onClick={() => setRevoking(record)} className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50">
                          <FiSlash aria-hidden="true" /> Revoke
                        </button>
                      ) : (
                        <button type="button" onClick={() => void restore(record)} className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50">
                          <FiRotateCcw aria-hidden="true" /> Restore
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {confirm && data && (
        <IssueModal
          batchId={batchId}
          count={selected.size}
          defaultDate={data.defaultCompletionDate}
          userIds={[...selected]}
          onClose={() => setConfirm(false)}
          onDone={() => {
            setConfirm(false);
            setSelected(new Set());
            void load();
            if (tab === 'issued') void loadRecords();
            else setRecords(null);
          }}
        />
      )}

      {revoking && (
        <RevokeModal
          record={revoking}
          onClose={() => setRevoking(null)}
          onDone={() => {
            setRevoking(null);
            void loadRecords();
            void load();
          }}
        />
      )}

      {viewing && (
        <CertificateViewerModal source={viewing.source} title={viewing.title} onClose={() => setViewing(null)} />
      )}
    </div>
  );
}

/* --------------------------------------------------------------- issue */

function IssueModal({
  batchId,
  count,
  defaultDate,
  userIds,
  onClose,
  onDone,
}: {
  batchId: string;
  count: number;
  defaultDate: string;
  userIds: string[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [date, setDate] = useState(defaultDate);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    if (!date) {
      setError('Choose the completion date.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const result = await issueCertificates(batchId, userIds, date);

      toast.success(
        `${result.created} certificate${result.created === 1 ? '' : 's'} issued` +
          (result.alreadyIssued ? `, ${result.alreadyIssued} already had one` : ''),
      );
      onDone();
    } catch (err) {
      setError(apiError(err, 'Unable to issue the certificates.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow="Certificates"
      title={`Issue to ${count} student${count === 1 ? '' : 's'}`}
      onClose={onClose}
      busy={saving}
      onSubmit={submit}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={saving} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="rounded-xl bg-[#3A5A78] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60">
            {saving ? 'Issuing...' : 'Issue & notify'}
          </button>
        </>
      }
    >
      <FormError message={error} />

      <Field label="Completion date (printed on the certificate)">
        <input type="date" value={date} max={todayDhaka()} onChange={(e) => setDate(e.target.value)} className={inputClass} required />
      </Field>

      <p className="rounded-xl bg-[#F5F8FB] p-4 text-sm leading-6 text-slate-600">
        Each student gets an <strong>email</strong> and an <strong>SMS</strong> with their certificate ID and a link
        to the dashboard. The email carries no PDF: the student opens or downloads it from their dashboard.
      </p>
    </ModalFrame>
  );
}

/* -------------------------------------------------------------- revoke */

function RevokeModal({
  record,
  onClose,
  onDone,
}: {
  record: CertificateRecord;
  onClose: () => void;
  onDone: () => void;
}) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await revokeCertificate(record.id, reason.trim());
      toast.success('Certificate revoked');
      onDone();
    } catch (err) {
      setError(apiError(err, 'Unable to revoke the certificate.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow="Certificates"
      title="Revoke certificate"
      onClose={onClose}
      busy={saving}
      onSubmit={submit}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={saving} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="rounded-xl bg-red-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60">
            {saving ? 'Revoking...' : 'Revoke'}
          </button>
        </>
      }
    >
      <FormError message={error} />

      <p className="text-sm leading-6 text-slate-600">
        <strong>{record.fullName}</strong> ({record.certificateId}) will no longer see this certificate, and the
        verification page will say it is revoked. You can restore it later.
      </p>

      <Field label="Reason (optional)">
        <input value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} className={inputClass} placeholder="e.g. Name was wrong" />
      </Field>
    </ModalFrame>
  );
}