// frontend/src/app/undergraduate-study-usa/page.tsx
//
// Workshop: Undergraduate Study in the USA — From Admission to Scholarship.
// Fees, dates and open / closed come from LMS Batch Management (RegisterCta).

import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  FiAlertCircle,
  FiAward,
  FiBookOpen,
  FiCheckCircle,
  FiClipboard,
  FiCompass,
  FiDollarSign,
  FiFileText,
  FiGlobe,
  FiMap,
  FiMonitor,
  FiSearch,
  FiRepeat,
} from 'react-icons/fi';

import Footer from '@/components/Footer';
import Reveal from '@/components/course-module/Reveal';
import BoardingRoute from '@/components/usa-workshop/BoardingRoute';
import FaqList from '@/components/usa-workshop/FaqList';
import InstructorSection from '@/components/usa-workshop/InstructorSection';
import { RegisterButton, RegistrationNote, SessionDate, WorkshopSettings } from '@/components/usa-workshop/RegisterCta';
import ModuleRoute from '@/components/usa-workshop/ModuleRoute';
import {
  USA_AUDIENCE,
  USA_DEMOS,
  USA_FACTS,
  USA_FAQ,
  USA_MODULES,
  USA_TAKEAWAYS,
  USA_WORKSHOP,
  USA_WORKSHOP_PATH,
} from '@/data/usaUndergradWorkshop';

export const metadata: Metadata = {
  title: `${USA_WORKSHOP.title}: ${USA_WORKSHOP.subtitle} | Research Ustad`,
  description: USA_WORKSHOP.tagline,
  alternates: { canonical: USA_WORKSHOP_PATH },
  openGraph: {
    title: `${USA_WORKSHOP.title}: ${USA_WORKSHOP.subtitle}`,
    description: USA_WORKSHOP.tagline,
    url: USA_WORKSHOP_PATH,
    type: 'website',
  },
};

const DEMO_ICONS = [FiSearch, FiDollarSign, FiMonitor, FiFileText, FiClipboard, FiGlobe];
const AUDIENCE_ICONS = [FiBookOpen, FiRepeat, FiAward, FiGlobe];
const TAKEAWAY_ICONS = [FiMap, FiCompass, FiClipboard, FiAward];

// The last word of the title shares its line with the flag.
const titleStart = USA_WORKSHOP.title.split(' ').slice(0, -1).join(' ');
const titleEnd = USA_WORKSHOP.title.split(' ').slice(-1)[0];

const discount = Math.round((1 - USA_WORKSHOP.price / USA_WORKSHOP.regularPrice) * 100);

function Price({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <span className={`font-display text-4xl font-extrabold ${dark ? 'text-white' : 'text-[#263D55]'}`}>৳{USA_WORKSHOP.price}</span>
      <span className={`pb-1 text-lg font-semibold line-through ${dark ? 'text-slate-300' : 'text-slate-400'}`}>৳{USA_WORKSHOP.regularPrice}</span>
      <span className="mb-1.5 rounded-full bg-[#C99589] px-2.5 py-1 text-xs font-extrabold text-[#263D55]">{discount}% OFF</span>
    </div>
  );
}

function SectionHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B07468]">{eyebrow}</p>
      <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#263D55] sm:text-4xl">{title}</h2>
      {children && <p className="mt-4 text-base leading-7 text-slate-500">{children}</p>}
    </div>
  );
}

