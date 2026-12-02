import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import './globals.css';
import { Providers } from '@/components/app/Providers';
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '@/lib/brand';

export const metadata: Metadata = {
  title: { default: PRODUCT_NAME, template: `%s · ${PRODUCT_NAME}` },
  description: PRODUCT_TAGLINE,
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f7f3' },
    { media: '(prefers-color-scheme: dark)', color: '#1c1c1e' },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Theme from cookie (System / Light / Dark) — avoids a flash of the wrong theme.
  const theme = (await cookies()).get('nudge_theme')?.value;
  const dataTheme = theme === 'light' || theme === 'dark' ? theme : undefined;
  return (
    <html lang="en" data-theme={dataTheme} suppressHydrationWarning>
      <body className="canvas-field antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-action focus:px-4 focus:py-2 focus:text-on-action"
        >
          Skip to main content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
