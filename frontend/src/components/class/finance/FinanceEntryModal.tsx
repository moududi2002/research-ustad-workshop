// frontend/src/components/class/finance/FinanceEntryModal.tsx
//
// Add / edit one Investment or Earning record, with optional invoices.

'use client';

import { useRef, useState } from 'react';
import toast from 'react-hot-toast';

import { apiError } from '@/lib/class/classApi';
import { deleteClassFile, type FileInfo } from '@/lib/class/classFilesApi';
import {
  createFinance,
  updateFinance,
  type FinanceEntry,
  type FinanceInput,
  type FinanceKind,
} from '@/lib/class/classFinanceApi';
import FileUploader from '../shared/FileUploader';
import ModalFrame, { Field, inputClass } from '../shared/ModalFrame';
import { InvoiceRow } from './financeUi';

const METHODS: Record<FinanceKind, string[]> = {
  investment: ['Bank card (VISA / Mastercard)', 'Bank transfer', 'CellFin', 'bKash', 'Nagad', 'Cash'],
  earning: ['PayStation settlement', 'Bank transfer', 'bKash', 'Nagad', 'Cash'],
};

const CATEGORY_HINTS: Record<FinanceKind, string[]> = {
  investment: ['Website Development', 'Hosting & Domain', 'Software & Tools', 'Video Recording', 'Marketing', 'Honorarium', 'Office & Equipment'],
  earning: ['Course fee', 'Workshop fee', 'Sponsorship', 'Consultancy', 'Other income'],
};

const today = () => new Date().toISOString().slice(0, 10);
const day = (iso: string | null | undefined) => (iso ? String(iso).slice(0, 10) : '');
const num = (v: string) => (v.trim() === '' ? null : Number(v));

