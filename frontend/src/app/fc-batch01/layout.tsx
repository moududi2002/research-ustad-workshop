// src/app/fc-batch01/layout.tsx
//
// Route segment for Research Foundation Course — Batch 01 (Classroom).
// Wraps every page in the classroom look of the old class site: its fonts,
// colours and light/dark theme, limited to this wrapper.

import './fc-batch01.css';
import ClassroomScope from '@/components/fc-batch01/theme/ClassroomTheme';
import { classroomFontClass } from '@/components/fc-batch01/theme/fonts';

export default function FcBatch01Layout({ children }: { children: React.ReactNode }) {
  return <ClassroomScope fontClass={classroomFontClass}>{children}</ClassroomScope>;
}
