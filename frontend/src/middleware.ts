// path: frontend/src/middleware.ts

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Edge middleware that protects all /admin/* routes.
 * If the HttpOnly `access_token` cookie is missing,
 * the user is redirected to /admin/login.
 *
 * Note: the cookie is HttpOnly, so we can only check for its
 * presence here (not its validity). Full validation happens
 * server-side on the API.
 */
// Login page that brings the person back to this page afterwards.
function toLogin(request: NextRequest) {
  const url = new URL('/login', request.url);
  url.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(url);
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow the login page itself
  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  // Protect all other /admin routes
  if (pathname.startsWith('/admin')) {
    const token = request.cookies.get('access_token')?.value;

    if (!token) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('from', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Classroom of later batches (/classroom/<course>/<batch>/…): same rules as
  // /fc-batch01 below. Checked first, since '/classroom' also starts with '/class'.
  if (pathname === '/classroom' || pathname.startsWith('/classroom/')) {
    const isPublic =
      /^\/classroom\/[a-z0-9-]+\/[a-z0-9-]+\/class-[a-z0-9-]+\/(join|activity-\d+)(\/|$)/.test(pathname) ||
      /\.[a-z0-9]+$/i.test(pathname);
    if (!isPublic && !request.cookies.get('class_token')?.value) return toLogin(request);

    const headers = new Headers(request.headers);
    headers.set('x-ru-path', `${pathname}${request.nextUrl.search}`);
    return NextResponse.next({ request: { headers } });
  }

  // Class (LMS) area: needs the class_token cookie, otherwise go to /login.
  if (pathname.startsWith('/class')) {
    const classToken = request.cookies.get('class_token')?.value;
    if (!classToken) return toLogin(request);
  }

  // Classroom slides (Research Foundation Course): LMS login needed, except
  // the pages students open from the QR codes (join / activity-N) and the
  // downloadable files. What each user may open is checked on the server.
  if (pathname === '/fc-batch01' || pathname.startsWith('/fc-batch01/')) {
    const isPublic =
      /^\/fc-batch01\/class-\d{2}\/(join|activity-\d+)(\/|$)/.test(pathname) ||
      /\.[a-z0-9]+$/i.test(pathname);
    if (!isPublic && !request.cookies.get('class_token')?.value) return toLogin(request);

    // The server page needs the address too (expired login -> back here after login).
    const headers = new Headers(request.headers);
    headers.set('x-ru-path', `${pathname}${request.nextUrl.search}`);
    return NextResponse.next({ request: { headers } });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/class/:path*',
    '/fc-batch01',
    '/fc-batch01/:path*',
    '/classroom',
    '/classroom/:path*',
  ],
};