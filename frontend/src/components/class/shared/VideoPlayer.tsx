// frontend/src/components/class/shared/VideoPlayer.tsx
//
// YouTube (unlisted) player with a moving watermark of the viewer.
// Our own fullscreen button is used so the watermark stays visible.

'use client';

import { useRef } from 'react';
import { FiMaximize } from 'react-icons/fi';

export default function VideoPlayer({
  videoId,
  title,
  watermark,
}: {
  videoId: string;
  title: string;
  // Shown on top of the video, for example "Name · RU-RFC01-0001".
  watermark: string;
}) {
  const box = useRef<HTMLDivElement>(null);

  function fullscreen() {
    void box.current?.requestFullscreen?.().catch(() => undefined);
  }

  return (
    <div>
      <style>{`
        @keyframes ru-watermark {
          0%   { top: 8%;  left: 6%;  }
          25%  { top: 12%; left: 58%; }
          50%  { top: 78%; left: 52%; }
          75%  { top: 70%; left: 8%;  }
          100% { top: 8%;  left: 6%;  }
        }
      `}</style>

      <div ref={box} className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1&playsinline=1`}
          title={title}
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full border-0"
        />

        <span
          aria-hidden="true"
          className="pointer-events-none absolute select-none whitespace-nowrap rounded-sm bg-black/20 px-2 py-1 text-[11px] font-semibold text-white/55 sm:text-xs"
          style={{ animation: 'ru-watermark 40s linear infinite' }}
        >
          {watermark}
        </span>
      </div>

      <button
        type="button"
        onClick={fullscreen}
        className="mt-3 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
      >
        <FiMaximize aria-hidden="true" /> Fullscreen
      </button>
    </div>
  );
}