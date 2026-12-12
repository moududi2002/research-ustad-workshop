// src/components/fc-batch01/slides/primitives/Sources.tsx

import { FiBookmark } from 'react-icons/fi';
import type { FcSource } from '@/data/fc-batch01/types';
import { cn } from '@/lib/utils';

/** Small "Source:" line placed at the bottom of data slides. */
export default function Sources({
  sources,
  className,
}: {
  sources: FcSource[];
  className?: string;
}) {
  return (
    <p
      className={cn(
        'flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11.5px] leading-snug text-foreground-subtle',
        className,
      )}
    >
      <FiBookmark className="h-3 w-3 shrink-0" aria-hidden />
      <span className="font-semibold uppercase tracking-wider">
        {sources.length > 1 ? 'Sources' : 'Source'}:
      </span>
      {sources.map((s, i) => (
        <span key={s.label}>
          {s.url ? (
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-border underline-offset-2 hover:text-accent"
            >
              {s.label}
            </a>
          ) : (
            s.label
          )}
          {i < sources.length - 1 && <span className="ml-1.5">·</span>}
        </span>
      ))}
    </p>
  );
}
