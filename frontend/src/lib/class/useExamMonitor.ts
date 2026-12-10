// frontend/src/lib/class/useExamMonitor.ts
//
// Tells the server when the student leaves the exam page (tab, window,
// full screen) or copies / pastes. This only records: a browser cannot stop
// cheating, it can only make it visible to the teacher. Events are sent in
// small groups, one request at a time.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { sendExamEvents, type ExamEvent } from './classAssessApi';

export function useExamMonitor({
  examId,
  enabled,
  startViolations,
  onFinalized,
}: {
  examId: string;
  enabled: boolean;
  startViolations: number;
  // The server closed the exam (too many times away).
  onFinalized: () => void;
}) {
  const [violations, setViolations] = useState(startViolations);
  const [fullscreen, setFullscreen] = useState(false);

  const queue = useRef<ExamEvent[]>([]);
  const sending = useRef(false);
  const timer = useRef<number | null>(null);
  const leftAt = useRef<number | null>(null);
  const wasFullscreen = useRef(false);
  const done = useRef(false);

  const flush = useCallback(async () => {
    if (sending.current || done.current || queue.current.length === 0) return;

    sending.current = true;

    const batch = queue.current.splice(0, 20);

    try {
      const r = await sendExamEvents(examId, batch);

      if (typeof r.violations === 'number') setViolations(r.violations);

      if (r.finalized && !done.current) {
        done.current = true;
        onFinalized();
      }
    } catch {
      // A failed report is not worth interrupting the exam. It is tried again with the next one.
      queue.current.unshift(...batch);
    } finally {
      sending.current = false;
    }
  }, [examId, onFinalized]);

  const push = useCallback(
    (event: ExamEvent) => {
      if (!enabled || done.current) return;

      queue.current.push(event);

      if (timer.current === null) {
        // A short wait lets two events that happen together go in one request.
        timer.current = window.setTimeout(() => {
          timer.current = null;
          void flush();
        }, 400);
      }
    },
    [enabled, flush],
  );

  useEffect(() => {
    if (!enabled) return undefined;

    let blurTimer: number | null = null;
    // The file chooser of an upload question takes the focus: not a violation.
    let chooser = false;

    const left = (type: 'tab_hidden' | 'window_blur') => {
      if (leftAt.current !== null) return;

      leftAt.current = Date.now();
      push({ type });
    };

    const back = () => {
      if (leftAt.current === null) return;

      const seconds = Math.round((Date.now() - leftAt.current) / 1000);

      leftAt.current = null;
      push({ type: 'back', seconds: Math.min(3600, seconds) });
    };

    // Switching tabs fires "blur" and then "hidden": it is reported once, as a tab switch.
    const onBlur = () => {
      if (chooser) return;

      blurTimer = window.setTimeout(() => {
        left(document.hidden ? 'tab_hidden' : 'window_blur');
      }, 300);
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;

      if (target?.closest?.('input[type="file"], label')?.querySelector?.('input[type="file"]') || target?.matches?.('input[type="file"]')) {
        chooser = true;
      }
    };

    const onFocus = () => {
      chooser = false;

      if (blurTimer !== null) window.clearTimeout(blurTimer);

      if (!document.hidden) back();
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (blurTimer !== null) window.clearTimeout(blurTimer);

        left('tab_hidden');
      } else {
        back();
      }
    };

    const onFullscreen = () => {
      const now = Boolean(document.fullscreenElement);

      setFullscreen(now);

      if (wasFullscreen.current && !now) push({ type: 'fullscreen_exit' });

      wasFullscreen.current = now;
    };

    const on = (type: 'copy' | 'paste' | 'cut' | 'context_menu') => () => push({ type });
    const onCopy = on('copy');
    const onPaste = on('paste');
    const onCut = on('cut');
    const onMenu = on('context_menu');

    document.addEventListener('click', onClick, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('fullscreenchange', onFullscreen);
    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);
    document.addEventListener('cut', onCut);
    document.addEventListener('contextmenu', onMenu);

    return () => {
      if (blurTimer !== null) window.clearTimeout(blurTimer);

      document.removeEventListener('click', onClick, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('fullscreenchange', onFullscreen);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('cut', onCut);
      document.removeEventListener('contextmenu', onMenu);
    };
  }, [enabled, push]);

  // The pending events are not lost when the page is closed.
  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);

      void flush();
    };
  }, [flush]);

  const enterFullscreen = useCallback(async () => {
    try {
      await document.documentElement.requestFullscreen();
      wasFullscreen.current = true;
      setFullscreen(true);
    } catch {
      // Not allowed by the browser: nothing to do.
    }
  }, []);

  return { violations, fullscreen, enterFullscreen, supportsFullscreen: typeof document !== 'undefined' && Boolean(document.documentElement?.requestFullscreen) };
}