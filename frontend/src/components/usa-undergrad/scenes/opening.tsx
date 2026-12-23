// src/components/usa-undergrad/scenes/opening.tsx — cover, outcomes, journey, education system, terms
'use client';

import { PresenceContext, motion } from 'framer-motion';
import Image from 'next/image';
import { PiCheckFatFill } from 'react-icons/pi';
import type { UsaSlide } from '@/data/usa-undergrad/slides';
import { Draw, EASE, FlyingPlane, In, Stage, Takeaway, useStill } from '../kit';
import UsaFlag from '../UsaFlag';
import UsaIcon from '../UsaIcon';
import { USA_LAND, USA_STATE_LINES } from '../usa-map';

type S<K extends UsaSlide['scene']> = { slide: Extract<UsaSlide, { scene: K }> };

/* ---------------- 01 · boarding pass ---------------- */
const ARC = 'M 50 190 C 130 40, 330 40, 410 190';

// The boarding pass stays hidden while the title is introduced, then fades in slowly.
const PASS_DELAY = 5;
const PASS_FADE = 2.5;
const TAKE_OFF = PASS_DELAY + PASS_FADE * 0.7;

export function Cover({ slide }: S<'cover'>) {
  const still = useStill();
  // The last word shares its line with the flag.
  const words = slide.title.split(' ');
  const last = words.pop();

  return (
    <Stage slide={slide} tone="night" title={null} bare>
      {/* Harvard library at dusk (Mikheil Kuzmidi, Unsplash), darkened where the text sits */}
      <Image src="/images/usa-workshop/cover-harvard-library.jpg" alt="" fill sizes="1280px" priority className="object-cover" />
      <div
        className="absolute inset-0"
        aria-hidden
        style={{
          background:
            'linear-gradient(0deg, rgba(17,30,47,0.96) 0%, rgba(17,30,47,0.88) 15%, rgba(17,30,47,0) 36%), linear-gradient(90deg, rgba(20,35,55,0.92) 0%, rgba(20,35,55,0.74) 38%, rgba(20,35,55,0.3) 62%, rgba(20,35,55,0.08) 100%)',
        }}
      />

      <div className="absolute left-16 top-12 flex items-center gap-3">
        <span className="rounded-xl bg-white p-1.5">
          <Image src="/RU_logo.png" alt="" width={40} height={40} className="object-contain" />
        </span>
        <span className="text-[20px] font-semibold">Research Ustad</span>
      </div>

      <div className="absolute left-16 top-[152px] w-[660px]">
        <In from="left">
          <h2 className="text-[84px] font-extrabold! leading-[0.98]">
            {words.join(' ')}{' '}
            <span className="inline-flex items-center gap-7 whitespace-nowrap">
              {last}
              {/* Sized by width: the classroom CSS sets height: auto on every svg, so a height with w-auto collapses to 0. */}
              <UsaFlag className="w-[144px] shrink-0 drop-shadow-[0_10px_18px_rgba(6,14,26,0.55)]" />
            </span>
          </h2>
        </In>
        <In from="left" delay={0.25}>
          <p className="u-display mt-6 text-[38px] leading-tight text-[var(--u-sun)]">{slide.subtitle}</p>
        </In>
        <In delay={0.45}>
          <p className="mt-3 text-[24px] text-[var(--u-mute)]">{slide.line}</p>
        </In>
      </div>

      {/* boarding pass. The deck skips entrance motion on the slide it opens with,
          which is this one, so the pass leaves that context and keeps its own timing. */}
      <PresenceContext.Provider value={null}>
        <motion.div
          className="absolute right-16 top-[124px] w-[460px]"
          initial={still ? false : { opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: PASS_FADE, delay: PASS_DELAY, ease: 'easeInOut' }}
        >
          <div className="overflow-hidden rounded-[28px] bg-white text-[#1d3048] shadow-[0_30px_60px_-20px_rgba(6,14,26,0.7)]">
            <div className="relative h-[270px] bg-[#dfeaf6]">
              <svg viewBox="0 0 975 610" className="absolute left-[56px] top-[4px] w-[348px]" aria-hidden>
                <path d={USA_LAND} fill="#b9d0e7" />
                <path d={USA_STATE_LINES} fill="none" stroke="#dfeaf6" strokeWidth="2.5" strokeLinejoin="round" />
              </svg>
              <svg width="460" height="210" className="absolute left-0 top-2" aria-hidden>
                <path d={ARC} fill="none" stroke="#7f9fc0" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />
                <Draw d={ARC} stroke="#a84a35" strokeWidth={4} strokeLinecap="round" delay={TAKE_OFF} duration={2} />
                <circle cx="50" cy="190" r="9" fill="#1d3048" />
                <circle cx="410" cy="190" r="9" fill="#a84a35" />
              </svg>
              <div className="absolute left-0 top-2">
                <FlyingPlane d={ARC} delay={TAKE_OFF} duration={2} size={46} className="text-[#1d3048]" />
              </div>
              <div className="absolute inset-x-8 bottom-4 flex justify-between">
                <p className="u-display text-[28px]">Bangladesh</p>
                <p className="u-display text-[28px]">USA</p>
              </div>
            </div>
            <div className="relative border-t-[3px] border-dashed! border-[#bccfe2]! px-8 pb-7 pt-6">
              <span className="absolute -left-4 -top-4 h-8 w-8 rounded-full bg-[#1d3048]" />
              <span className="absolute -right-4 -top-4 h-8 w-8 rounded-full bg-[#1d3048]" />
              <dl className="grid grid-cols-2 gap-y-4 text-[17px] text-[#4a6079]">
                <div><dt>Passenger</dt><dd className="text-[22px] font-bold text-[#1d3048]">You</dd></div>
                <div><dt>Class</dt><dd className="text-[22px] font-bold text-[#1d3048]">Undergraduate</dd></div>
                <div><dt>Today</dt><dd className="text-[22px] font-bold text-[#1d3048]">Live workshop</dd></div>
                <div><dt>Boarding</dt><dd className="text-[22px] font-bold text-[#a84a35]">Now</dd></div>
              </dl>
            </div>
          </div>
        </motion.div>
      </PresenceContext.Provider>

      <ul className="absolute inset-x-16 bottom-11 flex justify-between gap-4">
        {slide.topics.map((t, i) => (
          <li key={t.title}>
            <In from="pop" delay={0.7 + i * 0.12} className="flex items-center gap-2.5">
              <UsaIcon name={t.icon} className="h-9 w-9 shrink-0 text-[var(--u-sun)]" />
              <span className="max-w-[150px] text-[18px] font-semibold leading-tight">{t.title}</span>
            </In>
          </li>
        ))}
      </ul>
    </Stage>
  );
}

