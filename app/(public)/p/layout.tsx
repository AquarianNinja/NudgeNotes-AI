import type { Metadata } from 'next';
import { PRODUCT_NAME } from '@/lib/brand';

/** Public summary pages (APP07-F031): anonymous, summary only, never indexed, no referrer leakage. */
export const metadata: Metadata = {
  title: 'Shared summary',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true } },
  referrer: 'no-referrer',
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center px-4 py-10">
      <div className="mb-8 flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-full bg-action text-on-action" aria-hidden>
          <span className="block size-3 rounded-full bg-recording" />
        </span>
        <span className="font-serif text-[22px] font-semibold tracking-tight">{PRODUCT_NAME}</span>
      </div>
      <div className="w-full max-w-2xl rounded-[26px] border border-divider bg-surface p-6 shadow-[var(--shadow-soft)] sm:p-8">{children}</div>
      <p className="mt-6 max-w-md text-center text-[12.5px] text-fg-2">
        A meeting summary shared by link. Only the summary is visible here — never the transcript, audio, detailed notes or speaker details.
      </p>
    </main>
  );
}
