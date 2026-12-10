// frontend/src/components/class/chat/Composer.tsx
//
// Message box: Enter sends, Shift+Enter makes a new line.

'use client';

import { useState } from 'react';
import { FiSend } from 'react-icons/fi';

import { MAX_CHAT_LENGTH } from './chatUtils';

export default function Composer({
  onSend,
  disabled = false,
  placeholder = 'Write a message...',
  label = 'Message',
}: {
  // Resolves when sent. A rejection keeps the text so nothing is lost.
  onSend: (body: string) => Promise<void>;
  disabled?: boolean;
  placeholder?: string;
  label?: string;
}) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const clean = text.trim();

  async function send() {
    if (!clean || busy || disabled) return;

    setBusy(true);

    try {
      await onSend(clean);
      setText('');
    } catch {
      // The caller shows the reason.
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
      className="flex items-end gap-2 border-t border-slate-100 bg-white p-3"
    >
      <div className="min-w-0 flex-1">
        <textarea
          aria-label={label}
          value={text}
          rows={2}
          maxLength={MAX_CHAT_LENGTH}
          disabled={disabled}
          placeholder={disabled ? 'You cannot write to this person.' : placeholder}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            // Not while an input method (for example Bangla phonetic) is composing a word.
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void send();
            }
          }}
          className="max-h-40 w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#3A5A78] focus:ring-2 focus:ring-[#3A5A78]/20 disabled:bg-slate-50"
        />
        {text.length > MAX_CHAT_LENGTH - 300 && (
          <p className="mt-1 text-right text-[11px] text-slate-400">{text.length} / {MAX_CHAT_LENGTH}</p>
        )}
      </div>
      <button type="submit" disabled={!clean || busy || disabled} aria-label="Send" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#3A5A78] px-4 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50">
        <FiSend aria-hidden="true" /> <span className="hidden sm:inline">{busy ? 'Sending...' : 'Send'}</span>
      </button>
    </form>
  );
}