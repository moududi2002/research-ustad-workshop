// frontend/src/app/class/admin/outreach/page.tsx
//
// Mail & SMS opens on Compose.

import { redirect } from 'next/navigation';

export default function OutreachPage() {
  redirect('/class/admin/outreach/compose');
}
