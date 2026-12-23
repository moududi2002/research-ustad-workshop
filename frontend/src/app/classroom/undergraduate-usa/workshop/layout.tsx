// src/app/classroom/undergraduate-usa/workshop/layout.tsx
//
// Classroom of the workshop "Undergraduate Study in the USA": the shared
// classroom (deck, live activities) in the workshop's own colours and type.

import '@/app/fc-batch01/fc-batch01.css';
import './usa-classroom.css';
import ClassroomScope from '@/components/fc-batch01/theme/ClassroomTheme';
import { usaFontClass } from '@/components/usa-undergrad/fonts';

export default function UsaWorkshopLayout({ children }: { children: React.ReactNode }) {
  return <ClassroomScope fontClass={usaFontClass} className="ru-usa min-h-screen">{children}</ClassroomScope>;
}
