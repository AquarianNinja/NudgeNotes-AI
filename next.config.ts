import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    // Policy for `next upgrade --agent` and upgrade reminders in `next dev` / `next build` (set by the 16.4.2 → 16.4.6 security upgrade).
    agentUpgrade: 'security',
  },
  // Native/binary or heavy server deps stay external to the server bundle.
  serverExternalPackages: [
    'ffmpeg-static',
    'pdfkit',
    'exceljs',
    'archiver',
    'yauzl',
    'nodemailer',
    'web-push',
    'google-auth-library',
    'sanitize-html',
  ],
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    return [
      {
        // Cross-origin isolation only where the in-browser Whisper worker runs (SharedArrayBuffer for WASM threads).
        source: '/:path(record|join)/:rest*',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
        ],
      },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // No page may be framed by another origin (clickjacking defence; required for /oauth/consent, APP01-F077).
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'microphone=(self), camera=(self), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