/* ---------------- 02 · departures board ---------------- */
export function Board({ slide }: S<'board'>) {
  const still = useStill();
  return (
    <Stage slide={slide}>
      <In delay={0.1} className="absolute left-16 top-[98px]">
        <p className="text-[22px] text-[var(--u-mute)]">{slide.lead}</p>
      </In>
      <div className="absolute inset-x-16 top-[146px] rounded-3xl bg-[var(--u-navy)] px-3 py-3">
        {slide.rows.map((r, i) => (
          <motion.div
            key={r.title}
            className="flex h-[64px] items-center gap-6 border-b border-white/10! px-6 text-white last:border-b-0"
            style={{ transformOrigin: 'top' }}
            initial={still ? false : { rotateX: -90, opacity: 0 }}
            animate={{ rotateX: 0, opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.25 + i * 0.16, ease: EASE }}
          >
            <UsaIcon name={r.icon} className="h-9 w-9 shrink-0 text-[#ffc145]" />
            <span className="flex-1 text-[26px] font-semibold">{r.title}</span>
            <In from="pop" delay={0.6 + i * 0.16}>
              <PiCheckFatFill className="h-6 w-6 text-[#7fd6b1]" aria-hidden />
            </In>
          </motion.div>
        ))}
      </div>
      <Takeaway delay={1.5} className="absolute inset-x-16 top-[580px]">{slide.closing}</Takeaway>
    </Stage>
  );
}

/* ---------------- 04 · the whole route ---------------- */
const ROUTE = 'M 64 250 H 1060 A 112 112 0 0 1 1060 474 H 190';
const STOPS = [
  { x: 170, y: 250 }, { x: 450, y: 250 }, { x: 730, y: 250 }, { x: 1010, y: 250 },
  { x: 880, y: 474 }, { x: 550, y: 474 }, { x: 220, y: 474 },
];

export function Route({ slide }: S<'route'>) {
  return (
    <Stage slide={slide} tone="night">
      <In delay={0.1} className="absolute left-16 top-[98px]">
        <p className="text-[24px] text-[var(--u-sun)]">{slide.lead}</p>
      </In>
      <svg className="absolute inset-0" width="1280" height="720" aria-hidden>
        <path d={ROUTE} fill="none" stroke="var(--u-line)" strokeWidth="4" strokeDasharray="2 12" strokeLinecap="round" />
        <Draw d={ROUTE} stroke="#f3c8bb" strokeWidth={5} strokeLinecap="round" delay={0.3} duration={3} />
      </svg>
      {slide.steps.map((s, i) => {
        const p = STOPS[i];
        const end = i === slide.steps.length - 1;
        return (
          <div key={s.title} className="absolute" style={{ left: p.x - 115, top: p.y - 40, width: 230 }}>
            <In from="pop" delay={0.4 + i * 0.4} className="flex flex-col items-center text-center">
              <span
                className="flex h-20 w-20 items-center justify-center rounded-full"
                style={{ background: end ? '#ffc145' : '#f5f9fd', color: '#1d3048' }}
              >
                <UsaIcon name={s.icon} className="h-11 w-11" />
              </span>
              <span className="mt-3 text-[22px] font-semibold leading-tight">{s.title}</span>
            </In>
          </div>
        );
      })}
    </Stage>
  );
}

