import { notFound } from 'next/navigation';
import { listOutbox, smtpConfigured } from '@/server/services/cs20-notify/outbox';
import { formatDateTime } from '@/lib/format';

export const metadata = { title: 'Dev outbox', robots: { index: false } };

/** Development-only email viewer. Disabled in production. */
export default async function OutboxPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  const items = listOutbox();
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-semibold">Email outbox (development)</h1>
      <p className="mt-1 text-sm text-fg-2">SMTP is {smtpConfigured() ? 'configured — emails are also delivered.' : 'not configured — emails are recorded here only.'}</p>
      <div className="mt-6 flex flex-col gap-3">
        {items.length === 0 && <p className="text-sm text-fg-2">No emails yet.</p>}
        {items.map((m) => (
          <article key={m.id} className="rounded-2xl border border-divider bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-fg-2">
              <span>To: {m.to_email}</span>
              <span>
                {m.kind} · {m.status} · {formatDateTime(m.created_at)}
              </span>
            </div>
            <h2 className="mt-1 font-semibold">{m.subject}</h2>
            <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-[13.5px]">{linkify(m.text_body)}</pre>
          </article>
        ))}
      </div>
    </main>
  );
}

function linkify(text: string) {
  const parts = text.split(/(https?:\/\/\S+)/g);
  return parts.map((p, i) =>
    /^https?:\/\//.test(p) ? (
      <a key={i} href={p} className="text-accent-fg underline">
        {p}
      </a>
    ) : (
      p
    ),
  );
}
