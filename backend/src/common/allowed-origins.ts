// backend/src/common/allowed-origins.ts
//
// The browser addresses that may talk to this backend with cookies.
// The local development addresses are allowed only outside production, so a
// page running on someone's own computer (localhost) cannot use a visitor's
// login on the live site.

export const WORKSHOP_ORIGIN = 'https://workshop.researchustad.org';

const DEV_ORIGINS = ['http://localhost:3000', 'http://localhost:3003'];

export function allowedOrigins(): string[] {
  return process.env.NODE_ENV === 'production'
    ? [WORKSHOP_ORIGIN]
    : [WORKSHOP_ORIGIN, ...DEV_ORIGINS];
}