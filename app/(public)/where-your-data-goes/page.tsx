import Link from 'next/link';
import type { Metadata } from 'next';
import { CheckCircle2, CircleHelp, ExternalLink, KeyRound, Laptop, ShieldCheck } from 'lucide-react';
import { PRODUCT_NAME } from '@/lib/brand';
import { BYOK_NOTICE, ON_DEVICE_NOTICE, PRO_PROVIDER_POLICY, PROVIDERS, type ProviderFact } from '@/server/services/cs14-consent-privacy/providers';

export const metadata: Metadata = {
  title: 'Where your data goes',
  description: 'Which services process your meetings, when, and what they keep.',
};

/**
 * Public "Where your data goes" page (APP02-F037). Facts are shown only when confirmed from the
 * provider's own documentation (with source and date); everything else says "per provider terms — verify".
 */
function Fact({ label, fact }: { label: string; fact: ProviderFact }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="label-caps">{label}</dt>
      <dd className="flex items-start gap-2 text-[14px]">
        {fact.verified ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-label="Confirmed from the provider" /> : <CircleHelp className="mt-0.5 size-4 shrink-0 text-warning" aria-label="Not yet confirmed" />}
        <span>
          {fact.text}
          {fact.source && (
            <span className="mt-1 block text-[12.5px] text-fg-2">
              Source:{' '}
              <a href={fact.source.url} className="underline" rel="noopener noreferrer" target="_blank">
                provider documentation
              </a>
              , checked {fact.source.checkedOn}.
            </span>
          )}
        </span>
      </dd>
    </div>
  );
}

export default function WhereYourDataGoesPage() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-3">
        <Link href="/" className="flex w-fit items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-full bg-action text-on-action" aria-hidden>
            <span className="block size-3 rounded-full bg-recording" />
          </span>
          <span className="font-serif text-[22px] font-semibold tracking-tight">{PRODUCT_NAME}</span>
        </Link>
        <h1 className="font-serif text-[30px] font-semibold leading-tight tracking-tight sm:text-[34px]">Where your data goes</h1>
        <p className="max-w-2xl text-[15px] text-fg-2">Which outside services can process your meetings, when that happens, and what they say they keep.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Key points">
        <div className="rounded-[20px] border border-divider bg-surface p-4">
          <Laptop className="size-5 text-accent-fg" aria-hidden />
          <p className="mt-2 text-[13.5px]">{ON_DEVICE_NOTICE}</p>
        </div>
        <div className="rounded-[20px] border border-divider bg-surface p-4">
          <KeyRound className="size-5 text-accent-fg" aria-hidden />
          <p className="mt-2 text-[13.5px]">
            <strong>Your own API key:</strong> {BYOK_NOTICE}
          </p>
        </div>
        <div className="rounded-[20px] border border-divider bg-surface p-4">
          <ShieldCheck className="size-5 text-accent-fg" aria-hidden />
          <p className="mt-2 text-[13.5px]">
            <strong>Pro plan:</strong> {PRO_PROVIDER_POLICY.rule}
          </p>
          <p className="mt-1 text-[12px] text-warning">{PRO_PROVIDER_POLICY.attestation}</p>
        </div>
      </section>

      <section aria-labelledby="providers" className="flex flex-col gap-4">
        <h2 id="providers" className="text-[19px] font-semibold">Providers</h2>
        {PROVIDERS.map((p) => (
          <article key={p.id} className="rounded-[20px] border border-divider bg-surface p-5" aria-labelledby={`p-${p.id}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 id={`p-${p.id}`} className="text-[16px] font-semibold">
                  {p.name}
                </h3>
                <p className="text-[13px] text-fg-2">{p.role}</p>
              </div>
              <a href={p.officialUrl} className="inline-flex min-h-11 items-center gap-1.5 text-[13px] text-accent-fg underline" rel="noopener noreferrer" target="_blank">
                Provider terms <ExternalLink className="size-3.5" aria-hidden />
                {!p.officialUrlVerified && <span className="sr-only">(link not yet verified)</span>}
              </a>
            </div>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <dt className="label-caps">What we send</dt>
                <dd className="text-[14px]">{p.sends}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="label-caps">When</dt>
                <dd className="text-[14px]">{p.when}</dd>
              </div>
              <Fact label="Training on your content" fact={p.training} />
              <Fact label="What they keep" fact={p.retention} />
            </dl>
          </article>
        ))}
      </section>

      <section className="rounded-[20px] border border-divider bg-surface-2 p-5 text-[13.5px] text-fg-2">
        <h2 className="text-[15px] font-semibold text-fg">How to read this page</h2>
        <p className="mt-2">
          <CheckCircle2 className="mr-1 inline size-4 text-success" aria-hidden /> means we confirmed it in the provider’s own documentation on the date shown.{' '}
          <CircleHelp className="mr-1 inline size-4 text-warning" aria-hidden /> means it depends on the provider’s terms and we have not confirmed it yet — check their terms.
        </p>
        <p className="mt-2">Private contact names are replaced by “Speaker 1, 2…” before a transcript is sent to an AI provider. We never ask a provider to train on your content.</p>
      </section>
    </main>
  );
}
