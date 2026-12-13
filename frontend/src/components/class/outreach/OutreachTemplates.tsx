// frontend/src/components/class/outreach/OutreachTemplates.tsx
//
// Saved messages: write once, use many times. "Use" opens Compose with it.

'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit2, FiPlus, FiSend, FiTrash2 } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  deleteOutreachTemplate,
  listOutreachTemplates,
  saveOutreachTemplate,
  type OutreachChannel,
  type OutreachTemplate,
} from '@/lib/class/classOutreachApi';
import { htmlHasText, tokensIn, variableLabel } from '@/lib/class/outreachText';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';
import ModalFrame, { inputClass } from '../shared/ModalFrame';
import { EmailPreview, SmsPreview } from './MessagePreview';
import { EmailEditor, TokenField, VariableButton } from './OutreachEditors';
import { ChannelBadge, OutreachHeader, readable, snippet, when } from './outreachUi';

interface Form {
  id?: string;
  name: string;
  channel: OutreachChannel;
  subject: string;
  preheader: string;
  body: string;
  ctaOn: boolean;
  ctaLabel: string;
  ctaUrl: string;
}

const blank = (channel: OutreachChannel = 'email'): Form => ({
  name: '',
  channel,
  subject: '',
  preheader: '',
  body: '',
  ctaOn: false,
  ctaLabel: 'Open my dashboard',
  ctaUrl: 'https://workshop.researchustad.org/class/student',
});

