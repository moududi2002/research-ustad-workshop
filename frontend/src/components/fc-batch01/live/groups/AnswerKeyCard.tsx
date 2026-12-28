// src/components/fc-batch01/live/groups/AnswerKeyCard.tsx

import { FiKey } from 'react-icons/fi';
import type { GapModelAnswer } from '@/data/fc-batch01/live/activity-types';
import { Card } from '../students/StudentShell';

export default function AnswerKeyCard({ items }: { items: GapModelAnswer[] }) {
  return (
    <Card className="border-highlight/50!">
      <h2 className="flex items-center gap-2 text-lg">
        <FiKey className="text-highlight" aria-hidden /> Instructor’s answer key
      </h2>
      <ul className="mt-3 space-y-3">
        {items.map((m) => (
          <li key={m.gap} className="text-[14px] leading-snug">
            <p className="font-bold">{m.gap}</p>
            <p className="text-foreground-muted">
              {m.type}. {m.evidence}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
