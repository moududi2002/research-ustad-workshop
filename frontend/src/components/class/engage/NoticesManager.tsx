// frontend/src/components/class/engage/NoticesManager.tsx
//
// Notices for a batch. Used by Admin and Teacher (announcements.manage).

'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit2, FiEye, FiEyeOff, FiPlus, FiSend, FiTrash2 } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  deleteNotice,
  getManagedNotices,
  saveNotice,
  type ManagedNotice,
} from '@/lib/class/classEngageApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { EmptyBox, ErrorBox, PageHeader, Pill, useBatchData } from '../assess/AssessUi';
import NoticeFormModal from './NoticeFormModal';
import SendNoticeModal from './SendNoticeModal';
import Avatar from '../shared/Avatar';

export default function NoticesManager() {
  const { batches, batchId, setBatchId, data, loading, error, load, noBatches, noBatchText } =
    useBatchData(getManagedNotices, 'notices');

  const [form, setForm] = useState<{ notice: ManagedNotice | null } | null>(null);
  const [sendFor, setSendFor] = useState<ManagedNotice | null>(null);

  async function toggle(notice: ManagedNotice) {
    const next = notice.status === 'published' ? 'draft' : 'published';

    try {
      await saveNotice(batchId, notice.id, { status: next });
      toast.success(next === 'published' ? 'Notice published' : 'Notice hidden from students');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to change the status.'));
    }
  }

  async function remove(notice: ManagedNotice) {
    if (!window.confirm(`Delete "${notice.title}"?`)) return;

    try {
      await deleteNotice(notice.id);
      toast.success('Notice deleted');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to delete the notice.'));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notices"
        text="Messages students see after they log in. Drafts stay hidden."
        batches={batches}
        batchId={batchId}
        onBatch={setBatchId}
        loading={loading}
        onRefresh={() => void load()}
        action={
          <button type="button" disabled={!batchId} onClick={() => setForm({ notice: null })} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50">
            <FiPlus aria-hidden="true" /> New notice
          </button>
        }
      />

      <ErrorBox message={error} />
      {noBatches && <EmptyBox>{noBatchText}</EmptyBox>}
      {data && data.rows.length === 0 && <EmptyBox>No notices for this batch yet.</EmptyBox>}

      {data && data.rows.length > 0 && (
        <ul className="space-y-3">
          {data.rows.map((notice) => {
            const scheduled = notice.publishAt && new Date(notice.publishAt).getTime() > Date.now();

            return (
              <li key={notice.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900">{notice.title}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <Pill tone={notice.status}>{notice.status === 'published' ? 'Published' : 'Draft'}</Pill>
                      {notice.pinned && <span className="rounded-full bg-rose-50 px-3 py-1 font-bold text-[#B07468]">Pinned</span>}
                      {notice.scope === 'all' && <span className="rounded-full bg-indigo-50 px-3 py-1 font-bold text-indigo-700">All batches</span>}
                      {scheduled && <span className="rounded-full bg-sky-50 px-3 py-1 font-bold text-sky-700">Shows {formatDhaka(notice.publishAt)}</span>}
                      <span className="inline-flex items-center gap-1.5 text-slate-400">
                        <Avatar userId={notice.createdById ?? ''} name={notice.createdByName} avatar={notice.createdByAvatar ?? null} size={20} />
                        {notice.createdByName} · {formatDhaka(notice.createdAt)}
                      </span>
                    </p>
                  </div>

                  {notice.canEdit ? (
                    <div className="flex flex-wrap gap-2">
                      {notice.status === 'published' && (
                        <button type="button" onClick={() => setSendFor(notice)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A5A78] px-3 py-2 text-xs font-bold text-[#3A5A78] hover:bg-[#F5F8FB]">
                          <FiSend aria-hidden="true" /> Email / SMS
                        </button>
                      )}
                      <button type="button" onClick={() => void toggle(notice)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                        {notice.status === 'published' ? <><FiEyeOff aria-hidden="true" /> Unpublish</> : <><FiEye aria-hidden="true" /> Publish</>}
                      </button>
                      <button type="button" onClick={() => setForm({ notice })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                        <FiEdit2 aria-hidden="true" /> Edit
                      </button>
                      <button type="button" onClick={() => void remove(notice)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50">
                        <FiTrash2 aria-hidden="true" /> Delete
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">Only an Admin can change this</span>
                  )}
                </div>

                <p className="mt-3 line-clamp-3 whitespace-pre-line text-sm leading-6 text-slate-600">{notice.body}</p>
              </li>
            );
          })}
        </ul>
      )}

      {sendFor && (
        <SendNoticeModal
          noticeId={sendFor.id}
          noticeTitle={sendFor.title}
          onClose={() => setSendFor(null)}
        />
      )}

      {form && data && (
        <NoticeFormModal
          batchId={data.batch.id}
          batchCode={data.batch.code}
          notice={form.notice}
          canWriteGlobal={data.canWriteGlobal}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            void load();
          }}
        />
      )}
    </div>
  );
}