function Editor({ form, onClose, onSaved }: { form: Form; onClose: () => void; onSaved: (t: OutreachTemplate) => void }) {
  const [f, setF] = useState(form);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((o) => ({ ...o, [k]: v }));

  const message = useMemo(
    () =>
      f.channel === 'email'
        ? { channel: 'email' as const, subject: f.subject, preheader: f.preheader, body: f.body, cta: f.ctaOn ? { label: f.ctaLabel, url: f.ctaUrl } : null }
        : { channel: 'sms' as const, body: f.body },
    [f],
  );

  const ready = f.name.trim().length >= 2 && (f.channel === 'email' ? Boolean(f.subject.trim()) && htmlHasText(f.body) : Boolean(f.body.trim()));

  async function save() {
    setBusy(true);
    try {
      onSaved(await saveOutreachTemplate(f.name.trim(), message, f.id));
      toast.success('Template saved.');
    } catch (e) {
      toast.error(apiError(e, 'Could not save.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalFrame
      wide
      eyebrow="Template"
      title={f.id ? 'Edit template' : 'New template'}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700">
            Cancel
          </button>
          <button type="button" disabled={!ready || busy} onClick={() => void save()} className="rounded-xl bg-[#263D55] px-6 py-3 text-sm font-bold text-white disabled:opacity-50">
            {busy ? 'Saving…' : 'Save template'}
          </button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">Name</span>
          <input value={f.name} maxLength={80} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Class reminder" className={inputClass} />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">Channel</span>
          <select value={f.channel} disabled={Boolean(f.id)} onChange={(e) => setF((o) => ({ ...o, channel: e.target.value as OutreachChannel, body: '' }))} className={inputClass}>
            <option value="email">Email</option>
            <option value="sms">SMS</option>
          </select>
        </label>
      </div>

      {f.channel === 'email' ? (
        <>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">Subject</span>
              <VariableButton onPick={(k) => set('subject', `${f.subject}{{${k}}}`)} />
            </div>
            <TokenField value={f.subject} onChange={(v) => set('subject', v)} maxLength={200} ariaLabel="Subject" />
          </div>
          <div>
            <span className="mb-2 block text-sm font-semibold text-slate-700">Preview line (optional)</span>
            <TokenField value={f.preheader} onChange={(v) => set('preheader', v)} maxLength={200} ariaLabel="Preview line" />
          </div>
          <EmailEditor value={f.body} onChange={(v) => set('body', v)} />
          <label className="flex items-center gap-3 text-sm font-semibold text-slate-700">
            <input type="checkbox" checked={f.ctaOn} onChange={(e) => set('ctaOn', e.target.checked)} className="h-4 w-4 accent-[#263D55]" /> Add a button
          </label>
          {f.ctaOn && (
            <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
              <input aria-label="Button text" value={f.ctaLabel} onChange={(e) => set('ctaLabel', e.target.value)} className={inputClass} />
              <input aria-label="Button link" value={f.ctaUrl} onChange={(e) => set('ctaUrl', e.target.value)} className={inputClass} />
            </div>
          )}
          <EmailPreview message={message} height={380} />
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">SMS</span>
              <VariableButton onPick={(k) => set('body', `${f.body}{{${k}}}`)} />
            </div>
            <TokenField multiline rows={9} value={f.body} onChange={(v) => set('body', v)} maxLength={1000} ariaLabel="SMS" />
          </div>
          <SmsPreview body={f.body} />
        </div>
      )}
    </ModalFrame>
  );
}

export default function OutreachTemplates() {
  const [rows, setRows] = useState<OutreachTemplate[] | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Form | null>(null);
  const [deleting, setDeleting] = useState<OutreachTemplate | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listOutreachTemplates()
      .then(setRows)
      .catch((e) => setError(apiError(e, 'Could not load the templates.')));
  }, []);

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteOutreachTemplate(deleting.id);
      setRows((list) => list?.filter((t) => t.id !== deleting.id) ?? null);
      setDeleting(null);
      toast.success('Deleted.');
    } catch (e) {
      toast.error(apiError(e, 'Could not delete.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <OutreachHeader
        title="Templates"
        text="Messages you send often — class reminders, payment notes, certificates. Use one and only change what is new."
        actions={
          <button type="button" onClick={() => setEditing(blank())} className="inline-flex items-center gap-2 rounded-xl bg-[#263D55] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d3045]">
            <FiPlus aria-hidden="true" /> New template
          </button>
        }
      />

      {error ? (
        <ErrorBox message={error} />
      ) : !rows ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      ) : !rows.length ? (
        <EmptyBox>No templates yet. Make one here, or press “Save as template” while writing a message.</EmptyBox>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((t) => {
            const vars = [...new Set(tokensIn(t.subject, t.body).used.map((u) => u.key))];
            return (
              <article key={t.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
                <div className="flex items-start gap-3">
                  <ChannelBadge channel={t.channel} />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-bold text-slate-900">{t.name}</h2>
                    <p className="text-xs text-slate-400">
                      {t.createdByName} · {when(t.updatedAt)}
                    </p>
                  </div>
                </div>
                {t.subject && <p className="mt-4 truncate text-sm font-semibold text-[#263D55]">{readable(t.subject)}</p>}
                <p className="mt-1 line-clamp-3 flex-1 text-sm leading-6 text-slate-600">{snippet(t.body, 220)}</p>
                {vars.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {vars.map((k) => (
                      <span key={k} className="rounded-full bg-[#EAF0F6] px-2 py-0.5 text-[11px] font-bold text-[#263D55]">
                        <span className="text-[#D79A89]">@</span>
                        {variableLabel(k)}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
                  <Link href={`/class/admin/outreach/compose?template=${t.id}`} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#263D55] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1d3045]">
                    <FiSend aria-hidden="true" /> Use
                  </Link>
                  <button
                    type="button"
                    title="Edit"
                    onClick={() =>
                      setEditing({
                        id: t.id,
                        name: t.name,
                        channel: t.channel,
                        subject: t.subject ?? '',
                        preheader: t.preheader ?? '',
                        body: t.body,
                        ctaOn: Boolean(t.cta),
                        ctaLabel: t.cta?.label ?? blank().ctaLabel,
                        ctaUrl: t.cta?.url ?? blank().ctaUrl,
                      })
                    }
                    className="rounded-xl border border-slate-200 px-3 text-slate-600 hover:bg-slate-50"
                  >
                    <FiEdit2 />
                  </button>
                  <button type="button" title="Delete" onClick={() => setDeleting(t)} className="rounded-xl border border-red-200 px-3 text-red-600 hover:bg-red-50">
                    <FiTrash2 />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editing && (
        <Editor
          form={editing}
          onClose={() => setEditing(null)}
          onSaved={(t) => {
            setRows((list) => [t, ...(list ?? []).filter((x) => x.id !== t.id)]);
            setEditing(null);
          }}
        />
      )}

      {deleting && (
        <ModalFrame
          eyebrow="Template"
          title={`Delete “${deleting.name}”?`}
          onClose={() => setDeleting(null)}
          busy={busy}
          footer={
            <>
              <button type="button" onClick={() => setDeleting(null)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700">
                Keep it
              </button>
              <button type="button" onClick={() => void remove()} disabled={busy} className="rounded-xl bg-red-600 px-6 py-3 text-sm font-bold text-white">
                Delete
              </button>
            </>
          }
        >
          <p className="text-sm text-slate-600">Messages already sent with it are not changed.</p>
        </ModalFrame>
      )}
    </div>
  );
}
