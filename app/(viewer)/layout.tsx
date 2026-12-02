import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import { PRODUCT_NAME } from '@/lib/brand';

/** Recipient viewer chrome (APP07-F035, C-03 read-only web viewer). Never indexed. */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: 'no-referrer',
};

export default function ViewerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-divider bg-canvas/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/shared" className="inline-flex min-h-11 items-center gap-2 text-[13.5px] font-medium text-fg-2 hover:text-fg">
            <ArrowLeft className="size-4" aria-hidden /> Shared with me
          </Link>
          <span className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-full bg-action text-on-action" aria-hidden>
              <span className="block size-2.5 rounded-full bg-recording" />
            </span>
            <span className="font-serif text-[17px] font-semibold tracking-tight">{PRODUCT_NAME}</span>
          </span>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
