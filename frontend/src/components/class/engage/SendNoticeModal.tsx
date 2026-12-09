// frontend/src/components/class/engage/SendNoticeModal.tsx
//
// Send a published notice to the students by email and / or SMS, and follow
// how the delivery is going. Nothing is sent without pressing "Send".

'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiMail, FiMessageCircle, FiRefreshCw, FiSend } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  getNoticeDelivery,
  retryNotice,
  sendNotice,
  type DeliveryCounts,
  type NoticeDelivery,
} from '@/lib/class/classCommunityApi';
import ModalFrame from '../shared/ModalFrame';
import { ErrorBox } from '../assess/AssessUi';

function Counts({ label, counts }: { label: string; counts: DeliveryCounts }) {
  const total = counts.queued + counts.sending + counts.sent + counts.failed;

  if (!total) return null;

  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span className="w-14 font-bold text-slate-700">{label}</span>
      <span className="font-bold text-emerald-700">{counts.sent} sent</span>
      {counts.queued + counts.sending > 0 && (
        <span className="font-bold text-amber-700">{counts.queued + counts.sending} waiting</span>
      )}
      {counts.failed > 0 && <span className="font-bold text-red-600">{counts.failed} failed</span>}
    </p>
  );
}

export default function SendNoticeModal({
  noticeId,
  noticeTitle,
  onClose,
}: {
  noticeId: string;
  noticeTitle: string;
  onClose: () => void;
}) {
  const [info, setInfo] = useState<NoticeDelivery | null>(null);
  const [error, setError] = useState('');
  const [email, setEmail] = useState(true);
  const [sms, setSms] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setInfo(await getNoticeDelivery(noticeId));
      setError('');
    } catch (err) {
      setError(apiError(err, 'Unable to load the delivery details.'));
    }
  }, [noticeId]);

  useEffect(() => {
    void load();
  }, [load]);

  // While messages are waiting, look again every 8 seconds.
  const waiting = info ? info.email.queued + info.email.sending + info.sms.queued + info.sms.sending : 0;

  useEffect(() => {
    if (!waiting) return;

    const timer = window.setInterval(() => void load(), 8000);

    return () => window.clearInterval(timer);
  }, [waiting, load]);

  async function send() {
    if (!info) return;

    const parts: string[] = [];

    if (email) parts.push(`email to ${info.recipients.withEmail} student(s)`);
    if (sms) parts.push(`SMS to ${info.recipients.withPhone} student(s) (SMS costs money)`);

    if (!window.confirm(`Send "${noticeTitle}" by ${parts.join(' and ')}?`)) return;

    setBusy(true);

    try {
      const result = await sendNotice(noticeId, { email, sms });
      const queued = result.queued.email + result.queued.sms;
      const skipped = result.alreadySent.email + result.alreadySent.sms;

      toast.success(
        queued
          ? `${queued} message(s) are on their way${skipped ? ` (${skipped} already sent before)` : ''}`
          : 'Nothing new to send. Everyone already received it.',
      );
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to send the notice.'));
    } finally {
      setBusy(false);
    }
  }

  async function retry() {
    setBusy(true);

    try {
      const { requeued } = await retryNotice(noticeId);

      toast.success(requeued ? `${requeued} message(s) will be tried again` : 'Nothing to retry');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to retry.'));
    } finally {
      setBusy(false);
    }
  }

  const canSend = Boolean(info?.sendable) && (email || sms) && !busy;
  const canRetry = info?.failed.some((f) => f.canRetry) ?? false;

  return (
    <ModalFrame
      eyebrow="Notice"
      title="Send by email / SMS"
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
            Close
          </button>
          <button
            type="button"
            onClick={() => void send()}
            disabled={!canSend}
            className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50"
          >
            <FiSend aria-hidden="true" /> {busy ? 'Working...' : 'Send'}
          </button>
        </>
      }
    >
      <ErrorBox message={error} />

      <p className="break-words font-display text-lg font-extrabold text-[#263D55]">{noticeTitle}</p>

      {!info && !error && (
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin" /> Loading...
        </p>
      )}

      {info && (
        <>
          <div className="rounded-xl bg-[#F5F8FB] p-4 text-sm text-slate-600">
            <p>
              <strong className="text-slate-900">{info.recipients.students}</strong> enrolled students ·{' '}
              <strong className="text-slate-900">{info.recipients.withEmail}</strong> with an email ·{' '}
              <strong className="text-slate-900">{info.recipients.withPhone}</strong> with a valid phone number
            </p>
          </div>

          {!info.sendable && (
            <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              This notice is a draft or scheduled for later. Publish it (and wait until it is shown) before sending.
            </p>
          )}

          <fieldset className="space-y-3" disabled={!info.sendable}>
            <legend className="mb-1 text-sm font-semibold text-slate-700">Send through</legend>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4 has-[:checked]:border-[#3A5A78] has-[:checked]:bg-[#F5F8FB]">
              <input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} className="h-4 w-4 accent-[#3A5A78]" />
              <FiMail aria-hidden="true" className="text-[#3A5A78]" />
              <span className="text-sm font-semibold text-slate-800">Email</span>
            </label>

            <label
              className={`flex items-center gap-3 rounded-xl border border-slate-200 p-4 has-[:checked]:border-[#3A5A78] has-[:checked]:bg-[#F5F8FB] ${
                info.canSms ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
              }`}
            >
              <input
                type="checkbox"
                checked={sms}
                disabled={!info.canSms}
                onChange={(e) => setSms(e.target.checked)}
                className="h-4 w-4 accent-[#3A5A78]"
              />
              <FiMessageCircle aria-hidden="true" className="text-[#3A5A78]" />
              <span className="text-sm font-semibold text-slate-800">
                SMS
                <span className="ml-2 text-xs font-normal text-slate-500">
                  {info.canSms ? 'costs money' : 'only an Admin can send SMS'}
                </span>
              </span>
            </label>
          </fieldset>

          <p className="text-xs leading-5 text-slate-500">
            Messages are sent in the background, usually within a minute. A student who already received this notice
            through a channel is skipped, so pressing Send twice is safe.
          </p>

          {(info.email.sent + info.email.queued + info.email.sending + info.email.failed +
            info.sms.sent + info.sms.queued + info.sms.sending + info.sms.failed) > 0 && (
            <div className="space-y-2 rounded-xl border border-slate-200 p-4">
              <p className="flex items-center justify-between text-sm font-bold text-slate-800">
                Delivery
                <button type="button" onClick={() => void load()} title="Refresh" className="text-slate-400 hover:text-slate-700">
                  <FiRefreshCw aria-hidden="true" className={waiting ? 'animate-spin' : ''} />
                </button>
              </p>
              <Counts label="Email" counts={info.email} />
              <Counts label="SMS" counts={info.sms} />
            </div>
          )}

          {info.failed.length > 0 && (
            <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-bold text-red-700">Could not be delivered</p>
              <ul className="space-y-1 text-xs text-red-700">
                {info.failed.map((row) => (
                  <li key={row.id} className="break-words">
                    <strong>{row.name}</strong> · {row.channel.toUpperCase()} · {row.error}
                  </li>
                ))}
              </ul>
              {canRetry && (
                <button
                  type="button"
                  onClick={() => void retry()}
                  disabled={busy}
                  className="rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  Try again
                </button>
              )}
            </div>
          )}
        </>
      )}
    </ModalFrame>
  );
}