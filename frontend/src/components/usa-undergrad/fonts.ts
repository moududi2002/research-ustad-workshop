// src/components/usa-undergrad/fonts.ts

import { Bricolage_Grotesque, Figtree } from 'next/font/google';

const display = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-usa-display',
  display: 'swap',
  weight: ['600', '700', '800'],
});

const body = Figtree({
  subsets: ['latin'],
  variable: '--font-usa-body',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

export const usaFontClass = `${display.variable} ${body.variable}`;
