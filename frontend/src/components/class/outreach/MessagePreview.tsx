// frontend/src/components/class/outreach/MessagePreview.tsx
//
// Live preview of one person's copy. Email: the real email made by the
// server, in a sandboxed frame (desktop / phone width). SMS: a phone bubble
// with the character and SMS-part count.

'use client';

import { useEffect, useState } from 'react';
import { FiChevronLeft, FiChevronRight, FiMonitor, FiSmartphone } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { previewOutreach, type OutreachMessage, type OutreachPerson } from '@/lib/class/classOutreachApi';
import { fillText, htmlHasText, smsInfo } from '@/lib/class/outreachText';

export function PersonSwitcher({
  people,
  index,
  setIndex,
}: {
  people: OutreachPerson[];
  index: number;
  setIndex: (i: number) => void;
}) {
  const person = people[index];

  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5">
      <button
        type="button"
        aria-label="Previous person"
        disabled={people.length < 2}
        onClick={() => setIndex((index - 1 + people.length) % people.length)}
        className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
      >
        <FiChevronLeft />
      </button>
      <div className="min-w-0 flex-1 text-center">
        <p className="truncate text-xs font-bold text-[#263D55]">{person ? person.name || person.email || person.phone : 'Sample student'}</p>
        <p className="text-[11px] text-slate-400">{people.length ? `Preview as ${index + 1} of ${people.length}` : 'Pick people to see their copy'}</p>
      </div>
      <button
        type="button"
        aria-label="Next person"
        disabled={people.length < 2}
        onClick={() => setIndex((index + 1) % people.length)}
        className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
      >
        <FiChevronRight />
      </button>
    </div>
  );
}

export function EmailPreview({ message, person, height = 560 }: { message: OutreachMessage; person?: OutreachPerson; height?: number }) {
  const [html, setHtml] = useState('');
  const [subject, setSubject] = useState('');
  const [error, setError] = useState('');
  const [phone, setPhone] = useState(false);

  const ready = htmlHasText(message.body) && Boolean(message.subject?.trim());
  const key = JSON.stringify([message, person?.id, person?.name]);

  useEffect(() => {
    if (!ready) {
      setHtml('');
      return;
    }
    let alive = true;
    const t = window.setTimeout(() => {
      previewOutreach(message, person)
        .then((data) => {
          if (!alive) return;
          setHtml(data.html ?? '');
          setSubject(data.subject ?? '');
          setError('');
        })
        .catch((e) => alive && setError(apiError(e, 'Preview is not available.')));
    }, 450);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
      <div className="flex items-center gap-3 border-b border-slate-100 bg-[#F5F8FB] px-4 py-3">
        <div className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F0C9BE]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#D7E1EB]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#D7E1EB]" />
        </div>
        <p className="min-w-0 flex-1 truncate text-sm font-bold text-slate-800">{ready ? subject || '…' : 'Subject'}</p>
        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
          <button type="button" title="Computer" aria-pressed={!phone} onClick={() => setPhone(false)} className={`grid h-7 w-7 place-items-center rounded-md ${!phone ? 'bg-[#263D55] text-white' : 'text-slate-500'}`}>
            <FiMonitor />
          </button>
          <button type="button" title="Phone" aria-pressed={phone} onClick={() => setPhone(true)} className={`grid h-7 w-7 place-items-center rounded-md ${phone ? 'bg-[#263D55] text-white' : 'text-slate-500'}`}>
            <FiSmartphone />
          </button>
        </div>
      </div>
      {message.preheader && ready && <p className="truncate border-b border-slate-100 px-4 py-2 text-xs text-slate-500">{fillText(message.preheader, person)}</p>}
      <div className="bg-[#EEF1F5]" style={{ height }}>
        {error ? (
          <p className="p-6 text-sm text-red-600">{error}</p>
        ) : !ready ? (
          <div className="grid h-full place-items-center p-8 text-center text-sm text-slate-400">Write a subject and the email to see the preview here.</div>
        ) : (
          <iframe
            title="Email preview"
            sandbox="allow-popups"
            srcDoc={html}
            className="mx-auto block h-full bg-white transition-[width] duration-300"
            style={{ width: phone ? 375 : '100%' }}
          />
        )}
      </div>
    </div>
  );
}

export function SmsPreview({ body, person, people = 1, total }: { body: string; person?: OutreachPerson; people?: number; total?: number }) {
  const text = fillText(body, person);
  const info = smsInfo(text);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
      <div className="mx-auto w-full max-w-[300px] rounded-[2.2rem] border-[6px] border-[#263D55] bg-[#F5F8FB] p-3 shadow-inner">
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-[#263D55]/80" />
        <p className="text-center text-[11px] font-bold text-slate-500">ResearchUstad</p>
        <div className="mt-3 min-h-[14rem]">
          {text ? (
            <div className="max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 text-[13px] leading-5 text-slate-800 shadow-sm">{text}</div>
          ) : (
            <p className="pt-16 text-center text-xs text-slate-400">The message appears here.</p>
          )}
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-[#F5F8FB] p-2">
          <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Characters</dt>
          <dd className="font-display text-lg font-extrabold text-[#263D55]">{info.length}</dd>
        </div>
        <div className="rounded-xl bg-[#F5F8FB] p-2">
          <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">SMS each</dt>
          <dd className={`font-display text-lg font-extrabold ${info.parts > 2 ? 'text-red-600' : 'text-[#263D55]'}`}>{info.parts}</dd>
        </div>
        <div className="rounded-xl bg-[#F5F8FB] p-2">
          <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total ≈</dt>
          <dd className="font-display text-lg font-extrabold text-[#263D55]">{(total ?? info.parts * Math.max(1, people)).toLocaleString('en-IN')}</dd>
        </div>
      </dl>
      <p className="mt-3 text-[11px] leading-5 text-slate-500">
        {info.unicode
          ? 'Bangla / Unicode: 70 characters per SMS (67 each when longer).'
          : 'English: 160 characters per SMS (153 each when longer).'}{' '}
        {info.length > 0 && `${info.left} characters left in this part.`}
      </p>
    </div>
  );
}
