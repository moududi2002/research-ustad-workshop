// src/components/fc-batch01/live/groups/DesignTask.tsx
//
// The task of Class 03, Activity 03: the research problems to choose from and
// what the other groups will look at.

import { FiCheck } from 'react-icons/fi';
import type { GroupField } from '@/data/fc-batch01/live/group-types';
import { Card } from '../students/StudentShell';
import { DESIGN_CHECKS } from './group-texts';

export default function DesignTask({ fields }: { fields: GroupField[] }) {
  const problems = fields.find((f) => f.key === 'scenario')?.options ?? [];
  return (
    <>
      <Card className="p-4">
        <h2 className="text-lg">Choose one research problem</h2>
        <ul className="mt-2 space-y-2">
          {problems.map((p) => (
            <li key={p} className="flex gap-3 rounded-xl bg-surface-muted px-3.5 py-3">
              <span className="font-serif text-2xl font-semibold leading-none text-accent">{p[0]}</span>
              <span className="text-[14.5px] leading-snug">{p.slice(4)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[14px] leading-snug text-foreground-muted">
          Talk in the chat, then design the study together: question, design, people or data, analysis and ethics.
        </p>
      </Card>
      <DesignChecks title="Be specific: could another group repeat your study?" />
    </>
  );
}

export function DesignChecks({ title }: { title: string }) {
  return (
    <Card className="p-4">
      <h2 className="text-[16px]">{title}</h2>
      <ul className="mt-2 space-y-1.5 text-[14px] leading-snug">
        {DESIGN_CHECKS.map((c) => (
          <li key={c} className="flex gap-2">
            <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden /> {c}
          </li>
        ))}
      </ul>
    </Card>
  );
}
