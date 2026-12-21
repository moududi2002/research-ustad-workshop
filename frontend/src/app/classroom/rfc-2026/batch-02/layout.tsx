// src/app/classroom/rfc-2026/batch-02/layout.tsx
//
// Research Foundation Course-2026 · Batch-02 classroom: same look as /fc-batch01.

import '@/app/fc-batch01/fc-batch01.css';
import ClassroomScope from '@/components/fc-batch01/theme/ClassroomTheme';
import { classroomFontClass } from '@/components/fc-batch01/theme/fonts';

export default function RfcBatch02Layout({ children }: { children: React.ReactNode }) {
  return <ClassroomScope fontClass={classroomFontClass}>{children}</ClassroomScope>;
}
