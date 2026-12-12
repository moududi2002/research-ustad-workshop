// frontend/src/components/class/chat/Composer.tsx
//
// Message box: Enter sends, Shift+Enter makes a new line. A picture can be
// attached (button or paste); the text then becomes its caption.

'use client';

import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FiImage, FiSend, FiX } from 'react-icons/fi';

import { shrinkPicture } from '@/lib/class/classAccountApi';
import { MAX_CHAT_LENGTH } from './chatUtils';

export default function Composer({
  onSend,
  onSendImage,
  onTyping,
  disabled = false,
  placeholder = 'Write a message...',
  label = 'Message',
}: {
  // Resolves when sent. A rejection keeps the text so nothing is lost.
  onSend: (body: string) => Promise<void>;
  // When given, a picture can be attached.
  onSendImage?: (picture: Blob, caption: string) => Promise<void>;
  // true while the person types, false when they stop or send.
  onTyping?: (active: boolean) => void;
  disabled?: boolean;
  placeholder?: string;
  label?: string;
}) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<{ blob: Blob; url: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const clean = text.trim();
  const canSend = (Boolean(clean) || Boolean(picked)) && !busy && !disabled;

  // The preview address is released when it is replaced or the box closes.
  useEffect(() => () => {
    if (picked) URL.revokeObjectURL(picked.url);
  }, [picked]);

  async function take(chosen: File | undefined) {
    if (!chosen || !onSendImage) return;

    if (!chosen.type.startsWith('image/')) {
      toast.error('Please choose a picture (JPG, PNG or WebP).');
      return;
    }

    if (chosen.size > 20 * 1024 * 1024) {
      toast.error('This picture is too big. Choose one under 20 MB.');
      return;
    }

    try {
      const blob = await shrinkPicture(chosen);

      setPicked({ blob, url: URL.createObjectURL(blob) });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not prepare the picture.');
    }
  }

  async function send() {
    if (!canSend) return;

    setBusy(true);
    onTyping?.(false);

    try {
      if (picked && onSendImage) await onSendImage(picked.blob, clean);
      else await onSend(clean);

      setText('');
      setPicked(null);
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
      className="border-t border-slate-100 bg-white p-3"
    >
      {picked && (
        <div data-testid="picked-picture" className="mb-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F5F8FB] p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={picked.url} alt="Picture to send" className="h-16 w-16 rounded-lg object-cover" />
          <p className="min-w-0 flex-1 text-xs text-slate-600">Picture ready. Write a caption if you like, then press Send.</p>
          <button type="button" onClick={() => setPicked(null)} aria-label="Remove the picture" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-white">
            <FiX aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        {onSendImage && (
          <>
            <input
              ref={file}
              type="file"
              accept="image/*"
              data-testid="chat-file-input"
              className="sr-only"
              aria-label="Choose a picture"
              onChange={(event) => {
                const chosen = event.target.files?.[0];

                event.target.value = '';
                void take(chosen);
              }}
            />
            <button
              type="button"
              onClick={() => file.current?.click()}
              disabled={disabled || busy}
              aria-label="Attach a picture"
              title="Attach a picture"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-200 text-lg text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <FiImage aria-hidden="true" />
            </button>
          </>
        )}

        <div className="min-w-0 flex-1">
          <textarea
            aria-label={label}
            value={text}
            rows={2}
            maxLength={MAX_CHAT_LENGTH}
            disabled={disabled}
            placeholder={disabled ? 'You cannot write to this person.' : picked ? 'Add a caption (optional)...' : placeholder}
            onChange={(event) => {
              setText(event.target.value);
              onTyping?.(event.target.value.length > 0);
            }}
            onBlur={() => onTyping?.(false)}
            onPaste={(event) => {
              const image = Array.from(event.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'));

              if (image && onSendImage) {
                event.preventDefault();
                void take(image);
              }
            }}
            onKeyDown={(event) => {
              // Not while an input method (for example Bangla phonetic) is composing a word.
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                void send();
              }
            }}
            className="max-h-40 w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-hidden focus:border-[#3A5A78] focus:ring-2 focus:ring-[#3A5A78]/20 disabled:bg-slate-50"
          />
          {text.length > MAX_CHAT_LENGTH - 300 && (
            <p className="mt-1 text-right text-[11px] text-slate-400">{text.length} / {MAX_CHAT_LENGTH}</p>
          )}
        </div>
        <button type="submit" disabled={!canSend} aria-label="Send" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#3A5A78] px-4 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50">
          <FiSend aria-hidden="true" /> <span className="hidden sm:inline">{busy ? 'Sending...' : 'Send'}</span>
        </button>
      </div>
    </form>
  );
}