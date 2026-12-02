'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { CalendarCheck, Clock, Download, ShieldCheck } from 'lucide-react';
import { post, ApiClientError } from '@/lib/api';
import { Banner, Button, ButtonLink, Card, Field, Input, Select, Textarea } from '@/components/ui';
import { cn } from '@/lib/cn';
import { SlotPicker, useViewerTimeZone } from './SlotPicker';
import { AnchorButton } from './AnchorButton';

/** Public booking flow (APP10-F003): meeting type → time (free/busy only) → details → confirmation. */
export interface PublicPage {
  slug: string;
  title: string;
  description: string | null;
  hostName: string;
  timezone: string;
  recordingNotice: string | null;
  types: { slug: string; name: string; description: string | null; durationMinutes: number; requiresApproval: boolean; questions: { id: string; label: string; type: 'text' | 'textarea' | 'select'; required: boolean; options?: string[] }[] }[];
}

interface BookResult {
  token: string;
  booking: { status: string; startsAt: number; endsAt: number; timezone: string; typeName: string; hostName: string; videoUrl: string | null };
}

export function BookingFlow({ page }: { page: PublicPage }) {
  const [typeSlug, setTypeSlug] = React.useState(page.types.length === 1 ? page.types[0].slug : '');
  const [tz, setTz] = useViewerTimeZone();
  const [start, setStart] = React.useState<number | null>(null);
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [website, setWebsite] = React.useState('');
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState<BookResult | null>(null);
  const type = page.types.find((t) => t.slug === typeSlug) ?? null;

  const book = useMutation({
    mutationFn: () => post<BookResult>(`/api/booking/public/${encodeURIComponent(page.slug)}/book`, { type: typeSlug, startsAt: start, name, email, timezone: tz, answers, website }),
    onSuccess: (r) => setDone(r),
    onError: (e) => {
      setError(e instanceof ApiClientError ? e.message : 'The booking could not be completed.');
      if (e instanceof ApiClientError && e.status === 409) setStart(null);
    },
  });

  const when = (t: number, zone: string) => new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: zone, timeZoneName: 'short' }).format(new Date(t));

  if (done) {
    const confirmed = done.booking.status === 'confirmed';
    return (
      <Card className="flex flex-col gap-4 p-6" role="status">
        <CalendarCheck className="size-8 text-success" aria-hidden />
        <h2 className="text-[20px] font-semibold">{confirmed ? 'You’re booked' : 'Request sent'}</h2>
        <p className="text-[14px] text-fg-2">
          {done.booking.typeName} with {done.booking.hostName} · {when(done.booking.startsAt, done.booking.timezone)}
        </p>
        {!confirmed && <p className="text-[14px]">The host will confirm this time. You will get an email either way.</p>}
        {confirmed && done.booking.videoUrl && (
          <p className="break-all text-[14px]">
            Join: <a className="text-accent-fg underline" href={done.booking.videoUrl} rel="noopener noreferrer">{done.booking.videoUrl}</a>
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <AnchorButton href={`/api/booking/manage/${done.token}/ics`} icon={<Download className="size-4" aria-hidden />}>
            Add to calendar (.ics)
          </AnchorButton>
          <ButtonLink href={`/book/manage/${done.token}`} variant="ghost">
            Reschedule or cancel
          </ButtonLink>
        </div>
        <p className="text-[12.5px] text-fg-2">We also emailed you these links. Keep them private — anyone with the link can change this booking.</p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {page.types.length > 1 && (
        <section aria-labelledby="type-h" className="flex flex-col gap-2">
          <h2 id="type-h" className="label-caps">Choose a meeting</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {page.types.map((t) => (
              <button
                key={t.slug}
                type="button"
                aria-pressed={typeSlug === t.slug}
                onClick={() => {
                  setTypeSlug(t.slug);
                  setStart(null);
                }}
                className={cn('rounded-[20px] border px-4 py-3 text-left transition-colors', typeSlug === t.slug ? 'border-action bg-surface-2' : 'border-divider bg-surface hover:bg-surface-2')}
              >
                <div className="font-medium">{t.name}</div>
                <div className="flex items-center gap-1 text-[13px] text-fg-2">
                  <Clock className="size-3.5" aria-hidden /> {t.durationMinutes} min{t.requiresApproval ? ' · needs approval' : ''}
                </div>
                {t.description && <div className="mt-1 text-[13px] text-fg-2">{t.description}</div>}
              </button>
            ))}
          </div>
        </section>
      )}
      {type && (
        <section aria-labelledby="time-h" className="flex flex-col gap-2">
          <h2 id="time-h" className="label-caps">
            Pick a time · {type.durationMinutes} min
          </h2>
          <SlotPicker
            slotsUrl={(from, to) => `/api/booking/public/${encodeURIComponent(page.slug)}/slots?type=${encodeURIComponent(type.slug)}&from=${from}&to=${to}`}
            timezone={tz}
            onTimezone={setTz}
            selected={start}
            onPick={setStart}
          />
        </section>
      )}
      {type && start && (
        <form
          className="flex flex-col gap-4"
          aria-labelledby="details-h"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            book.mutate();
          }}
        >
          <h2 id="details-h" className="label-caps">
            Your details · {when(start, tz)}
          </h2>
          {error && <Banner tone="danger">{error}</Banner>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="bk-name">
              <Input id="bk-name" required maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Email" htmlFor="bk-email">
              <Input id="bk-email" required type="email" maxLength={200} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
          </div>
          {type.questions.map((qq) => (
            <Field key={qq.id} label={`${qq.label}${qq.required ? '' : ' (optional)'}`} htmlFor={`bk-q-${qq.id}`}>
              {qq.type === 'textarea' ? (
                <Textarea id={`bk-q-${qq.id}`} rows={3} required={qq.required} maxLength={2000} value={answers[qq.id] ?? ''} onChange={(e) => setAnswers({ ...answers, [qq.id]: e.target.value })} />
              ) : qq.type === 'select' ? (
                <Select id={`bk-q-${qq.id}`} required={qq.required} value={answers[qq.id] ?? ''} onChange={(e) => setAnswers({ ...answers, [qq.id]: e.target.value })}>
                  <option value="">Choose…</option>
                  {(qq.options ?? []).map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input id={`bk-q-${qq.id}`} required={qq.required} maxLength={300} value={answers[qq.id] ?? ''} onChange={(e) => setAnswers({ ...answers, [qq.id]: e.target.value })} />
              )}
            </Field>
          ))}
          {/* Honeypot (spam limit): hidden from people and assistive tech. */}
          <div aria-hidden="true" className="absolute -left-[10000px] top-auto size-px overflow-hidden">
            <label htmlFor="bk-website">Website</label>
            <input id="bk-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>
          {page.recordingNotice && (
            <p className="flex items-start gap-2 rounded-2xl bg-surface-2 px-4 py-3 text-[13px] text-fg-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              {page.recordingNotice}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary" size="lg" loading={book.isPending}>
              {type.requiresApproval ? 'Request this time' : 'Confirm booking'}
            </Button>
            <button type="button" className="min-h-11 text-[14px] text-fg-2 underline" onClick={() => setStart(null)}>
              Choose another time
            </button>
          </div>
          <p className="text-[12px] text-fg-3">
            Your details go only to {page.hostName}. <Link href="/" className="underline">About this service</Link>
          </p>
        </form>
      )}
    </div>
  );
}
