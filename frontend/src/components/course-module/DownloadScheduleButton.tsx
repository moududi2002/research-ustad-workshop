// frontend/src/components/course-module/DownloadScheduleButton.tsx

'use client';

import { useState } from 'react';
import { FiDownload, FiLoader } from 'react-icons/fi';
import type { CourseSession } from '@/data/researchFoundationCourse';
import {
  buildSchedulePdf,
  schedulePdfFileName,
  type SchedulePdfInput,
} from '@/lib/courseSchedulePdf';

interface DownloadScheduleButtonProps {
  course: SchedulePdfInput['course'];
  facts: SchedulePdfInput['facts'];
  sessions: ReadonlyArray<CourseSession>;
  basePath: string;
}

async function loadLogo(src: string): Promise<SchedulePdfInput['logo']> {
  try {
    const blob = await (await fetch(src)).blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    const size = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = reject;
      img.src = dataUrl;
    });
    return { dataUrl, ...size };
  } catch {
    return undefined; // the PDF is still generated, just without the logo
  }
}

export default function DownloadScheduleButton({
  course,
  facts,
  sessions,
  basePath,
}: DownloadScheduleButtonProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');

  const handleDownload = async () => {
    setStatus('loading');
    try {
      const { jsPDF } = await import('jspdf');
      const logo = await loadLogo('/images/RU_logo.png');
      const origin = window.location.origin;

      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
      buildSchedulePdf(doc, {
        course,
        facts,
        sessions,
        siteUrl: origin,
        registerUrl: `${origin}${basePath}/register`,
        logo,
      });
      doc.save(schedulePdfFileName(course));
      setStatus('idle');
    } catch (error) {
      console.error('Schedule PDF failed', error);
      setStatus('error');
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={handleDownload}
        disabled={status === 'loading'}
        className="group inline-flex items-center gap-2.5 rounded-xl bg-[#3A5A78] px-7 py-3.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#2d465e] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#3A5A78] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
      >
        {status === 'loading' ? (
          <FiLoader aria-hidden="true" className="h-4 w-4 animate-spin" />
        ) : (
          <FiDownload aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
        )}
        {status === 'loading' ? 'Preparing PDF…' : 'Download Course Schedule (PDF)'}
      </button>

      {status === 'error' && (
        <p role="alert" className="text-sm text-red-600">
          Could not create the PDF. Please try again.
        </p>
      )}
    </div>
  );
}