export default function UsaUndergradWorkshopPage() {
  return (
    <WorkshopSettings>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 text-[#263D55] backdrop-blur">
        <div className="container-custom flex h-20 items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/images/RU_logo.png" alt="Research Ustad" width={48} height={48} />
            <div>
              <p className="font-bold">Research Ustad</p>
              <p className="text-xs tracking-widest text-[#3A5A78]">LEARNING ACADEMY</p>
            </div>
          </Link>
          <nav className="flex items-center gap-2 sm:gap-6">
            <a href="#modules" className="hidden text-sm font-semibold text-slate-600 transition-colors hover:text-[#263D55] sm:inline">
              Modules
            </a>
            <RegisterButton className="px-5! py-3!" />
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#263D55] text-white">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#3A5A78] opacity-60 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-[#C99589] opacity-20 blur-3xl" />

          <div className="container-custom relative grid gap-12 pb-28 pt-16 sm:pt-20 lg:grid-cols-12 lg:items-center lg:pb-32 lg:pt-24">
            <div className="lg:col-span-7">
              <Reveal>
                <p className="inline-flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
                  <span className="h-px w-8 bg-[#F0C9BE]" aria-hidden="true" />
                  Research Ustad · Workshop
                </p>
              </Reveal>
              <Reveal delay={100}>
                <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.1] sm:text-5xl lg:text-6xl">
                  {titleStart}{' '}
                  <span className="whitespace-nowrap">
                    {titleEnd}
                    {/* A picture of the flag emoji: Windows shows the emoji itself as "US". */}
                    <Image
                      src="/images/usa-workshop/us-flag.svg"
                      alt=""
                      width={100}
                      height={80}
                      priority
                      className="ml-[0.22em] inline-block h-auto w-[1.15em] align-[-0.16em]"
                    />
                  </span>
                  <span className="mt-3 block text-2xl font-bold text-[#F0C9BE] sm:text-3xl">{USA_WORKSHOP.subtitle}</span>
                </h1>
              </Reveal>
              <Reveal delay={200}>
                <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-200">{USA_WORKSHOP.tagline}</p>
              </Reveal>
              <Reveal delay={300}>
                <div className="mt-10 flex flex-wrap items-center gap-4">
                  <RegisterButton light />
                  <a href="#modules" className="hero-btn hero-btn-plain">
                    See the modules
                  </a>
                </div>
                <RegistrationNote className="mt-4 text-sm text-slate-300" />
              </Reveal>
            </div>

            {/* Price card */}
            <Reveal delay={200} className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl bg-white text-[#263D55] shadow-2xl shadow-[#14222F]/40">
                <div className="bg-[#EAF0F6] px-6 pb-5 pt-6 sm:px-8">
                  <BoardingRoute />
                </div>

                {/* Tear line of the boarding pass */}
                <div aria-hidden="true" className="relative h-0 border-t-2 border-dashed border-[#B9C8D6]">
                  <span className="absolute -left-3 -top-3.5 h-6 w-6 rounded-full bg-[#2B435C]" />
                  <span className="absolute -right-3 -top-3.5 h-6 w-6 rounded-full bg-[#2B435C]" />
                </div>

                <div className="px-6 pb-7 pt-6 sm:px-8">
                  <p className="text-sm font-semibold text-slate-600">Early price</p>
                  <div className="mt-1">
                    <Price />
                  </div>
                  <ul className="mt-5 space-y-3 text-sm text-slate-700">
                    {[
                      '1 live session: 2 hours + 30 min Q&A',
                      'Live demos: search, Common App, aid, visa',
                      'Roadmap, checklist and resources',
                      'Participation certificate',
                    ].map((t) => (
                      <li key={t} className="flex gap-3">
                        <FiCheckCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#B07468]" />
                        {t}
                      </li>
                    ))}
                  </ul>
                  <SessionDate />
                  <RegisterButton className="mt-5 w-full" />
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Facts */}
        <section aria-label="Workshop at a glance" className="relative z-10 -mt-14">
          <div className="container-custom">
            <Reveal>
              <dl className="grid grid-cols-2 border border-slate-200 bg-white shadow-soft lg:grid-cols-4">
                {USA_FACTS.map((f) => (
                  <div key={f.label} className="border-b border-r border-slate-200 p-5 sm:p-6 lg:border-b-0 [&:nth-child(2n)]:border-r-0 lg:[&:nth-child(2n)]:border-r lg:last:border-r-0">
                    <dt className="text-xs font-bold uppercase tracking-widest text-slate-500">{f.label}</dt>
                    <dd className="mt-2 font-display text-2xl font-extrabold text-[#263D55]">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </section>

        <InstructorSection />

        {/* Who */}
        <section className="container-custom py-20 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
            <Reveal>
              <SectionHeading eyebrow="Who should join" title="For Students Who Dream of a US Bachelor’s Degree">
                Not a lecture about “studying abroad”. By the end, you will know exactly how to apply to US universities yourself.
              </SectionHeading>
            </Reveal>
            <Reveal delay={100}>
              <ul className="grid gap-3 sm:grid-cols-2">
                {USA_AUDIENCE.map((a, i) => {
                  const Icon = AUDIENCE_ICONS[i % AUDIENCE_ICONS.length];
                  return (
                    <li key={a} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 font-semibold leading-snug text-[#263D55] shadow-soft">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#263D55] text-[#F0C9BE]">
                        <Icon aria-hidden="true" className="h-5 w-5" />
                      </span>
                      {a}
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* Modules */}
        <section id="modules" className="scroll-mt-24 bg-[#F5F8FB] py-20 lg:py-24">
          <div className="container-custom">
            <Reveal>
              <SectionHeading eyebrow="Workshop modules" title="Six stops between HSC and a US campus">
                One live session takes you through all six modules, then stays open for your questions.
              </SectionHeading>
            </Reveal>
            <ModuleRoute modules={USA_MODULES} />
          </div>
        </section>

        {/* Live demos */}
        <section className="container-custom py-20 lg:py-24">
          <Reveal>
            <SectionHeading eyebrow="Hands-on" title="Live demonstrations, not just slides">
              We do it together on screen, so you can repeat it on your own.
            </SectionHeading>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {USA_DEMOS.map((d, i) => {
              const Icon = DEMO_ICONS[i % DEMO_ICONS.length];
              return (
                <Reveal key={d.title} delay={(i % 3) * 80} className="h-full">
                  <div className="group h-full rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-card">
                    <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#263D55] text-white transition-transform group-hover:scale-105">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 font-display text-lg font-bold text-[#263D55]">{d.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-500">{d.text}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* Honest note */}
        <section className="container-custom pb-4">
          <Reveal>
            <div className="flex gap-4 rounded-2xl border border-[#E7D3CD] bg-[#FBF4F1] p-6">
              <FiAlertCircle aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-[#B07468]" />
              <div>
                <p className="font-bold text-[#263D55]">A straight answer about full scholarships</p>
                <p className="mt-1 text-sm leading-7 text-slate-600">
                  Full funding for international undergraduates exists, but it is limited and very competitive. So besides scholarship strategy, we
                  also show how to plan your family’s possible contribution and the other costs of studying in the USA.
                </p>
              </div>
            </div>
          </Reveal>
        </section>

        {/* Takeaways */}
        <section className="container-custom py-20 lg:py-24">
          <Reveal>
            <SectionHeading eyebrow="You will receive" title="Leave with a plan you can follow" />
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {USA_TAKEAWAYS.map((t, i) => {
              const Icon = TAKEAWAY_ICONS[i % TAKEAWAY_ICONS.length];
              return (
                <Reveal key={t.title} delay={i * 80} className="h-full">
                  <div className="h-full rounded-2xl border border-t-2 border-slate-200 border-t-[#C99589] bg-white p-6">
                    <Icon className="h-6 w-6 text-[#3A5A78]" aria-hidden="true" />
                    <h3 className="mt-4 font-bold text-[#263D55]">{t.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-500">{t.text}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-[#F5F8FB] py-20 lg:py-24">
          <div className="container-custom grid gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <SectionHeading eyebrow="Questions" title="Good to know" />
            </Reveal>
            <Reveal delay={100} className="lg:col-span-8">
              <FaqList items={USA_FAQ} />
            </Reveal>
          </div>
        </section>

        {/* Final CTA */}
        <section className="container-custom py-20 lg:py-24">
          <Reveal>
            <div className="flex flex-col items-start gap-8 rounded-3xl bg-[#263D55] p-8 text-white sm:p-12 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
                  <FiBookOpen aria-hidden="true" /> {USA_WORKSHOP.title}
                </p>
                <p className="mt-3 max-w-xl font-display text-2xl font-bold sm:text-3xl">Start your US application journey the right way.</p>
                <div className="mt-5">
                  <Price dark />
                </div>
              </div>
              <div className="flex flex-col items-start gap-2">
                <RegisterButton light className="px-8!" />
                <RegistrationNote className="text-sm text-slate-300" />
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <Footer />
    </WorkshopSettings>
  );
}
