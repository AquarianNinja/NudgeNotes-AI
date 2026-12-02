'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { Banner, Button, Card, CardHeader, Skeleton } from '@/components/ui';
import { api, del, ApiClientError } from '@/lib/api';
import { useLive } from '@/client/live';
import type { ShareDraft, ShareOverview } from '@/server/services/cs15-access/types';
import { AccessList } from './AccessList';
import { AfterMeetingPrompt } from './AfterMeetingPrompt';
import { IdentityWarning } from '@/components/speakers/IdentityWarning';
import { PublicLinkCard } from './PublicLinkCard';
import { ShareSheet } from './ShareSheet';
import { PART_LABEL, PART_ORDER, partsText } from './parts';

/** Owner Share tab (CS-15): share sheet, central access view, public link, honest part readiness. */
export function SharePanel({ meetingId }: { meetingId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['shares', meetingId], queryFn: () => api<ShareOverview>(`/api/shares/${meetingId}`) });
  const [sheetSeed, setSheetSeed] = React.useState<{ key: number; draft: ShareDraft | null }>({ key: 0, draft: null });
  const refresh = React.useCallback(
    (d: Record<string, unknown>) => {
      if (!d.meetingId || d.meetingId === meetingId) void qc.invalidateQueries({ queryKey: ['shares', meetingId] });
    },
    [meetingId, qc],
  );
  useLive('artifact.updated', refresh);
  useLive('meeting.updated', refresh);

  const draft = q.data?.draft ?? null;
  // Prepared preferences (saved while processing) seed the sheet; a deferred re-share seeds it explicitly.
  const prepared = draft?.reason === 'prepared' ? draft : null;
  const sheetInitial = sheetSeed.draft ?? prepared?.data ?? null;
  const sheetKey = `${sheetSeed.key}-${prepared?.updatedAt ?? 0}`;

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-4" aria-busy>
        <Skeleton className="h-40 w-full rounded-[20px]" />
        <Skeleton className="h-32 w-full rounded-[20px]" />
      </div>
    );
  }
  if (q.error || !q.data) {
    return <Banner tone="danger" title="Sharing details could not load">{q.error instanceof ApiClientError ? q.error.message : 'Please try again.'}</Banner>;
  }
  const o = q.data;

  if (o.meeting.localOnly) {
    return (
      <Banner tone="info" title="This meeting is Local Only">
        Local Only meetings stay on your device and are never shared or uploaded.
      </Banner>
    );
  }

  const deferredReadyNow = draft?.reason === 'deferred' ? draft.data.parts.filter((p) => o.readiness[p].ready) : [];

  return (
    <div className="flex flex-col gap-6">
      {/* APP07-F011 identity reminder before sharing; also explains contact names show as "Speaker N" (APP07-F010). */}
      <IdentityWarning meetingId={meetingId} variant="reminder" />
      <AfterMeetingPrompt meetingId={meetingId} />

      {draft?.reason === 'deferred' && (
        <Banner
          tone={deferredReadyNow.length ? 'success' : 'info'}
          title={deferredReadyNow.length ? 'Parts you chose earlier are ready now' : 'Waiting for parts to finish'}
          action={
            <div className="flex gap-2">
              {deferredReadyNow.length > 0 && (
                <Button size="sm" variant="primary" onClick={() => setSheetSeed((s) => ({ key: s.key + 1, draft: draft.data }))}>
                  Review and share
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await del(`/api/shares/${meetingId}/draft`);
                  void qc.invalidateQueries({ queryKey: ['shares', meetingId] });
                }}
              >
                Forget
              </Button>
            </div>
          }
        >
          {partsText(draft.data.parts)} for {draft.data.recipients.length} {draft.data.recipients.length === 1 ? 'person was' : 'people were'} not ready when you shared, so
          {draft.data.parts.length === 1 ? ' it was' : ' they were'} not sent. Nothing is shared until you confirm again.
        </Banner>
      )}

      <Card>
        <CardHeader title="What can be shared" subtitle="Recipients only ever see the published version. Drafts, My Thoughts and AI chats are never shared." />
        <ul className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-2 lg:grid-cols-5">
          {PART_ORDER.map((p) => (
            <li key={p} className="flex items-start gap-2 rounded-2xl bg-surface-2 px-3 py-2.5">
              {o.readiness[p].ready ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> : <Clock className="mt-0.5 size-4 shrink-0 text-fg-3" aria-hidden />}
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">{PART_LABEL[p]}</div>
                <div className="text-[12px] text-fg-2">
                  <span className="sr-only">{o.readiness[p].ready ? 'Ready. ' : 'Not ready. '}</span>
                  {o.readiness[p].message}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <ShareSheet key={sheetKey} overview={o} initial={sheetInitial} />
      <AccessList overview={o} />
      <PublicLinkCard overview={o} />

      <p className="flex items-start gap-2 text-[12.5px] text-fg-2">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          External sharing is {o.settings.externalSharingAllowed ? 'on' : 'off'} and public links are {o.settings.publicLinksAllowed ? 'allowed' : 'off'}.{' '}
          <Link href="/settings/sharing" className="underline">
            Sharing settings
          </Link>
        </span>
      </p>
    </div>
  );
}
