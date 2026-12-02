import Link from 'next/link';
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '@/lib/brand';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-full bg-action text-on-action">
          <span className="block size-3 rounded-full bg-recording" />
        </span>
        <span className="font-serif text-[22px] font-semibold tracking-tight">{PRODUCT_NAME}</span>
      </Link>
      <div className="w-full max-w-[420px] rounded-[26px] border border-divider bg-surface p-6 shadow-[var(--shadow-soft)] sm:p-8">{children}</div>
      <p className="mt-6 max-w-sm text-center text-[13px] text-fg-2">{PRODUCT_TAGLINE}</p>
    </main>
  );
}
