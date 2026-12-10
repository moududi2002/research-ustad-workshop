// frontend/src/components/class/student/StudentIdCard.tsx
//
// The Student ID and every course / workshop registered under the
// student's email, with the batch they are in.

'use client';

import Link from 'next/link';
import { useState } from 'react';
import { FiCheckCircle, FiClock, FiCopy } from 'react-icons/fi';

import type { MyPrograms } from '@/lib/class/classProgramsApi';
import { formatDay } from '@/lib/class/dhakaTime';

export default function StudentIdCard({ data }: { data: MyPrograms | null }) {
  const [copied, setCopied] = useState(false);

  if (!data || !data.studentId) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(data!.studentId!);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard can be blocked; the ID is still on screen */
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6" aria-label="Student ID and registrations">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Your Student ID</p>
          <p className="mt-1 font-display text-2xl font-extrabold tracking-wide text-[#263D55] sm:text-3xl">
            {data.studentId}
          </p>
          {data.olderIds.length > 0 && (
            <p className="mt-1 text-xs text-slate-500">
              Earlier registration IDs: {data.olderIds.join(', ')}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:border-[#3A5A78]/50"
        >
          <FiCopy aria-hidden="true" /> {copied ? 'Copied' : 'Copy ID'}
        </button>
      </div>

      {data.programs.length > 0 && (
        <>
          <h3 className="mb-2 mt-5 text-sm font-bold text-slate-700">Registered under your email</h3>

          <ul className="space-y-2">
            {data.programs.map((program) => (
              <li key={program.key} className="rounded-xl border border-slate-200 bg-[#F5F8FB] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-[#263D55]">{program.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {program.shortTitle} · {program.registrationId} · registered {formatDay(program.registeredAt)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {program.batches.length === 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-500">
                      <FiClock aria-hidden="true" /> Batch not announced yet
                    </span>
                  )}

                  {program.batches.map((batch) => {
                    const joined = batch.enrollment === 'active' || batch.enrollment === 'completed';

                    return joined ? (
                      <Link
                        key={batch.id}
                        href={`/class/student/courses/${batch.id}`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                      >
                        <FiCheckCircle aria-hidden="true" /> {batch.name} · Open
                      </Link>
                    ) : (
                      <span
                        key={batch.id}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-500"
                      >
                        <FiClock aria-hidden="true" /> {batch.name} · {batch.enrollment ?? 'not joined'}
                      </span>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}