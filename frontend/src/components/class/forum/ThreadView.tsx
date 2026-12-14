// frontend/src/components/class/forum/ThreadView.tsx
//
// One thread with its replies. Everything the person may do (edit, delete,
// pin, lock, resolve) is decided by the server and arrives as can* flags.

'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiArrowLeft,
  FiBookmark,
  FiCheckCircle,
  FiEdit2,
  FiLock,
  FiRefreshCw,
  FiTrash2,
  FiUnlock,
} from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  deleteForumPost,
  deleteForumThread,
  editForumPost,
  getForumThread,
  replyForumThread,
  setForumThreadState,
  type ForumPost,
  type ForumThread,
} from '@/lib/class/classCommunityApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { ErrorBox } from '../assess/AssessUi';
import Avatar from '../shared/Avatar';
import { inputClass } from '../shared/ModalFrame';
import ThreadFormModal from './ThreadFormModal';
import { RoleBadge, ThreadFlags } from './forumUi';

const actionButton =
  'inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50';

export default function ThreadView({
  threadId,
  onBack,
  onChanged,
}: {
  threadId: string;
  onBack: () => void;
  // The list behind this screen should reload.
  onChanged: () => void;
}) {
  const [thread, setThread] = useState<ForumThread | null>(null);
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [batchCode, setBatchCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editPost, setEditPost] = useState<{ id: string; body: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await getForumThread(threadId);

      setThread(data.thread);
      setPosts(data.posts);
      setBatchCode(data.batch.code);
    } catch (err) {
      setThread(null);
      setError(apiError(err, 'Unable to open this thread.'));
    } finally {
      setLoading(false);
    }
  }, [threadId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function state(body: { pinned?: boolean; locked?: boolean; resolved?: boolean }, message: string) {
    if (!thread) return;

    try {
      await setForumThreadState(thread.id, body);
      toast.success(message);
      await load();
      onChanged();
    } catch (err) {
      toast.error(apiError(err, 'Unable to change the thread.'));
    }
  }

  async function removeThread() {
    if (!thread || !window.confirm('Delete this thread and all of its replies?')) return;

    try {
      await deleteForumThread(thread.id);
      toast.success('Thread deleted');
      onChanged();
      onBack();
    } catch (err) {
      toast.error(apiError(err, 'Unable to delete the thread.'));
    }
  }

  async function send() {
    if (!thread || !reply.trim()) return;

    setSending(true);

    try {
      await replyForumThread(thread.id, reply.trim());
      setReply('');
      await load();
      onChanged();
    } catch (err) {
      toast.error(apiError(err, 'Unable to post the reply.'));
    } finally {
      setSending(false);
    }
  }

  async function savePost() {
    if (!editPost || !editPost.body.trim()) return;

    try {
      await editForumPost(editPost.id, editPost.body.trim());
      setEditPost(null);
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to save the reply.'));
    }
  }

  async function removePost(post: ForumPost) {
    if (!window.confirm('Delete this reply?')) return;

    try {
      await deleteForumPost(post.id);
      await load();
      onChanged();
    } catch (err) {
      toast.error(apiError(err, 'Unable to delete the reply.'));
    }
  }

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#3A5A78] hover:text-[#263D55]"
      >
        <FiArrowLeft aria-hidden="true" /> All threads
      </button>

      <ErrorBox message={error} />

      {loading && !thread && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {thread && (
        <>
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
            <div className="flex flex-wrap items-center gap-2">
              <ThreadFlags pinned={thread.pinned} locked={thread.locked} resolved={thread.resolved} />
            </div>

            <h1 className="mt-2 wrap-break-word font-display text-xl font-extrabold text-[#263D55]">{thread.title}</h1>

            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Avatar userId={thread.authorId} name={thread.authorName} avatar={thread.avatar} size={40} />
              <span className="font-bold text-slate-700">{thread.authorName}</span>
              <RoleBadge role={thread.authorRole} />
              <span>· {formatDhaka(thread.createdAt)}</span>
              {thread.edited && <span>· edited</span>}
            </p>

            {/* Plain text only: line breaks are kept, nothing is read as HTML. */}
            <p className="mt-4 whitespace-pre-line wrap-break-word text-sm leading-7 text-slate-700">{thread.body}</p>

            {(thread.canResolve || thread.canModerate || thread.canEdit || thread.canDelete) && (
            <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              {thread.canResolve && (
                <button
                  type="button"
                  onClick={() =>
                    void state(
                      { resolved: !thread.resolved },
                      thread.resolved ? 'Thread reopened' : 'Marked as resolved',
                    )
                  }
                  className={actionButton}
                >
                  <FiCheckCircle aria-hidden="true" /> {thread.resolved ? 'Reopen' : 'Mark resolved'}
                </button>
              )}
              {thread.canModerate && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      void state({ pinned: !thread.pinned }, thread.pinned ? 'Thread unpinned' : 'Thread pinned')
                    }
                    className={actionButton}
                  >
                    <FiBookmark aria-hidden="true" /> {thread.pinned ? 'Unpin' : 'Pin'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void state({ locked: !thread.locked }, thread.locked ? 'Thread unlocked' : 'Thread locked')
                    }
                    className={actionButton}
                  >
                    {thread.locked ? <FiUnlock aria-hidden="true" /> : <FiLock aria-hidden="true" />}
                    {thread.locked ? 'Unlock' : 'Lock'}
                  </button>
                </>
              )}
              {thread.canEdit && (
                <button type="button" onClick={() => setEditing(true)} className={actionButton}>
                  <FiEdit2 aria-hidden="true" /> Edit
                </button>
              )}
              {thread.canDelete && (
                <button
                  type="button"
                  onClick={() => void removeThread()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                >
                  <FiTrash2 aria-hidden="true" /> Delete
                </button>
              )}
            </div>
            )}
          </article>

          <h2 className="font-display text-lg font-extrabold text-[#263D55]">
            {posts.length} {posts.length === 1 ? 'reply' : 'replies'}
          </h2>

          {posts.length > 0 && (
            <ul className="space-y-3">
              {posts.map((post) => (
                <li
                  key={post.id}
                  className={`rounded-2xl border bg-white p-5 shadow-soft ${
                    post.authorRole === 'student' ? 'border-slate-200' : 'border-[#C99589]/60'
                  }`}
                >
                  <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <Avatar userId={post.authorId} name={post.authorName} avatar={post.avatar} size={36} />
                    <span className="font-bold text-slate-700">{post.authorName}</span>
                    <RoleBadge role={post.authorRole} />
                    <span>· {formatDhaka(post.createdAt)}</span>
                    {post.edited && <span>· edited</span>}
                  </p>

                  {editPost?.id === post.id ? (
                    <div className="mt-3 space-y-2">
                      <textarea
                        value={editPost.body}
                        onChange={(e) => setEditPost({ id: post.id, body: e.target.value })}
                        maxLength={5000}
                        rows={4}
                        className={`${inputClass} resize-y`}
                        aria-label="Edit reply"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void savePost()}
                          className="rounded-lg bg-[#3A5A78] px-4 py-2 text-xs font-bold text-white hover:bg-[#263D55]"
                        >
                          Save
                        </button>
                        <button type="button" onClick={() => setEditPost(null)} className={actionButton}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 whitespace-pre-line wrap-break-word text-sm leading-7 text-slate-700">{post.body}</p>
                  )}

                  {editPost?.id !== post.id && (post.canEdit || post.canDelete) && (
                    <div className="mt-3 flex gap-3 text-xs font-bold">
                      {post.canEdit && (
                        <button
                          type="button"
                          onClick={() => setEditPost({ id: post.id, body: post.body })}
                          className="text-[#3A5A78] hover:underline"
                        >
                          Edit
                        </button>
                      )}
                      {post.canDelete && (
                        <button type="button" onClick={() => void removePost(post)} className="text-red-600 hover:underline">
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {thread.canReply ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <label htmlFor="forum-reply" className="mb-2 block text-sm font-semibold text-slate-700">
                Your reply
              </label>
              <textarea
                id="forum-reply"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                maxLength={5000}
                rows={4}
                placeholder={thread.locked ? 'This thread is locked. Only staff can reply.' : 'Write a reply...'}
                className={`${inputClass} resize-y`}
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400">{reply.length} / 5000</span>
                <button
                  type="button"
                  onClick={() => void send()}
                  disabled={sending || !reply.trim()}
                  className="rounded-xl bg-[#3A5A78] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50"
                >
                  {sending ? 'Posting...' : 'Post reply'}
                </button>
              </div>
            </div>
          ) : (
            <p className="flex items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">
              <FiLock aria-hidden="true" /> This thread is locked. New replies are turned off.
            </p>
          )}
        </>
      )}

      {editing && thread && (
        <ThreadFormModal
          batchId={thread.batchId}
          batchCode={batchCode}
          thread={thread}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            void load();
            onChanged();
          }}
        />
      )}
    </div>
  );
}