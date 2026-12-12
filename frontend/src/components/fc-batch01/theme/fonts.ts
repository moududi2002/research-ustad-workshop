// src/components/fc-batch01/theme/fonts.ts
//
// The same two faces the class site used (Inter + Lora), loaded only for
// the classroom pages.

import { Inter, Lora } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const lora = Lora({
  subsets: ['latin'],
  variable: '--font-lora',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

export const classroomFontClass = `${inter.variable} ${lora.variable}`;
