'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Globe2, Inbox, Timer, UserX, WifiOff } from 'lucide-react';
import { Banner, Button, Card, EmptyState, Pill, SectionLabel, useToast } from '@/components/ui';
import { api, post, ApiClientError } from '@/lib/api';
import { formatDateTime, formatRelative } from '@/lib/format';
import type { PendingInvitationItem, RemovedAccessItem, SharedWithMeItem } from '@/server/services/cs15-access/types';
import { AcceptInvite } from './AcceptInvite';
import { partsText } from './parts';

type Data = { shared: SharedWithMeItem[]; pending: PendingInvitationItem[]; removed: RemovedAccessItem[] };

/** In-app "Shared with me" (APP07-F035, C-10): opens shared meetings in the same read-only viewer. */
export function SharedWithMe({ initial }: { initial: Data }) {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['shares', 'with-me'], queryFn: () => api<Data>('/api/shares/with-me'), initialData: initial });
  const data = q.data;

  async function acknowledge(grantId: string) {
    try {
      await post('/api/invitations/acknowledge', { grantId });
      await qc.invalidateQueries({ queryKey: ['shares', 'with-me'] });
    } catch (e) {
      toast(e instanceof ApiClientError ? e.message : 'Something went wrong.', 'danger');
    }
  }

  const empty = !data.shared.length && !data.pending.length && !data.removed.length;
  if (empty) {
    return <EmptyState icon={<Inbox className="size-5" />} title="Nothing shared with you yet" description="When someone shares a meeting with you, it appears here. You only ever see the parts they chose to share." />;
  }

  return (
    <div className="flex flex-col gap-8">
      {data.removed.length > 0 && (
        <section className="flex flex-col gap-2" aria-label="Access removed">
          {data.removed.map((r) => (
            <Banner
              key={r.grantId}
              tone="info"
              title={r.reason === 'expired' ? `Access from ${r.ownerName} expired` : r.reason === 'meeting_removed' ? `${r.ownerName} removed a meeting they shared` : `${r.ownerName} removed your access to a meeting`}
              action={
                <Button size="sm" variant="ghost" onClick={() => acknowledge(r.grantId)}>
                  Dismiss
                </Button>
              }
            >
              {formatDateTime(r.at)}
              {r.notesRemoved ? ' · Your private notes on it were removed.' : ''}
            </Banner>
          ))}
        </section>
      )}

      {data.pending.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionLabel>Invitations</SectionLabel>
          {data.pending.map((p) => (
            <Card key={p.grantId} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="text-[15px] font-semibold">{p.title ?? 'A shared meeting'}</div>
                <div className="mt-0.5 text-[13px] text-fg-2">
                  From {p.ownerName} · {partsText(p.parts)} · invited {formatRelative(p.invitedAt)}
                  {p.expiresAt ? ` · ends ${formatDateTime(p.expiresAt)}` : ''}
                </div>
              </div>
              <div className="shrink-0 sm:w-64">
                {p.canAcceptHere ? (
                  <AcceptInvite grantId={p.grantId} hasPassword={p.hasPassword} label="Accept and open" size="md" />
                ) : (
                  <p className="text-[12.5px] text-fg-2">Confirm your email address, or open the link in the invitation email, to accept.</p>
                )}
              </div>
            </Card>
          ))}
        </section>
      )}

      {data.shared.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionLabel>Shared with you</SectionLabel>
          <ul className="flex flex-col gap-2">
            {data.shared.map((s) => (
              <li key={s.meetingId}>
                <Link href={`/v/${s.grantId}`} className="group flex items-center gap-3 rounded-[20px] border border-divider bg-surface px-5 py-4 transition-colors hover:bg-surface-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[15px] font-semibold">{s.title}</span>
                      {s.fromOutsideOrg && (
                        <Pill tone="warning" icon={<Globe2 className="size-3" aria-hidden />}>
                          From outside your organisation
                        </Pill>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-fg-2">
                      <span>From {s.ownerName}</span>
                      <span>{formatDateTime(s.startedAt, { dateStyle: 'medium' })}</span>
                      <span>{partsText(s.parts)}</span>
                      {s.onlineOnly && (
                        <span className="inline-flex items-center gap-1">
                          <WifiOff className="size-3.5" aria-hidden /> Online only
                        </span>
                      )}
                      {s.expiresAt && (
                        <span className="inline-flex items-center gap-1">
                          <Timer className="size-3.5" aria-hidden /> Ends {formatDateTime(s.expiresAt)}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-fg-3 group-hover:text-fg" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!data.shared.length && (data.pending.length > 0 || data.removed.length > 0) && (
        <p className="flex items-center gap-2 text-[13px] text-fg-2">
          <UserX className="size-4" aria-hidden /> No meetings are currently shared with you.
        </p>
      )}
    </div>
  );
}
