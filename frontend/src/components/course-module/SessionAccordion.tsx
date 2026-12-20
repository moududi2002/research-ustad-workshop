// frontend/src/components/foundation-batch01/course-module/SessionAccordion.tsx

'use client';

import { useState } from 'react';
import { FiChevronDown } from 'react-icons/fi';
import { teamProfileUrl, type CourseSession, type Speaker, type TeamPerson } from '@/data/researchFoundationCourse';

interface SessionAccordionProps {
  sessions: CourseSession[];
}

const pad = (value: number) => String(value).padStart(2, '0');

// One id per row (a class split into parts has the same number twice).
const rowId = (session: CourseSession) =>
  session.part ? `${session.number}-${session.part}` : String(session.number);

// Photo of a speaker (the name as initials if the photo cannot load).
function SpeakerPhoto({ person, size = 56 }: { person: TeamPerson; size?: number }) {
  const [failed, setFailed] = useState(false);
  const initials = person.name
    .replace(/^(dr|mr|md|mrs|ms)\.?\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <a
      href={teamProfileUrl(person)}
      target="_blank"
      rel="noopener noreferrer"
      title={`${person.name}: view profile`}
      className="block shrink-0 overflow-hidden rounded-full ring-2 ring-white shadow-sm transition hover:ring-[#C99589]"
      style={{ width: size, height: size }}
    >
      {failed ? (
        <span className="grid h-full w-full place-items-center bg-[#E8EEF4] text-sm font-bold text-[#263D55]">{initials}</span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={person.image}
          alt={person.name}
          width={size}
          height={size}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </a>
  );
}

const nameLink =
  'underline decoration-[#C99589]/60 decoration-2 underline-offset-4 transition hover:text-[#3A5A78] hover:decoration-[#3A5A78]';

function SpeakerBlock({ label, speaker }: { label: string; speaker: Speaker }) {
  const people = speaker.people ?? [];

  return (
    <div className="flex items-start gap-4">
      {people.length > 0 && (
        <div className="flex -space-x-3">
          {people.map((p) => (
            <SpeakerPhoto key={p.id} person={p} size={people.length > 1 ? 48 : 56} />
          ))}
        </div>
      )}
      <div className="min-w-0">
        <dt className="text-xs font-bold uppercase tracking-widest text-slate-500">{label}</dt>
        <dd className="mt-1.5 font-semibold text-[#263D55]">
          {people.length === 1 ? (
            <a href={teamProfileUrl(people[0])} target="_blank" rel="noopener noreferrer" className={nameLink}>
              {speaker.name}
            </a>
          ) : people.length > 1 ? (
            people.map((p, i) => (
              <span key={p.id}>
                {i > 0 && (i === people.length - 1 ? ' and ' : ', ')}
                <a href={teamProfileUrl(p)} target="_blank" rel="noopener noreferrer" className={nameLink}>
                  {p.name}
                </a>
              </span>
            ))
          ) : (
            speaker.name
          )}
        </dd>
        <dd className="text-sm text-slate-500">{speaker.role}</dd>
        <dd className="text-sm text-slate-600">{speaker.designation}</dd>
      </div>
    </div>
  );
}

export default function SessionAccordion({ sessions }: SessionAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(sessions[0] ? rowId(sessions[0]) : null);

  const toggle = (id: string) =>
    setOpenId((current) => (current === id ? null : id));

  return (
    <ol className="divide-y divide-slate-200 border-y border-slate-200">
      {sessions.map((session) => {
        const id = rowId(session);
        const isOpen = openId === id;
        const panelId = `session-panel-${id}`;
        const buttonId = `session-button-${id}`;

        return (
          <li key={id}>
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(id)}
                className="group flex w-full items-stretch gap-5 py-6 text-left focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#3A5A78] focus-visible:ring-offset-2 sm:gap-8"
              >
                <span className="w-14 shrink-0 text-center sm:w-20">
                  <span className="block text-xs font-bold uppercase tracking-widest text-[#3A5A78]">
                    {session.date.month}
                  </span>
                  <span className="block font-display text-4xl font-extrabold leading-none text-[#263D55] sm:text-5xl sm:leading-none">
                    {session.date.day}
                  </span>
                  <span className="mt-1.5 block text-xs text-slate-500">
                    {session.date.weekday}
                  </span>
                </span>

                <span className="flex min-w-0 flex-1 flex-col justify-center border-l border-slate-200 pl-5 sm:pl-8">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#B07468]">
                    Session {pad(session.number)}
                    {session.part ? ` · Part ${session.part}` : ''} · {session.tag}
                  </span>
                  <span className="mt-2 font-display text-lg font-bold leading-snug text-[#263D55] transition-colors group-hover:text-[#3A5A78] sm:text-xl sm:leading-7">
                    {session.title}
                  </span>
                </span>

                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center self-center rounded-full border border-slate-200 text-[#3A5A78] transition-colors group-hover:border-[#3A5A78]"
                >
                  <FiChevronDown
                    className={`h-4 w-4 transition-transform duration-300 motion-reduce:transition-none ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className={`grid transition-[grid-template-rows] duration-500 ease-in-out motion-reduce:transition-none ${
                isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
              }`}
            >
              <div
                className={`overflow-hidden transition-[visibility] ${
                  isOpen ? 'visible duration-0' : 'invisible duration-500'
                }`}
              >
                <div className="flex gap-5 pb-8 sm:gap-8">
                  <div className="w-14 shrink-0 sm:w-20" aria-hidden="true" />

                  <div className="min-w-0 flex-1 border-l border-slate-200 pl-5 sm:pl-8">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                      Topics Covered
                    </p>

                    <ul className="mt-4 grid gap-x-10 gap-y-3 text-[15px] leading-6 text-slate-700 md:grid-cols-2">
                      {session.topics.map((topic) => (
                        <li key={topic} className="flex gap-3">
                          <span
                            aria-hidden="true"
                            className="mt-2.5 h-1.5 w-1.5 shrink-0 bg-[#C99589]"
                          />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-6 border-l-2 border-[#C99589] bg-[#F5F8FB] px-5 py-4">
                      <p className="text-xs font-bold uppercase tracking-widest text-[#B07468]">
                        Interactive Activity
                      </p>
                      <p className="mt-1.5 text-[15px] leading-6 text-slate-800">
                        {session.activity}
                      </p>
                      <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
                        Followed by Q&amp;A Session
                      </p>
                    </div>

                    <dl className="mt-6 grid gap-5 sm:grid-cols-2">
                      <SpeakerBlock label="Keynote Speaker" speaker={session.keynote} />
                      <SpeakerBlock label="Guest Speaker" speaker={session.guest} />
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