/* ---------------- 05 · education system ---------------- */
export function System({ slide }: S<'system'>) {
  const still = useStill();
  return (
    <Stage slide={slide}>
      <In delay={0.15} className="absolute left-16 top-[126px]">
        <p className="u-display text-[30px] text-[var(--u-rust)]">{slide.degree}</p>
      </In>
      <div className="absolute inset-x-16 top-[182px] flex h-[96px] gap-1.5">
        {slide.years.map((y, i) => (
          <motion.div
            key={y}
            className="flex flex-1 origin-left flex-col justify-center px-6 first:rounded-l-2xl last:rounded-r-2xl"
            style={{ background: ['#cfe0f1', '#9cc5ec', '#2b5d8f', '#1d3048'][i], color: i < 2 ? '#1d3048' : '#fff' }}
            initial={still ? false : { scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.3 + i * 0.3, ease: EASE }}
          >
            <span className="text-[17px] font-medium opacity-90">Year {i + 1}</span>
            <span className="u-display text-[27px] leading-tight">{y}</span>
          </motion.div>
        ))}
      </div>
      <div className="absolute inset-x-16 top-[336px]">
        <In delay={1.4}>
          <p className="u-display text-[30px]">Four kinds of places to study</p>
        </In>
        <div className="mt-6 grid grid-cols-4 gap-8">
          {slide.colleges.map((c, i) => (
            <In key={c.title} delay={1.55 + i * 0.15}>
              <UsaIcon name={c.icon} className="h-[76px] w-[76px] text-[var(--u-blue)]" />
              <p className="mt-3 text-[25px] font-bold leading-tight">{c.title}</p>
              <p className="mt-1.5 text-[20px] leading-snug text-[var(--u-mute)]">{c.text}</p>
            </In>
          ))}
        </div>
      </div>
    </Stage>
  );
}

/* ---------------- 06 · terms as one degree bar ---------------- */
const PART = [
  { bg: '#9cc5ec', ink: '#1d3048' },
  { bg: '#1d3048', ink: '#ffffff' },
  { bg: '#ffc145', ink: '#1d3048' },
];

export function Terms({ slide }: S<'terms'>) {
  const still = useStill();
  return (
    <Stage slide={slide}>
      <In delay={0.2} className="absolute inset-x-16 top-[132px]">
        <p className="text-[24px]">
          <span className="u-display text-[32px]">{slide.whole.label}</span>
          <span className="ml-4 text-[var(--u-mute)]">{slide.whole.text}</span>
        </p>
        <svg width="1152" height="26" className="mt-2" aria-hidden>
          <Draw d="M 2 26 V 12 H 1150 V 26" stroke="var(--u-ink)" strokeWidth={3} delay={0.3} duration={0.8} />
        </svg>
      </In>
      <div className="absolute inset-x-16 top-[222px] flex gap-1.5">
        {slide.parts.map((p, i) => (
          <div key={p.label} style={{ width: `${p.share}%` }}>
            <motion.div
              className="h-[116px] origin-left border-2 border-white/20! first:rounded-l-2xl"
              style={{ background: PART[i].bg, borderRadius: i === 0 ? '18px 0 0 18px' : i === 2 ? '0 18px 18px 0' : 0 }}
              initial={still ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.5, delay: 0.7 + i * 0.4, ease: EASE }}
            >
              <span className="flex h-full items-center px-6" style={{ color: PART[i].ink }}>
                <span className="u-display text-[32px] leading-none">{p.label}</span>
              </span>
            </motion.div>
            <In delay={1 + i * 0.4}>
              <p className="mt-4 pr-6 text-[23px] leading-snug text-[var(--u-mute)]">{p.text}</p>
            </In>
          </div>
        ))}
      </div>
      <div className="absolute inset-x-16 top-[478px]">
        <In delay={2.1}>
          <p className="u-display text-[26px]">Example majors</p>
        </In>
        <ul className="mt-4 flex flex-wrap gap-3">
          {slide.majors.map((m, i) => (
            <li key={m}>
              <In from="pop" delay={2.2 + i * 0.08}>
                <span className="block rounded-full bg-[var(--u-soft)] px-6 py-2.5 text-[22px] font-semibold">{m}</span>
              </In>
            </li>
          ))}
        </ul>
      </div>
    </Stage>
  );
}
