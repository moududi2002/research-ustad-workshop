// src/components/fc-batch01/slides/layouts/class-02/SearchC2.tsx
'use client';

// Session 02 · databases, Boolean search (animated Venn diagram) and the
// instructor's live search demo (build a string, open it in real databases).

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { FiCopy, FiExternalLink, FiInfo, FiPause, FiPlay, FiSearch, FiZap } from 'react-icons/fi';
import type { C2BooleanSlide, C2DatabasesSlide, C2SearchDemoSlide } from '@/data/fc-batch01/class-02/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Sources from '../../primitives/Sources';
import { useIsPrint } from '../../primitives/DeckMode';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Databases                                                           */
/* ------------------------------------------------------------------ */

export function C2Databases({ slide }: { slide: C2DatabasesSlide }) {
  return (
    <SlideFrame
      eyebrow={slide.eyebrow}
      title={slide.title}
      aside={
        <Reveal delay={0.1} from="right">
          <p className="max-w-[300px] pb-1 text-right text-[14px] leading-relaxed text-foreground-subtle">{slide.intro}</p>
        </Reveal>
      }
    >
      <div className="grid grid-cols-5 gap-3">
        {slide.platforms.map((p, i) => (
          <Reveal key={p.name} delay={0.1 + i * 0.08} from="scale">
            <a
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex h-[318px] flex-col rounded-2xl border border-border bg-surface p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-accent/60! hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-sans text-[18px] font-bold leading-tight">{p.name}</h3>
                <FiExternalLink className="mt-1 h-4 w-4 shrink-0 text-foreground-subtle group-hover:text-accent" />
              </div>
              {p.fact ? (
                <span className="mt-2 self-start rounded-full bg-highlight/10 px-2.5 py-0.5 text-[12px] font-bold text-highlight">{p.fact}</span>
              ) : (
                <span className="mt-2 h-[22px]" />
              )}
              <p className="mt-2.5 text-[13.5px] leading-snug text-foreground-muted">{p.what}</p>
              <div className="mt-auto space-y-2">
                <div className="rounded-xl bg-accent-soft/70 px-3 py-2">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-accent">Best for</p>
                  <p className="text-[13px] font-semibold leading-snug">{p.bestFor}</p>
                </div>
                <div className="rounded-xl bg-surface-muted px-3 py-2">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">Access</p>
                  <p className="text-[13px] font-semibold leading-snug">{p.access}</p>
                </div>
              </div>
            </a>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.6}>
        <div className="mt-3.5 grid grid-cols-3 gap-3">
          {slide.extras.map((e) => (
            <p key={e.name} className="flex items-start gap-2 rounded-xl border border-dashed border-border px-3.5 py-2.5 text-[13px] leading-snug text-foreground-muted">
              <FiInfo className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span>
                <strong className="text-foreground">{e.name}</strong> — {e.note}
              </span>
            </p>
          ))}
        </div>
      </Reveal>
      <Reveal delay={0.7}>
        <Sources sources={slide.sources} className="mt-3" />
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Boolean operators — animated Venn                                   */
/* ------------------------------------------------------------------ */

type Op = 'AND' | 'OR' | 'NOT';
const OPS: Op[] = ['AND', 'OR', 'NOT'];

export function C2Boolean({ slide }: { slide: C2BooleanSlide }) {
  const isPrint = useIsPrint();
  const [op, setOp] = useState<Op>('AND');
  const [auto, setAuto] = useState(!isPrint);

  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => setOp((o) => OPS[(OPS.indexOf(o) + 1) % OPS.length]), 2600);
    return () => clearInterval(t);
  }, [auto]);

  const current = slide.operators.find((o) => o.op === op)!;

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[300px_1fr_300px] gap-4">
        {/* steps */}
        <Reveal from="left">
          <div className="h-[330px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <h3 className="font-sans text-[15px] font-bold">How to search effectively</h3>
            <ol className="mt-3 space-y-2.5">
              {slide.steps.map((s, i) => (
                <li key={s} className="flex items-start gap-2.5 text-[13.5px] leading-snug text-foreground-muted">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        </Reveal>

        {/* Venn */}
        <Reveal delay={0.15} from="scale">
          <div className="relative h-[330px] rounded-2xl border border-border bg-surface shadow-sm">
            <div className="absolute left-4 right-4 top-3 flex items-center justify-between">
              <p className="font-mono text-[15px] font-bold">
                <span className="text-accent">“brain tumor”</span>{' '}
                <motion.span key={op} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="text-highlight">
                  {op}
                </motion.span>{' '}
                <span className="text-[rgb(79_70_229)]">MRI</span>
              </p>
              {!isPrint && (
                <button
                  type="button"
                  onClick={() => setAuto((a) => !a)}
                  className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11.5px] font-semibold text-foreground-muted hover:border-accent!"
                >
                  {auto ? <FiPause className="h-3 w-3" /> : <FiPlay className="h-3 w-3" />} {auto ? 'Auto' : 'Paused'}
                </button>
              )}
            </div>
            <Venn op={op} />
            <motion.p
              key={`e-${op}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute left-4 right-4 top-[40px] text-[12.5px] font-semibold text-foreground-muted"
            >
              Shaded = results returned · {current.effect}
            </motion.p>
          </div>
        </Reveal>

        {/* operators */}
        <div className="flex h-[330px] flex-col gap-2.5">
          {slide.operators.map((o, i) => (
            <Reveal key={o.op} delay={0.25 + i * 0.08} from="right" className="flex-1">
              <button
                type="button"
                disabled={isPrint}
                onClick={() => {
                  setAuto(false);
                  setOp(o.op);
                }}
                className={cn(
                  'flex h-full w-full flex-col justify-center rounded-2xl border px-4 text-left transition-all',
                  op === o.op && !isPrint ? 'border-highlight! bg-highlight/[0.08] shadow-sm' : 'border-border bg-surface hover:border-highlight/50!',
                )}
              >
                <span className="font-mono text-[20px] font-bold text-highlight">{o.op}</span>
                <span className="text-[13px] font-semibold">{o.effect}</span>
                <span className="mt-0.5 font-mono text-[11.5px] text-foreground-subtle">{o.example}</span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>

      <Reveal delay={0.55}>
        <div className="mt-4 rounded-2xl border border-accent/30! bg-accent-soft/40 px-5 py-3">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-accent">Example search string</p>
          <p className="mt-1 font-mono text-[15.5px] leading-relaxed">
            <Highlighted text={slide.searchString} />
          </p>
        </div>
      </Reveal>
      <Reveal delay={0.65}>
        <p className="mt-2.5 flex items-center gap-2 text-[13.5px] text-foreground-muted">
          <FiZap className="h-4 w-4 text-highlight" /> <strong className="text-foreground">Tip:</strong> {slide.tip}
        </p>
      </Reveal>
    </SlideFrame>
  );
}

function Venn({ op }: { op: Op }) {
  const a = { cx: 165, cy: 150, r: 92 };
  const b = { cx: 275, cy: 150, r: 92 };
  const fillA = 'rgb(var(--accent) / 0.55)';
  const fillB = 'rgb(79 70 229 / 0.5)';
  return (
    <svg viewBox="0 40 440 220" className="absolute inset-x-0 top-[62px] mx-auto h-[250px] w-full" aria-hidden>
      <defs>
        <clipPath id="c2-clip-b">
          <circle {...b} />
        </clipPath>
        <mask id="c2-mask-not-b">
          <rect width="440" height="300" fill="white" />
          <circle {...b} fill="black" />
        </mask>
      </defs>
      {/* OR */}
      <motion.g initial={false} animate={{ opacity: op === 'OR' ? 1 : 0 }} transition={{ duration: 0.5 }}>
        <circle {...a} fill={fillA} />
        <circle {...b} fill={fillB} />
      </motion.g>
      {/* AND */}
      <motion.g initial={false} animate={{ opacity: op === 'AND' ? 1 : 0 }} transition={{ duration: 0.5 }}>
        <circle {...a} fill="rgb(var(--highlight) / 0.75)" clipPath="url(#c2-clip-b)" />
      </motion.g>
      {/* NOT */}
      <motion.g initial={false} animate={{ opacity: op === 'NOT' ? 1 : 0 }} transition={{ duration: 0.5 }}>
        <circle {...a} fill={fillA} mask="url(#c2-mask-not-b)" />
      </motion.g>
      <circle {...a} fill="none" stroke="rgb(var(--accent))" strokeWidth="3" />
      <circle {...b} fill="none" stroke="rgb(79 70 229)" strokeWidth="3" />
      <text x={a.cx - 40} y={a.cy + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="rgb(var(--foreground))">
        brain tumor
      </text>
      <text x={b.cx + 40} y={b.cy + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="rgb(var(--foreground))">
        MRI
      </text>
    </svg>
  );
}

function Highlighted({ text }: { text: string }) {
  const parts = text.split(/(\bAND\b|\bOR\b|\bNOT\b|[()])/g);
  return (
    <>
      {parts.map((p, i) =>
        p === 'AND' || p === 'OR' || p === 'NOT' ? (
          <span key={i} className="font-bold text-highlight">
            {p}
          </span>
        ) : p === '(' || p === ')' ? (
          <span key={i} className="font-bold text-accent">
            {p}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Live search demo                                                    */
/* ------------------------------------------------------------------ */

const TARGETS: { name: string; href: (q: string) => string; note: string }[] = [
  { name: 'Google Scholar', href: (q) => `https://scholar.google.com/scholar?q=${q}`, note: 'Broadest · free' },
  { name: 'PubMed', href: (q) => `https://pubmed.ncbi.nlm.nih.gov/?term=${q}`, note: 'Biomedical · free' },
  { name: 'IEEE Xplore', href: (q) => `https://ieeexplore.ieee.org/search/searchresult.jsp?queryText=${q}`, note: 'Engineering & CS' },
  { name: 'Semantic Scholar', href: (q) => `https://www.semanticscholar.org/search?q=${q}`, note: 'AI-assisted · free' },
  { name: 'ResearchGate', href: (q) => `https://www.researchgate.net/search/publication?q=${q}`, note: 'Author-shared PDFs' },
];

export function C2SearchDemo({ slide }: { slide: C2SearchDemoSlide }) {
  const isPrint = useIsPrint();
  const [on, setOn] = useState<boolean[][]>(() => slide.concepts.map((c) => c.terms.map((_, i) => i < 2)));
  const [copied, setCopied] = useState(false);

  const query = useMemo(() => {
    const groups = slide.concepts
      .map((c, ci) => c.terms.filter((_, ti) => on[ci][ti]).map((t) => `"${t}"`))
      .filter((g) => g.length);
    return groups.map((g) => (g.length > 1 ? `(${g.join(' OR ')})` : g[0])).join(' AND ');
  }, [on, slide.concepts]);
  const enc = encodeURIComponent(query);

  const toggle = (ci: number, ti: number) =>
    setOn((o) => o.map((row, r) => (r === ci ? row.map((v, t) => (t === ti ? !v : v)) : row)));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(query);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard may be blocked — ignore */
    }
  };

  return (
    <SlideFrame
      eyebrow={slide.eyebrow}
      title={slide.title}
      aside={
        <Reveal delay={0.1} from="right">
          <span className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-highlight/10 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.14em] text-highlight">
            <FiSearch className="h-3.5 w-3.5" /> Teacher demo
          </span>
        </Reveal>
      }
    >
      <div className="grid grid-cols-[1fr_380px] gap-4">
        <div>
          {/* builder */}
          <Reveal>
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">1 · Build the search string {!isPrint && <span className="font-medium normal-case tracking-normal text-foreground-subtle">— click terms to add or remove synonyms</span>}</p>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {slide.concepts.map((c, ci) => (
                  <div key={c.name} className="rounded-xl bg-surface-muted/70 p-3">
                    <p className="text-[12px] font-bold text-foreground-subtle">
                      Concept {ci + 1} · <span className="text-foreground">{c.name}</span>
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {c.terms.map((t, ti) => (
                        <button
                          key={t}
                          type="button"
                          disabled={isPrint}
                          onClick={() => toggle(ci, ti)}
                          className={cn(
                            'rounded-full border px-2.5 py-1 text-[12.5px] font-semibold transition-colors',
                            on[ci][ti] ? 'border-accent! bg-accent text-white' : 'border-border bg-surface text-foreground-subtle line-through decoration-1',
                          )}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] text-foreground-subtle">synonyms joined with <b className="text-highlight">OR</b></p>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-start gap-3 rounded-xl bg-background px-3.5 py-2.5 ring-1 ring-border">
                <p className="min-h-[44px] flex-1 font-mono text-[14px] leading-relaxed">
                  {query ? <Highlighted text={query} /> : <span className="text-foreground-subtle">Select at least one term</span>}
                </p>
                {!isPrint && (
                  <button type="button" onClick={copy} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11.5px] font-semibold text-foreground-muted hover:border-accent!">
                    <FiCopy className="h-3 w-3" /> {copied ? 'Copied' : 'Copy'}
                  </button>
                )}
              </div>
            </div>
          </Reveal>

          {/* open in */}
          <Reveal delay={0.15}>
            <div className="mt-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">2 · Run it live — opens in a new tab</p>
              <div className="mt-2.5 grid grid-cols-5 gap-2">
                {TARGETS.map((t) => (
                  <a
                    key={t.name}
                    href={query ? t.href(enc) : undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      'flex flex-col rounded-xl border px-3 py-2 transition-colors',
                      query ? 'border-border hover:border-accent! hover:bg-accent-soft' : 'pointer-events-none opacity-50',
                    )}
                  >
                    <span className="flex items-center gap-1 text-[13px] font-bold">
                      {t.name} <FiExternalLink className="h-3 w-3 text-foreground-subtle" />
                    </span>
                    <span className="text-[11px] text-foreground-subtle">{t.note}</span>
                  </a>
                ))}
              </div>
              <p className="mt-2 text-[11.5px] text-foreground-subtle">
                Scopus needs an institutional login — paste the copied string into its Advanced search.
              </p>
            </div>
          </Reveal>
        </div>

        {/* Scholar features */}
        <Reveal delay={0.2} from="right">
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">3 · Show these Google Scholar tools</p>
            <ul className="mt-2 space-y-1">
              {slide.features.map((f) => (
                <li key={f.name} className="rounded-lg bg-surface-muted/70 px-3 py-1">
                  <p className="text-[13px] font-bold leading-tight">{f.name}</p>
                  <p className="text-[11.5px] leading-snug text-foreground-muted">{f.what}</p>
                </li>
              ))}
            </ul>
            <p className="mt-2 rounded-xl border border-highlight/40! bg-highlight/[0.07] px-3 py-1.5 text-[11.5px] leading-snug text-foreground-muted">
              <strong className="text-highlight">Paywall hint · </strong>
              {slide.researchGate}
            </p>
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.4}>
        <Sources sources={slide.sources} className="mt-2.5" />
      </Reveal>
    </SlideFrame>
  );
}
