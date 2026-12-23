// frontend/src/components/usa-workshop/InstructorSection.tsx
//
// "Your instructor" on /undergraduate-study-usa: the campus as a wide banner
// with the instructor's portrait on its edge.

import Image from 'next/image';
import { FiArrowUpRight } from 'react-icons/fi';

import Reveal from '@/components/course-module/Reveal';
import { USA_CAMPUS as CAMPUS, USA_INSTRUCTOR as AIRIN } from '@/data/usaUndergradWorkshop';

const LINKS = [
  { label: 'Full profile', href: AIRIN.links.profile },
  { label: 'Google Scholar', href: AIRIN.links.scholar },
  { label: 'LinkedIn', href: AIRIN.links.linkedin },
];

export default function InstructorSection() {
  return (
    <section id="instructor" aria-labelledby="instructor-name" className="container-custom scroll-mt-24 pt-20 lg:pt-24">
      <Reveal>
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B07468]">Your instructor</p>
          <h2 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight text-[#263D55] sm:text-4xl">
            Learn from a student who is in the USA now
          </h2>
        </div>
      </Reveal>

      <Reveal delay={100}>
        <article className="mt-10 overflow-hidden rounded-3xl bg-[#263D55] text-white shadow-card">
          <figure className="relative h-52 sm:h-72 lg:h-[360px]">
            <Image src={CAMPUS.src} alt={CAMPUS.alt} fill sizes="(min-width: 1280px) 1216px, 100vw" className="object-cover object-[30%_50%]" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#263D55] via-[#263D55]/10 to-transparent" />
          </figure>

          <div className="relative grid gap-8 px-6 pb-8 sm:px-10 sm:pb-10 lg:grid-cols-[288px_1fr] lg:gap-12">
            <div className="relative -mt-24 h-48 w-48 overflow-hidden rounded-3xl border-4 border-white bg-[#3A5A78] shadow-2xl shadow-[#14222F]/50 sm:-mt-32 sm:h-60 sm:w-60 lg:-mt-40 lg:h-72 lg:w-72">
              <Image src={AIRIN.photo} alt={AIRIN.name} fill sizes="288px" className="object-cover" />
            </div>

            <div className="lg:pt-2">
              <h3 id="instructor-name" className="font-display text-3xl font-extrabold sm:text-4xl">
                {AIRIN.name}
              </h3>
              <p className="mt-3 text-lg leading-7 text-slate-200">
                {AIRIN.study}, {AIRIN.department}
                <span className="block font-semibold text-white">{AIRIN.university}</span>
              </p>
              <p className="mt-4 border-l-2 border-[#F0C9BE] pl-4 leading-7 text-[#F0C9BE]">
                <span className="font-bold">{AIRIN.role}</span>
                <span className="block text-slate-200">{AIRIN.organisation}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-6 border-t border-white/15 px-6 py-6 sm:px-10 lg:flex-row lg:items-center lg:justify-between">
            <dl className="flex flex-wrap gap-x-10 gap-y-4">
              {AIRIN.facts.map((f) => (
                <div key={f.label} className="flex flex-col-reverse">
                  <dt className="text-sm text-slate-300">{f.label}</dt>
                  <dd className="font-display text-2xl font-extrabold">{f.value}</dd>
                </div>
              ))}
              <div className="flex flex-col-reverse justify-end">
                <dt className="text-sm text-slate-300">Research interests</dt>
                <dd className="font-display text-lg font-bold leading-8">{AIRIN.interests.join(', ')}</dd>
              </div>
            </dl>
            <ul className="flex flex-wrap gap-x-6 gap-y-1">
              {LINKS.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-white underline decoration-[#F0C9BE] decoration-2 underline-offset-4 transition-colors hover:text-[#F0C9BE]"
                  >
                    {l.label}
                    <FiArrowUpRight aria-hidden="true" className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </article>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          {CAMPUS.caption}.{' '}
          <a href={CAMPUS.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-[#263D55]">
            {CAMPUS.credit}
          </a>
        </p>
      </Reveal>
    </section>
  );
}
