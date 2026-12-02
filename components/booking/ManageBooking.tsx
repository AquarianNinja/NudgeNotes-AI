'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { Banner, Button, Card, ConfirmDialog, Pill, Skeleton } from '@/components/ui';
import { SlotPicker, useViewerTimeZone } from './SlotPicker';
import { AnchorButton } from './AnchorButton';

/** Tokenised reschedule / cancel page (APP10-F003). */
interface View {
  status: 'pending_approval' | 'confirmed' | 'declined' | 'cancelled';
  startsAt: number;
  endsAt: number;
  timezone: string;
  typeName: string;
  hostName: string;
  pageSlug: string;
  videoUrl: string | null;
  recordingNotice: string | null;
  canChange: boolean;
  canReschedule: boolean;
}

const STATUS: Record<View['status'], { label: string; tone: 'success' | 'warning' | 'neutral' | 'danger' }> = {
  confirmed: { label: 'Confirmed', tone: 'success' },
  pending_approval: { label: 'Waiting for the host', tone: 'warning' },
  declined: { label: 'Not confirmed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

export function ManageBooking({ token }: { token: string }) {
  const qc = useQueryClient();
  const key = ['booking-manage', token];
  const q = useQuery({ queryKey: key, queryFn: () => api<{ booking: View }>(`/api/booking/manage/${encodeURIComponent(token)}`), retry: false });
  const [tz, setTz] = useViewerTimeZone();
  const [rescheduling, setRescheduling] = React.useState(false);
  const [pick, setPick] = React.useState<number | null>(null);
  const [confirmCancel, setConfirmCancel] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const act = useMutation({
    mutationFn: (body: Record<string, unknown>) => post<{ booking: View }>(`/api/booking/manage/${encodeURIComponent(token)}`, body),
    onSuccess: (r) => {
      qc.setQueryData(key, r);
      setRescheduling(false);
      setPick(null);
      setError(null);
    },
    onError: (e) => setError(e instanceof ApiClientError ? e.message : 'That did not work. Try again.'),
  });
  if (q.isLoading) return <Skeleton className="h-48" />;
  if (q.isError || !q.data) return <Banner tone="warning" title="Booking link not valid">This link may have been mistyped, or the booking no longer exists.</Banner>;
  const b = q.data.booking;
  const when = (t: number) => new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: tz, timeZoneName: 'short' }).format(new Date(t));
  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-3 p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={STATUS[b.status].tone}>{STATUS[b.status].label}</Pill>
        </div>
        <h2 className="text-[20px] font-semibold">
          {b.typeName} with {b.hostName}
        </h2>
        <p className="text-[14px] text-fg-2">{when(b.startsAt)}</p>
        {b.videoUrl && (
          <p className="break-all text-[14px]">
            Join: <a className="text-accent-fg underline" href={b.videoUrl} rel="noopener noreferrer">{b.videoUrl}</a>
          </p>
        )}
        {b.recordingNotice && <p className="rounded-2xl bg-surface-2 px-4 py-3 text-[13px] text-fg-2">{b.recordingNotice}</p>}
        {error && <Banner tone="danger">{error}</Banner>}
        <div className="flex flex-wrap gap-2">
          {b.status !== 'cancelled' && b.status !== 'declined' && (
            <AnchorButton href={`/api/booking/manage/${encodeURIComponent(token)}/ics`} icon={<Download className="size-4" aria-hidden />}>
              Add to calendar (.ics)
            </AnchorButton>
          )}
          {b.canChange && b.canReschedule && (
            <Button onClick={() => setRescheduling((v) => !v)} aria-expanded={rescheduling}>
              Reschedule
            </Button>
          )}
          {b.canChange && (
            <Button variant="danger" onClick={() => setConfirmCancel(true)}>
              Cancel booking
            </Button>
          )}
        </div>
        {b.canChange && !b.canReschedule && <p className="text-[13px] text-fg-2">This booking has been moved several times. Contact the host to change it again.</p>}
      </Card>
      {rescheduling && (
        <section aria-labelledby="resched-h" className="flex flex-col gap-3">
          <h3 id="resched-h" className="label-caps">
            Choose a new time
          </h3>
          <SlotPicker slotsUrl={(from, to) => `/api/booking/manage/${encodeURIComponent(token)}/slots?from=${from}&to=${to}`} timezone={tz} onTimezone={setTz} selected={pick} onPick={setPick} />
          {pick && (
            <div>
              <Button variant="primary" size="lg" loading={act.isPending} onClick={() => act.mutate({ action: 'reschedule', startsAt: pick })}>
                Move to {when(pick)}
              </Button>
            </div>
          )}
        </section>
      )}
      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={() => {
          setConfirmCancel(false);
          act.mutate({ action: 'cancel' });
        }}
        title="Cancel this booking?"
        description={`${b.hostName} will be told. This cannot be undone, but you can book a new time.`}
        confirmLabel="Cancel booking"
        tone="danger"
      />
    </div>
  );
}
