// frontend/src/components/class/outreach/RecipientPicker.tsx
//
// Step 1 of Compose: who gets the message.
//   Course    students of a course (one batch or all, by enrollment status)
//   Program   everyone who registered for a workshop / course program
//   All       every student account
//   Paste     typed or pasted lines (name, email, phone, Student ID ...)
// People picked from different lists stay picked.

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiAlertTriangle,
  FiBookOpen,
  FiCheck,
  FiClipboard,
  FiCopy,
  FiDownload,
  FiEdit3,
  FiLayers,
  FiMail,
  FiPhone,
  FiSearch,
  FiUserCheck,
  FiUserPlus,
  FiUsers,
  FiX,
} from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  getOutreachRecipients,
  resolveOutreachPeople,
  type OutreachAudience,
  type OutreachChannel,
  type OutreachPerson,
  type RecipientQuery,
} from '@/lib/class/classOutreachApi';
import { downloadCsv } from '@/lib/class/csv';
import { EMAIL_RE, validPhone } from '@/lib/class/outreachText';
import { inputClass } from '../shared/ModalFrame';

export type Picked = OutreachPerson & { ctx: string; ctxLabel: string };

export type Source = 'course' | 'program' | 'all' | 'invite' | 'paste';

const PAGE = 50;

export function peopleCsv(people: OutreachPerson[], filename: string) {
  downloadCsv(filename, [
    ['Name', 'Student ID', 'Registration ID', 'Email', 'Phone', 'University', 'Department', 'Course', 'Batch'],
    ...people.map((p) => [p.name, p.studentId, p.registrationId, p.email, p.phone, p.university, p.department, p.course, p.batch]),
  ]);
}

async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
  } catch {
    toast.error('Could not copy. Select the text and copy it by hand.');
  }
}

function SourceButton({ active, icon: Icon, title, text, onClick }: { active: boolean; icon: typeof FiUsers; title: string; text: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
        active ? 'border-[#263D55] bg-[#263D55] text-white shadow-soft' : 'border-slate-200 bg-white text-slate-700 hover:border-[#3A5A78] hover:bg-[#F5F8FB]'
      }`}
    >
      <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${active ? 'bg-white/15 text-[#F0C9BE]' : 'bg-[#EAF0F6] text-[#3A5A78]'}`}>
        <Icon aria-hidden="true" />
      </span>
      <span>
        <span className="block text-sm font-bold">{title}</span>
        <span className={`mt-0.5 block text-xs ${active ? 'text-slate-200' : 'text-slate-500'}`}>{text}</span>
      </span>
    </button>
  );
}

