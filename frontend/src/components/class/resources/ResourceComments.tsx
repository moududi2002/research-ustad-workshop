// frontend/src/components/class/resources/ResourceComments.tsx
//
// Remarks of a teacher on an Admin's resource, and the Admin's answers.
// Never shown to students.

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { FiMessageSquare, FiSend, FiTrash2 } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import {
  addResourceComment,
  removeResourceComment,
  type ManagedResource,
  type ResourceComment,
} from '@/lib/class/classRoutineApi';
import Avatar from '../shared/Avatar';

export default function ResourceComments({
  resource,
  canDeleteAny,
}: {
  resource: ManagedResource;
  canDeleteAny: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<ResourceComment[]>(resource.comments ?? []);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  if (!resource.canComment && comments.length === 0) return null;

  async function send(event: FormEvent) {
    event.preventDefault();

    if (busy || !text.trim()) return;

    setBusy(true);

    try {
      setComments(await addResourceComment(resource.id, text.trim()));
      setText('');
    } catch (err) {
      toast.error(apiError(err, 'Unable to send the comment.'));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    try {
      setComments(await removeResourceComment(resource.id, id));
    } catch (err) {
      toast.error(apiError(err, 'Unable to delete the comment.'));
    }
  }

  return (
    <div className="basis-full border-t border-slate-100 pt-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 text-xs font-bold text-[#3A5A78] hover:underline"
      >
        <FiMessageSquare aria-hidden="true" /> Comments ({comments.length})
      </button>

      {open && (
        <div data-testid="comments-box" className="mt-3 space-y-3">
          {comments.length === 0 && <p className="text-xs text-slate-500">No comments yet.</p>}

          {comments.map((c) => (
            <div key={c.id} className={`rounded-xl px-4 py-3 text-sm ${c.role === 'teacher' ? 'bg-[#F5F8FB]' : 'bg-[#FBF3F0]'}`}>
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="flex min-w-0 items-center gap-2">
                  {c.userId && <Avatar userId={c.userId} name={c.name} avatar={c.avatar} size={26} />}
                  <span className="min-w-0">
                    <strong className="text-slate-800">{c.mine ? 'You' : c.name}</strong>
                    {c.role !== 'teacher' && ' · Admin'} · {formatDhaka(c.at)}
                  </span>
                </span>
                {(c.mine || canDeleteAny) && (
                  <button type="button" aria-label="Delete comment" onClick={() => void remove(c.id)} className="text-red-500 hover:text-red-700">
                    <FiTrash2 aria-hidden="true" />
                  </button>
                )}
              </div>
              <p className={`mt-1 whitespace-pre-wrap wrap-break-word text-slate-800 ${c.userId ? 'pl-9' : ''}`}>{c.text}</p>
            </div>
          ))}

          {resource.canComment && (
            <form onSubmit={send} className="flex items-end gap-2">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={2}
                maxLength={1000}
                placeholder="Write a comment for the Admin..."
                className="min-h-[44px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-hidden focus:border-[#3A5A78]"
              />
              <button type="submit" disabled={busy || !text.trim()} className="inline-flex items-center gap-1.5 rounded-xl bg-[#3A5A78] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">
                <FiSend aria-hidden="true" /> Send
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}