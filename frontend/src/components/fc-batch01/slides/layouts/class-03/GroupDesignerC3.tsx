// src/components/fc-batch01/slides/layouts/class-03/GroupDesignerC3.tsx
'use client';

// Activity 03 of Class 03 in virtual groups: brief → group board → vote for
// the study that could be repeated → winners. Same slide as Class 02.

import { FiTarget } from 'react-icons/fi';
import type { C3DesignerSlide } from '@/data/fc-batch01/class-03/slide-types';
import type { GroupSharedView } from '@/data/fc-batch01/live/group-types';
import { GroupSlide, type GroupTitles } from '../class-02/GroupDetectiveC2';

const STEPS = [
  ['Scan, log in and join a group', 2],
  ['First one in names the group', 1],
  ['Pick a problem and design the study', 10],
  ['Vote for another group’s design', 4],
  ['Present and spin the wheel', 8],
] as const;

const TITLES: GroupTitles = {
  idle: 'Work in a virtual group from your own phone or computer. Everyone gets a code name, so nobody sees who is who.',
  work: 'Pick one problem, talk in the group chat, and design the study together. Be specific: could another group repeat it?',
  vote: 'Read the designs and vote for the study you could repeat most easily. You cannot vote for your own group.',
  ended: 'The class could repeat these studies most easily. Spin the wheel for each presenting group.',
};

export default function GroupDesignerC3({
  slide,
  colors,
  wheel,
  ...live
}: {
  slide: C3DesignerSlide;
  colors: Record<string, string>;
  wheel: React.ReactNode;
  shared: GroupSharedView;
  apply: (v: GroupSharedView) => void;
  offsetMs: number;
}) {
  return (
    <GroupSlide
      {...live}
      // one line, so that the buttons stay above the footer
      slide={{ ...slide, title: 'Design a Research Methodology' }}
      titles={TITLES}
      tool={{ label: 'Spin the wheel', icon: <FiTarget />, node: wheel }}
      brief={
        <div className="grid h-full grid-cols-2 gap-4">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <h3 className="font-serif text-[22px]">How it works</h3>
            <ol className="mt-4 space-y-3.5">
              {STEPS.map(([label, min], i) => (
                <li key={label} className="flex items-center gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-[16px] font-bold text-white">{i + 1}</span>
                  <span className="flex-1 text-[18px] font-semibold leading-snug">{label}</span>
                  <span className="font-mono text-[15px] font-semibold text-highlight">{min} min</span>
                </li>
              ))}
            </ol>
            {live.shared.stats.students > 0 && (
              <p className="mt-4 text-[15px] font-semibold text-accent">{live.shared.stats.students} students are ready</p>
            )}
          </div>
          <ul className="grid grid-rows-3 gap-3">
            {slide.scenarios.map((s) => (
              <li key={s.id} className="flex items-center gap-4 rounded-2xl border border-border bg-surface px-5 shadow-sm">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl font-serif text-[30px] text-white" style={{ background: colors[s.id] }}>
                  {s.id}
                </span>
                <span>
                  <span className="block text-[14px] font-bold" style={{ color: colors[s.id] }}>{s.label}</span>
                  <span className="block font-serif text-[18px] leading-snug">{s.title}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      }
    />
  );
}