export default function RecipientPicker({
  audience,
  channel,
  picked,
  setPicked,
  initialSource,
  selectAllFirst = false,
}: {
  audience: OutreachAudience;
  channel: OutreachChannel;
  picked: Record<string, Picked>;
  // Open on this list ("invite" from the Payments page) and pick everyone in it once.
  initialSource?: Source;
  selectAllFirst?: boolean;
  setPicked: React.Dispatch<React.SetStateAction<Record<string, Picked>>>;
}) {
  const [source, setSource] = useState<Source>(initialSource ?? (audience.courses.length ? 'course' : 'all'));
  const autoPicked = useRef(!selectAllFirst);
  const [courseId, setCourseId] = useState(audience.courses[0]?.id ?? '');
  const [batchId, setBatchId] = useState('');
  const [status, setStatus] = useState<NonNullable<RecipientQuery['status']>>('active');
  const [programKey, setProgramKey] = useState(audience.programs[0]?.key ?? '');

  const [list, setList] = useState<OutreachPerson[]>([]);
  const [listLabel, setListLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [onlySelected, setOnlySelected] = useState(false);
  const [page, setPage] = useState(0);

  const [pasteText, setPasteText] = useState('');
  const [invalid, setInvalid] = useState<string[]>([]);

  const course = audience.courses.find((c) => c.id === courseId);

  const ctx = useMemo(() => {
    if (source === 'course') return `course:${courseId}:${batchId}`;
    if (source === 'program') return `program:${programKey}`;
    if (source === 'invite') return 'invite';
    if (source === 'all') return 'all';
    return 'manual';
  }, [source, courseId, batchId, programKey]);

  // Load the list of the chosen source.
  useEffect(() => {
    if (source === 'paste' || (source === 'course' && !courseId)) {
      setList([]);
      setInvalid([]);
      return;
    }

    let alive = true;
    setLoading(true);
    setPage(0);

    const query: RecipientQuery =
      source === 'course'
        ? { source, courseId, batchId: batchId || undefined, status }
        : source === 'program'
          ? { source, programKey }
          : source === 'invite'
            ? { source: 'invite' }
            : { source: 'all' };

    getOutreachRecipients(query)
      .then((data) => {
        if (!alive) return;
        setList(data.people);
        setListLabel(data.label);
        // Coming from Payments: everyone in the list is chosen once.
        if (!autoPicked.current) {
          autoPicked.current = true;
          const context = source === 'invite' ? 'invite' : ctx;
          setPicked((old) => {
            const next = { ...old };
            for (const p of data.people) next[p.id] ??= { ...p, ctx: context, ctxLabel: data.label };
            return next;
          });
        }
      })
      .catch((e) => alive && toast.error(apiError(e, 'Could not load the list.')))
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, [source, courseId, batchId, status, programKey]);

  const pickedList = useMemo(() => Object.values(picked), [picked]);
  const base = onlySelected ? pickedList : list;

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter((p) =>
      [p.name, p.email, p.phone, p.studentId, p.registrationId, p.university, p.batch].some((v) => v?.toLowerCase().includes(q)),
    );
  }, [base, search]);

  useEffect(() => setPage(0), [search, onlySelected]);

  const pageRows = shown.slice(page * PAGE, page * PAGE + PAGE);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const allShownPicked = shown.length > 0 && shown.every((p) => picked[p.id]);

  const reach = (p: OutreachPerson) => (channel === 'email' ? EMAIL_RE.test(p.email) : validPhone(p.phone));

  function add(people: OutreachPerson[], context = ctx, label = listLabel) {
    setPicked((old) => {
      const next = { ...old };
      for (const p of people) if (!next[p.id]) next[p.id] = { ...p, ctx: context, ctxLabel: label };
      return next;
    });
  }

  function remove(ids: string[]) {
    setPicked((old) => {
      const next = { ...old };
      for (const id of ids) delete next[id];
      return next;
    });
  }

  function toggle(p: OutreachPerson) {
    if (picked[p.id]) remove([p.id]);
    else add([p]);
  }

  function toggleAll() {
    if (allShownPicked) remove(shown.map((p) => p.id));
    else add(shown.filter((p) => !picked[p.id]));
  }

  async function findPasted() {
    if (!pasteText.trim()) return toast.error('Type or paste at least one line.');
    setLoading(true);
    try {
      const result = await resolveOutreachPeople(pasteText);
      // Typed people get ids that do not clash with earlier pastes.
      const stamp = Date.now().toString(36);
      const people = result.people.map((p) => (p.source === 'manual' ? { ...p, id: `m:${stamp}:${p.id.slice(2)}` } : p));
      setList(people);
      setListLabel('Typed / pasted');
      setInvalid(result.invalid);
      add(people, 'manual', 'Typed / pasted');
      toast.success(`${people.length} ${people.length === 1 ? 'person' : 'people'} added.`);
    } catch (e) {
      toast.error(apiError(e, 'Could not read the lines.'));
    } finally {
      setLoading(false);
    }
  }

  const reachableCount = pickedList.filter(reach).length;
  const sourceIds = pickedList.filter((p) => p.studentId).map((p) => p.studentId);

  const select = `${inputClass} py-2.5!`;

  return (
    <div className="space-y-5">
      {/* Source */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SourceButton active={source === 'course'} icon={FiBookOpen} title="By course" text="Students of a course or one batch" onClick={() => setSource('course')} />
        <SourceButton active={source === 'program'} icon={FiLayers} title="By registration" text="Workshop / course registrants, even without an account" onClick={() => setSource('program')} />
        <SourceButton active={source === 'all'} icon={FiUsers} title="All students" text={`${audience.allStudents.toLocaleString('en-IN')} student accounts`} onClick={() => setSource('all')} />
        <SourceButton active={source === 'invite'} icon={FiUserPlus} title="No LMS account" text="Batch-01 confirmed students who never created an account" onClick={() => setSource('invite')} />
        <SourceButton active={source === 'paste'} icon={FiEdit3} title="Type or paste" text="Emails, phones, Student IDs — one per line" onClick={() => setSource('paste')} />
      </div>

      {/* Filters of the source */}
      {source === 'course' && (
        <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Course</span>
            <select value={courseId} onChange={(e) => { setCourseId(e.target.value); setBatchId(''); }} className={select}>
              {!audience.courses.length && <option value="">No course yet</option>}
              {audience.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.students})
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Batch</span>
            <select value={batchId} onChange={(e) => setBatchId(e.target.value)} className={select}>
              <option value="">All batches</option>
              {course?.batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name} ({b.active} active)
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Students</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={select}>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="current">Active + completed</option>
              <option value="all">Everyone (also suspended / dropped)</option>
            </select>
          </label>
        </div>
      )}

      {source === 'program' && (
        <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Program</span>
            <select value={programKey} onChange={(e) => setProgramKey(e.target.value)} className={select}>
              {audience.programs.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.title} ({p.registrations} registered)
                </option>
              ))}
            </select>
          </label>
          <p className="self-end text-xs leading-5 text-slate-500">
            Everyone who registered with this program, by email. People who never opened an LMS account are included and
            marked <span className="font-bold text-amber-700">No account</span>.
          </p>
        </div>
      )}

      {source === 'paste' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <label htmlFor="paste-people" className="text-xs font-bold uppercase tracking-wider text-slate-500">
            One person per line
          </label>
          <textarea
            id="paste-people"
            rows={6}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={'Sakib Hasan, sakib@gmail.com, 01712345678, North South University\nRU-2412-0001\nRU-WS01-0050\nmita@example.com, Mita Rahman\n01811111111 01922222222'}
            className={`${inputClass} mt-2 font-mono text-[13px]!`}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-2xl text-xs leading-5 text-slate-500">
              Separate details with a comma, tab or semicolon (you can paste straight from Excel). A Student ID or registration ID
              alone is enough: the rest is filled from the LMS. Order does not matter — name first, then university.
            </p>
            <button type="button" onClick={() => void findPasted()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-[#263D55] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d3045] disabled:opacity-60">
              <FiUserCheck aria-hidden="true" /> {loading ? 'Finding…' : 'Find and add'}
            </button>
          </div>
          {invalid.length > 0 && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <p className="flex items-center gap-1.5 font-bold">
                <FiAlertTriangle aria-hidden="true" /> {invalid.length} line{invalid.length === 1 ? '' : 's'} not used (no email, phone or known ID)
              </p>
              <ul className="mt-1.5 max-h-24 list-inside list-disc overflow-y-auto">
                {invalid.slice(0, 50).map((line, i) => (
                  <li key={i} className="truncate">{line}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-3">
          <div className="relative min-w-[14rem] flex-1">
            <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, email, phone, university…"
              aria-label="Search people"
              className="w-full rounded-xl border border-slate-200 bg-[#F5F8FB] py-2.5 pl-10 pr-3 text-sm outline-hidden focus:border-[#3A5A78] focus:bg-white"
            />
          </div>
          <div className="flex rounded-xl border border-slate-200 bg-[#F5F8FB] p-1 text-xs font-bold">
            <button type="button" onClick={() => setOnlySelected(false)} className={`rounded-lg px-3 py-1.5 ${!onlySelected ? 'bg-white text-[#263D55] shadow-sm' : 'text-slate-500'}`}>
              This list ({list.length})
            </button>
            <button type="button" onClick={() => setOnlySelected(true)} className={`rounded-lg px-3 py-1.5 ${onlySelected ? 'bg-white text-[#263D55] shadow-sm' : 'text-slate-500'}`}>
              Selected ({pickedList.length})
            </button>
          </div>
          <button
            type="button"
            onClick={toggleAll}
            disabled={!shown.length}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {allShownPicked ? <FiX aria-hidden="true" /> : <FiCheck aria-hidden="true" />}
            {allShownPicked ? 'Unselect' : 'Select'} {shown.length === base.length ? 'all' : 'found'} ({shown.length})
          </button>
        </div>

        {loading && !shown.length ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : !shown.length ? (
          <p className="p-10 text-center text-sm text-slate-500">
            {onlySelected ? 'Nobody is selected yet.' : source === 'paste' ? 'Paste lines above and press "Find and add".' : 'Nobody in this list.'}
          </p>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="bg-[#F5F8FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <input type="checkbox" aria-label="Select all shown" checked={allShownPicked} onChange={toggleAll} className="h-4 w-4 accent-[#263D55]" />
                    </th>
                    <th className="px-3 py-3">Name</th>
                    <th className="px-3 py-3">Student ID</th>
                    <th className="px-3 py-3">Reg. ID</th>
                    <th className="px-3 py-3">{channel === 'email' ? 'Email' : 'Phone'}</th>
                    <th className="px-3 py-3">University</th>
                    <th className="px-3 py-3">Batch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.map((p) => {
                    const on = Boolean(picked[p.id]);
                    const ok = reach(p);
                    return (
                      <tr key={p.id} onClick={() => toggle(p)} className={`cursor-pointer transition ${on ? 'bg-[#F2F6FA]' : 'hover:bg-slate-50'}`}>
                        <td className="px-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                          <input type="checkbox" aria-label={`Select ${p.name}`} checked={on} onChange={() => toggle(p)} className="h-4 w-4 accent-[#263D55]" />
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-slate-900">{p.name || <span className="text-slate-400">No name</span>}</p>
                          <p className="text-xs text-slate-400">
                            {p.source === 'registration' && <span className="mr-1.5 font-bold text-amber-700">No account</span>}
                            {p.source === 'manual' && <span className="mr-1.5 font-bold text-violet-600">Typed</span>}
                            {channel === 'email' ? p.phone : p.email}
                          </p>
                        </td>
                        <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                          {p.studentId ? (
                            <button type="button" title="Copy" onClick={() => void copyText(p.studentId, `${p.studentId} copied`)} className="group inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 font-mono text-xs font-semibold text-[#263D55] hover:bg-[#EAF0F6]">
                              {p.studentId} <FiCopy aria-hidden="true" className="text-slate-300 group-hover:text-[#3A5A78]" />
                            </button>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{p.registrationId || <span className="text-slate-300">—</span>}</td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-flex items-center gap-1.5 ${ok ? 'text-slate-700' : 'text-red-500'}`}>
                            {channel === 'email' ? <FiMail aria-hidden="true" className="shrink-0" /> : <FiPhone aria-hidden="true" className="shrink-0" />}
                            <span className="max-w-[14rem] truncate">{(channel === 'email' ? p.email : p.phone) || 'missing'}</span>
                          </span>
                        </td>
                        <td className="max-w-[12rem] truncate px-3 py-2.5 text-slate-600">{p.university || <span className="text-slate-300">—</span>}</td>
                        <td className="max-w-[10rem] truncate px-3 py-2.5 text-slate-600">{p.batch || <span className="text-slate-300">—</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {pageRows.map((p) => {
                const on = Boolean(picked[p.id]);
                return (
                  <li key={p.id}>
                    <label className={`flex gap-3 px-4 py-3 ${on ? 'bg-[#F2F6FA]' : ''}`}>
                      <input type="checkbox" checked={on} onChange={() => toggle(p)} className="mt-1 h-4 w-4 accent-[#263D55]" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-slate-900">{p.name || 'No name'}</span>
                        <span className="block truncate text-xs text-slate-500">{channel === 'email' ? p.email || 'no email' : p.phone || 'no phone'}</span>
                        <span className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                          {p.studentId && <span className="rounded-md bg-[#EAF0F6] px-1.5 py-0.5 font-mono text-[#263D55]">{p.studentId}</span>}
                          {p.registrationId && <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600">{p.registrationId}</span>}
                          {p.source === 'registration' && <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-amber-700">No account</span>}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            {pages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs font-semibold text-slate-500">
                <span>
                  {page * PAGE + 1}–{Math.min(shown.length, (page + 1) * PAGE)} of {shown.length}
                </span>
                <div className="flex gap-2">
                  <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">
                    Previous
                  </button>
                  <button type="button" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Selection summary */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E7D3CD] bg-[#FBF4F1] p-4">
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-extrabold text-[#263D55]">
            {pickedList.length.toLocaleString('en-IN')} selected
          </p>
          <p className="text-xs text-slate-600">
            {reachableCount.toLocaleString('en-IN')} with a valid {channel === 'email' ? 'email' : 'mobile number'}
            {pickedList.length - reachableCount > 0 && (
              <span className="font-semibold text-red-600"> · {pickedList.length - reachableCount} will be skipped</span>
            )}
          </p>
        </div>
        <button
          type="button"
          disabled={!sourceIds.length}
          onClick={() => void copyText(sourceIds.join('\n'), `${sourceIds.length} Student IDs copied`)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <FiClipboard aria-hidden="true" /> Copy Student IDs
        </button>
        <button
          type="button"
          disabled={!pickedList.length}
          onClick={() => peopleCsv(pickedList, `research-ustad-recipients-${new Date().toISOString().slice(0, 10)}.csv`)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <FiDownload aria-hidden="true" /> CSV
        </button>
        <button
          type="button"
          disabled={!pickedList.length}
          onClick={() => setPicked({})}
          className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          <FiX aria-hidden="true" /> Clear
        </button>
      </div>
    </div>
  );
}
