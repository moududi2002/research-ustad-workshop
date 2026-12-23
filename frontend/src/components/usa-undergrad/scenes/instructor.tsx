// src/components/usa-undergrad/scenes/instructor.tsx — meet your instructor
'use client';

import Image from 'next/image';
import { USA_CAMPUS as CAMPUS, USA_INSTRUCTOR as AIRIN } from '@/data/usaUndergradWorkshop';
import type { UsaSlide } from '@/data/usa-undergrad/slides';
import { Draw, In, Stage } from '../kit';
import { WORLD_BOX, WORLD_LAND, WORLD_USA } from '../world-map';

/** Dhaka and Statesboro (Georgia) on the map, and the way between them. */
const DHAKA = { x: 418.5, y: 99.4 };
const CAMPUS_PIN = { x: 157.7, y: 83.6 };
const WAY = `M ${DHAKA.x} ${DHAKA.y} C 360 10, 225 0, ${CAMPUS_PIN.x} ${CAMPUS_PIN.y}`;

export function Instructor({ slide }: { slide: Extract<UsaSlide, { scene: 'instructor' }> }) {
  return (
    <Stage slide={slide} tone="night">
      <In from="pop" delay={0.15} className="absolute left-16 top-[124px]">
        <div className="relative h-[300px] w-[270px] overflow-hidden rounded-[28px] border-4 border-white! bg-[var(--u-card)]">
          <Image src={AIRIN.photo} alt={AIRIN.name} fill sizes="270px" priority className="object-cover" />
        </div>
      </In>

      <div className="absolute left-[366px] top-[124px] flex h-[300px] w-[350px] flex-col justify-center">
        <In from="left" delay={0.3}>
          <p className="u-display text-[46px] leading-[1.02]">{AIRIN.name}</p>
        </In>
        <In from="left" delay={0.45}>
          <p className="mt-5 text-[22px] leading-snug text-[var(--u-mute)]">
            {AIRIN.study}
            <br />
            {AIRIN.department}
          </p>
          <p className="mt-1 text-[22px] font-semibold leading-snug">{AIRIN.university}</p>
        </In>
      </div>

      <In delay={0.6} className="absolute left-16 top-[458px] w-[652px]">
        <p className="u-display text-[30px] leading-tight text-[var(--u-sun)]">{AIRIN.role}</p>
        <p className="mt-1 text-[22px]">{AIRIN.organisation}</p>
      </In>
      <In delay={0.75} className="absolute left-16 top-[560px] w-[652px]">
        <dl className="flex gap-10">
          {[...AIRIN.facts, { value: AIRIN.interests.join(', '), label: 'Research interests' }].map((f) => (
            <div key={f.label} className="flex flex-col-reverse">
              <dt className="text-[17px] text-[var(--u-mute)]">{f.label}</dt>
              <dd className="text-[24px] font-bold leading-tight">{f.value}</dd>
            </div>
          ))}
        </dl>
      </In>

      {/* campus, in the top corner */}
      <In from="right" delay={0.3} className="absolute right-0 top-0 z-10 w-[500px]">
        <figure>
          <div className="relative h-[316px] overflow-hidden rounded-bl-[48px]">
            <Image src={CAMPUS.src} alt={CAMPUS.alt} fill sizes="1000px" priority className="object-cover object-[24%_50%]" />
          </div>
          <figcaption className="mt-2 pl-12 text-[14px] leading-snug">
            <span className="font-semibold">{CAMPUS.caption}</span>
            <span className="block text-[var(--u-mute)]">{CAMPUS.credit}</span>
          </figcaption>
        </figure>
      </In>

      {/* the world, with the USA lit up */}
      <In delay={0.6} className="absolute right-10 top-[396px] w-[560px]">
        <svg
          viewBox={`0 0 ${WORLD_BOX.width} ${WORLD_BOX.height}`}
          className="block w-full"
          role="img"
          aria-label="World map with the United States highlighted, and a line from Bangladesh to Georgia Southern University"
        >
          <path d={WORLD_LAND} fill="#4b6685" />
          <path d={WORLD_USA} fill="#ffc145" />
          <path d={WAY} fill="none" stroke="#f3c8bb" strokeWidth="1.5" strokeDasharray="1 5" strokeLinecap="round" />
          <Draw d={WAY} stroke="#f3c8bb" strokeWidth={2.5} strokeLinecap="round" delay={1.1} duration={1.8} />
          <circle cx={DHAKA.x} cy={DHAKA.y} r="4.5" fill="#f5f9fd" />
          <circle cx={CAMPUS_PIN.x} cy={CAMPUS_PIN.y} r="5.5" fill="#a84a35" stroke="#fff" strokeWidth="2" />
          <text x={DHAKA.x + 10} y={DHAKA.y + 20} fill="#f5f9fd" fontSize="15" fontWeight="600">Bangladesh</text>
          <text x={CAMPUS_PIN.x + 12} y={CAMPUS_PIN.y + 14} fill="#ffc145" fontSize="17" fontWeight="700">USA</text>
        </svg>
      </In>
    </Stage>
  );
}
