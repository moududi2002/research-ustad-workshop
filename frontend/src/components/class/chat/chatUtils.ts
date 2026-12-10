// frontend/src/components/class/chat/chatUtils.ts

import type { ChatMessage } from '@/lib/class/classAccountApi';

// Puts new rows into the loaded ones: same number = newer copy wins (for
// example a message that was deleted), result sorted oldest first.
export function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const bySeq = new Map<number, ChatMessage>();

  for (const row of current) bySeq.set(row.seq, row);
  for (const row of incoming) bySeq.set(row.seq, row);

  return [...bySeq.values()].sort((a, b) => a.seq - b.seq);
}

// "10 Dec, 13:35" in Bangladesh time.
export function shortTime(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export const MAX_CHAT_LENGTH = 2000;