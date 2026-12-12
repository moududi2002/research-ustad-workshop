// src/components/fc-batch01/deck/FcPrintDeck.tsx
'use client';

import { FiPrinter } from 'react-icons/fi';
import type { FcDeckMeta, FcSlide } from '@/data/fc-batch01/types';
import FcSlideRenderer from '../slides/FcSlideRenderer';
import { DeckModeProvider } from '../slides/primitives/DeckMode';

/**
 * Print / PDF view: every slide at 1280×720 (13.333in × 7.5in),
 * fully revealed, one slide per page. Use the browser's
 * "Save as PDF" with margins set to None.
 */
export default function FcPrintDeck({ meta, slides }: { meta: FcDeckMeta; slides: FcSlide[] }) {
  return (
    <>
      <div className="fc-print-toolbar fixed right-4 top-4 z-50 flex items-center gap-3 rounded-full border border-border bg-surface px-4 py-2 text-sm shadow-lg">
        <span className="text-foreground-muted">
          {slides.length} slides · set margins to <strong>None</strong> and enable background graphics
        </span>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 font-semibold text-white hover:bg-accent-hover"
        >
          <FiPrinter className="h-4 w-4" /> Save as PDF
        </button>
      </div>

      <main className="fc-pdf-document">
        {slides.map((s, i) => (
          <section key={s.id} className="fc-pdf-slide">
            <DeckModeProvider value={{ mode: 'print', meta, index: i, total: slides.length }}>
              <FcSlideRenderer slide={s} />
            </DeckModeProvider>
          </section>
        ))}
      </main>
    </>
  );
}
