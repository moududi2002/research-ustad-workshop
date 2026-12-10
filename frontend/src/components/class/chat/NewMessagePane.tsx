// frontend/src/components/class/chat/NewMessagePane.tsx
//
// Start a conversation: find a person you may write to, then the first message.

'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiSearch } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { getChatContacts, startChat, type ChatPerson } from '@/lib/class/classAccountApi';
import { ROLE_LABEL } from '../shared/classRoles';
import { ErrorBox } from '../assess/AssessUi';
import Composer from './Composer';

export default function NewMessagePane({
  onBack,
  onStarted,
}: {
  onBack: () => void;
  onStarted: (threadId: string) => void;
}) {
  const [q, setQ] = useState('');
  const [people, setPeople] = useState<ChatPerson[] | null>(null);
  const [needsSearch, setNeedsSearch] = useState(false);
  const [error, setError] = useState('');
  const [chosen, setChosen] = useState<ChatPerson | null>(null);

  // Typing waits a moment, so each letter is not a request.
  useEffect(() => {
    let stopped = false;

    const timer = window.setTimeout(() => {
      getChatContacts(q.trim())
        .then((r) => {
          if (stopped) return;

          setPeople(r.rows);
          setNeedsSearch(r.needsSearch);
          setError('');
        })
        .catch((err) => !stopped && setError(apiError(err, 'Unable to load the list.')));
    }, q ? 300 : 0);

    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [q]);

  async function send(body: string) {
    if (!chosen) return;

    try {
      const { threadId } = await startChat(chosen.userId, body);

      onStarted(threadId);
    } catch (err) {
      toast.error(apiError(err, 'Unable to send the message.'));
      throw err;
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="new-message">
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
        <button type="button" onClick={chosen ? () => setChosen(null) : onBack} aria-label="Back" className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
          <FiArrowLeft aria-hidden="true" />
        </button>
        <p className="font-bold text-slate-900">{chosen ? `Message to ${chosen.fullName}` : 'New message'}</p>
      </div>

      {chosen ? (
        <>
          <div className="flex-1 bg-[#F5F8FB] p-6 text-sm text-slate-500">
            <p className="font-semibold text-slate-700">{chosen.fullName}</p>
            <p className="text-xs">{ROLE_LABEL[chosen.role]}{chosen.studentId ? ` · ${chosen.studentId}` : ''}</p>
            <p className="mt-4 text-xs">Write your first message below. Only this person can read it.</p>
          </div>
          <Composer onSend={send} label="First message" placeholder={`Write to ${chosen.fullName}...`} />
        </>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="border-b border-slate-100 p-3">
            <label className="relative block">
              <span className="sr-only">Search people</span>
              <FiSearch aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(event) => setQ(event.target.value)}
                maxLength={60}
                placeholder="Search by name"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#3A5A78] focus:ring-2 focus:ring-[#3A5A78]/20"
              />
            </label>
            {needsSearch && q.trim().length < 2 && (
              <p className="mt-2 text-xs text-slate-500">Staff are listed. Type at least 2 letters to find a student.</p>
            )}
          </div>

          <ErrorBox message={error} />

          <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto" data-testid="contact-list">
            {people === null && !error && <li className="p-5 text-sm text-slate-400">Loading...</li>}
            {people?.length === 0 && <li className="p-5 text-sm text-slate-500">No one to show. You can write to people in your own courses, and to the staff.</li>}
            {people?.map((person) => (
              <li key={person.userId}>
                <button type="button" onClick={() => setChosen(person)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-[#F5F8FB]">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#263D55] text-sm font-bold text-white">{person.fullName.trim().charAt(0).toUpperCase() || '?'}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-900">{person.fullName}</span>
                    <span className="block text-xs text-slate-500">{ROLE_LABEL[person.role]}{person.studentId ? ` · ${person.studentId}` : ''}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}