export default function FinanceEntryModal({
  kind,
  entry,
  categories,
  onClose,
  onSaved,
}: {
  kind: FinanceKind;
  entry: FinanceEntry | null;
  categories: string[];
  onClose: () => void;
  onSaved: (entry: FinanceEntry) => void;
}) {
  const isInvestment = kind === 'investment';
  const [title, setTitle] = useState(entry?.title ?? '');
  const [category, setCategory] = useState(entry?.category ?? '');
  const [date, setDate] = useState(day(entry?.date) || today());
  const [amountBdt, setAmountBdt] = useState(entry ? String(entry.amountBdt) : '');
  const [amountUsd, setAmountUsd] = useState(entry?.amountUsd != null ? String(entry.amountUsd) : '');
  const [grossBdt, setGrossBdt] = useState(entry?.grossBdt != null ? String(entry.grossBdt) : '');
  const [paidBy, setPaidBy] = useState(entry?.paidBy ?? '');
  const [method, setMethod] = useState(entry?.method ?? '');
  const [reference, setReference] = useState(entry?.reference ?? '');
  const [nextPaymentDate, setNextPaymentDate] = useState(day(entry?.nextPaymentDate));
  const [validUntil, setValidUntil] = useState(day(entry?.validUntil));
  const [note, setNote] = useState(entry?.note ?? '');
  const [files, setFiles] = useState<FileInfo[]>(entry?.attachments ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Uploaded in this dialog and not saved yet (deleted if the dialog is closed).
  const fresh = useRef<Set<string>>(new Set());

  const close = () => {
    for (const id of fresh.current) void deleteClassFile(id).catch(() => {});
    onClose();
  };

  const removeFile = (file: FileInfo) => {
    setFiles((list) => list.filter((f) => f.id !== file.id));
    if (fresh.current.has(file.id)) {
      fresh.current.delete(file.id);
      void deleteClassFile(file.id).catch(() => {});
    }
  };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');

    const amount = Number(amountBdt);
    if (!title.trim() || title.trim().length < 2) return setError('Write a name (at least 2 letters).');
    if (!date) return setError('Choose the date.');
    if (amountBdt.trim() === '' || Number.isNaN(amount) || amount < 0) return setError('Write the amount in taka (0 or more).');

    const gross = num(grossBdt);
    if (!isInvestment && gross !== null && gross < amount) {
      return setError('The amount before fees cannot be less than the settled amount.');
    }

    const input: FinanceInput = {
      title: title.trim(),
      category: category.trim() || null,
      date,
      amountBdt: amount,
      amountUsd: num(amountUsd),
      method: method.trim() || null,
      reference: reference.trim() || null,
      note: note.trim() || null,
      attachmentIds: files.map((f) => f.id),
      ...(isInvestment
        ? { paidBy: paidBy.trim() || null, nextPaymentDate: nextPaymentDate || null, validUntil: validUntil || null }
        : { grossBdt: gross }),
    };

    setBusy(true);
    try {
      const saved = entry ? await updateFinance(entry.id, input) : await createFinance({ ...input, kind });
      fresh.current.clear();
      toast.success(entry ? 'Saved.' : isInvestment ? 'Investment added.' : 'Earning added.');
      onSaved(saved);
    } catch (e) {
      setError(apiError(e, 'Could not save. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  const listId = `finance-categories-${kind}`;
  const methodsId = `finance-methods-${kind}`;
  const suggestions = [...new Set([...categories, ...CATEGORY_HINTS[kind]])];

  return (
    <ModalFrame
      eyebrow={isInvestment ? 'Investment' : 'Earning'}
      title={entry ? `Edit: ${entry.title}` : isInvestment ? 'Add investment' : 'Add settled earning'}
      onClose={close}
      busy={busy}
      wide
      onSubmit={submit}
      footer={
        <>
          <button type="button" onClick={close} disabled={busy} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="rounded-xl bg-[#263D55] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#3A5A78] disabled:opacity-60">
            {busy ? 'Saving…' : entry ? 'Save changes' : 'Add'}
          </button>
        </>
      }
    >
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <Field label={isInvestment ? 'Product / service with details *' : 'What is this money for *'}>
        <input
          className={inputClass}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={160}
          placeholder={isInvestment ? 'e.g. VPS Hosting (KVM 2, 2 years)' : 'e.g. Batch 01 course fee — PayStation settlement'}
          required
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={isInvestment ? 'Purpose' : 'Source'}>
          <input className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)} list={listId} maxLength={80} placeholder={isInvestment ? 'e.g. Website Development' : 'e.g. Course fee'} />
          <datalist id={listId}>
            {suggestions.map((c) => <option key={c} value={c} />)}
          </datalist>
        </Field>
        <Field label={isInvestment ? 'Purchase / payment date *' : 'Settlement date *'}>
          <input type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} required />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label={isInvestment ? 'Amount (৳) *' : 'Settled amount (৳) *'}>
          <input type="number" inputMode="decimal" min={0} step="0.01" className={inputClass} value={amountBdt} onChange={(e) => setAmountBdt(e.target.value)} required />
        </Field>
        {!isInvestment && (
          <Field label="Before fees (৳)">
            <input type="number" inputMode="decimal" min={0} step="0.01" className={inputClass} value={grossBdt} onChange={(e) => setGrossBdt(e.target.value)} placeholder="Optional" />
          </Field>
        )}
        <Field label="Amount in US$">
          <input type="number" inputMode="decimal" min={0} step="0.01" className={inputClass} value={amountUsd} onChange={(e) => setAmountUsd(e.target.value)} placeholder="Optional" />
        </Field>
        {isInvestment && (
          <Field label="Paid by">
            <input className={inputClass} value={paidBy} onChange={(e) => setPaidBy(e.target.value)} maxLength={120} placeholder="Whose money" />
          </Field>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Payment method">
          <input className={inputClass} value={method} onChange={(e) => setMethod(e.target.value)} list={methodsId} maxLength={60} placeholder="Optional" />
          <datalist id={methodsId}>
            {METHODS[kind].map((m) => <option key={m} value={m} />)}
          </datalist>
        </Field>
        <Field label="Invoice / transaction no.">
          <input className={inputClass} value={reference} onChange={(e) => setReference(e.target.value)} maxLength={120} placeholder="Optional" />
        </Field>
      </div>

      {isInvestment && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Next payment (renewal) date">
            <input type="date" className={inputClass} value={nextPaymentDate} onChange={(e) => setNextPaymentDate(e.target.value)} />
          </Field>
          <Field label="Subscription valid until">
            <input type="date" className={inputClass} value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
          </Field>
        </div>
      )}

      <Field label="Note">
        <textarea className={`${inputClass} min-h-[84px]`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Optional" />
      </Field>

      <div>
        <span className="mb-2 block text-sm font-semibold text-slate-700">Invoices / receipts (optional, up to 10)</span>
        <div className="space-y-2">
          {files.map((file) => (
            <InvoiceRow key={file.id} file={file} onRemove={() => removeFile(file)} />
          ))}
          {files.length < 10 && (
            <FileUploader
              key={files.length}
              purpose="finance_invoice"
              context={{}}
              value={null}
              deleteOnRemove={false}
              label={files.length ? 'Add another invoice' : 'Add invoice'}
              onChange={(file) => {
                if (!file) return;
                fresh.current.add(file.id);
                setFiles((list) => [...list, file]);
              }}
            />
          )}
        </div>
      </div>
    </ModalFrame>
  );
}
