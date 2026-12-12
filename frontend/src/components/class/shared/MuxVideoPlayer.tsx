// frontend/src/components/class/shared/MuxVideoPlayer.tsx
//
// Private Mux video (signed playback). The viewer's name + ID moves over the
// picture and the Research Ustad logo stays in one corner. Our own fullscreen
// button puts the whole box in fullscreen, so both stay visible. Picture in
// picture, AirPlay and casting are switched off because they would drop them.

'use client';

import dynamic from 'next/dynamic';
import { useRef } from 'react';
import { FiMaximize } from 'react-icons/fi';

const MuxPlayer = dynamic(() => import('@mux/mux-player-react'), {
  ssr: false,
  loading: () => <div className="absolute inset-0 flex items-center justify-center text-sm text-white/60">Loading video...</div>,
});

export default function MuxVideoPlayer({
  playbackId,
  token,
  title,
  watermark,
}: {
  playbackId: string;
  token: string;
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
        @keyframes ru-mux-watermark {
          0%   { top: 10%; left: 6%;  }
          25%  { top: 14%; left: 55%; }
          50%  { top: 72%; left: 48%; }
          75%  { top: 66%; left: 8%;  }
          100% { top: 10%; left: 6%;  }
        }
        .ru-mux-box mux-player {
          --fullscreen-button: none;
          --pip-button: none;
          --airplay-button: none;
          --cast-button: none;
          --live-button: none;
          width: 100%;
          height: 100%;
          --media-object-fit: contain;
        }
      `}</style>

      <div
        ref={box}
        data-testid="mux-box"
        onContextMenu={(event) => event.preventDefault()}
        className="ru-mux-box relative aspect-video w-full overflow-hidden rounded-2xl bg-black"
      >
        <MuxPlayer
          playbackId={playbackId}
          tokens={{ playback: token }}
          streamType="on-demand"
          title={title}
          preload="metadata"
          disableCookies
          disablePictureInPicture
          accentColor="#D79A89"
          style={{ position: 'absolute', inset: 0 }}
        />

        {/* Moving name + ID of the viewer. */}
        <span
          aria-hidden="true"
          data-testid="mux-watermark"
          className="pointer-events-none absolute z-10 select-none whitespace-nowrap rounded-sm bg-black/20 px-2 py-1 text-[11px] font-semibold text-white/55 sm:text-xs"
          style={{ animation: 'ru-mux-watermark 40s linear infinite' }}
        >
          {watermark}
        </span>

        {/* Logo: fixed in the top right corner. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/RU_logo.png"
          alt=""
          aria-hidden="true"
          data-testid="mux-logo"
          draggable={false}
          className="pointer-events-none absolute right-3 top-3 z-10 h-9 w-auto select-none rounded-md bg-white/80 p-1 opacity-80 sm:h-11"
        />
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