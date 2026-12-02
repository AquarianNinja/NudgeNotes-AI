import { PRODUCT_NAME } from '@/lib/brand';

/** Minimal frame for public booking pages (no app shell, no account needed). */
export function PublicFrame({ children, title, subtitle }: { children: React.ReactNode; title: React.ReactNode; subtitle?: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pb-16 pt-10 sm:px-6">
        <header className="flex flex-col gap-2">
          <div className="label-caps">Booking</div>
          <h1 className="font-serif text-[28px] font-semibold leading-tight tracking-tight">{title}</h1>
          {subtitle && <div className="max-w-2xl text-[14px] text-fg-2">{subtitle}</div>}
        </header>
        {children}
        <footer className="pt-6 text-[12px] text-fg-3">Scheduling by {PRODUCT_NAME}. Only free and busy times are shown — never calendar details.</footer>
      </main>
    </div>
  );
}
