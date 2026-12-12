// path: frontend/next.config.js

/** @type {import('next').NextConfig} */

// Safe browser security headers for every page.
// - frame-ancestors 'self' (+ X-Frame-Options): another website cannot show
//   our pages inside its own frame (clickjacking).
// - nosniff, Referrer-Policy: a browser does not guess file types, and other
//   sites only get our address (not the full link) when a visitor follows a link.
// - Permissions-Policy: the site never needs camera, microphone or location.
// A full Content-Security-Policy is not added on purpose: Next.js, the Mux
// player, YouTube and the fonts would need a careful, tested list first.
const securityHeaders = [
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=15552000' },
];

const nextConfig = {
  // Do not tell the world which framework runs the site.
  poweredByHeader: false,

  // Classroom slides use these outside images (same as the old class site).
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'cdn.pixabay.com' },
    ],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 days
  },

  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

module.exports = nextConfig;