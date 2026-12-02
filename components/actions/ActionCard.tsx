'use client';

import * as React from 'react';
import Link from 'next/link';
import { CalendarClock, ChevronDown, Check, FileEdit, Lock, Play, Sparkles, UserRound, Video } from 'lucide-react';
import { Button, Card, Menu, Pill, StatusBadge } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatClock, formatDateTime } from '@/lib/format';
import { MACHINES, stateLabel } from '@/lib/states';
import { SEARCH_SOURCES } from '@/components/search/model';
import { AI_PRIORITY_LABEL, URGENCY_LABEL, categoryLabel, type ActionView } from './model';

const SOURCE_LABEL = Object.fromEntries(SEARCH_SOURCES.map((s) => [s.value, s.label]));

export function dueLabel(a: Pick<ActionView, 'dueAt' | 'dueText'>) {
  if (a.dueAt) return formatDateTime(a.dueAt, { dateStyle: 'medium' });
  return a.dueText;
}

/** One Action Center item (APP01-F052): category, status, stated urgency vs AI priority, owner, due, evidence, quick actions. */
export function ActionCard({
  item,
  onOpen,
  onAccept,
  onTransition,
  busy,
  showMeeting = true,
  highlighted,
}: {
  item: ActionView;
  onOpen: (tab?: string) => void;
  onAccept: () => void;
  onTransition: (to: string) => void;
  busy?: boolean;
  showMeeting?: boolean;
  highlighted?: boolean;
}) {
  const next = ((MACHINES.action.transitions as Record<string, readonly string[]>)[item.status] ?? []).filter((s) => s !== 'draft_prepared');
  const open = !['answered', 'completed', 'dismissed'].includes(item.status);
  const ev = item.evidence[0];
  const headingId = `action-${item.id}`;
  return (
    <Card as="article" aria-labelledby={headingId} className={cn('flex flex-col gap-3 px-5 py-4', highlighted && 'ring-2 ring-accent')}>
      <div className="flex flex-wrap items-center gap-1.5">
        <Pill>{categoryLabel(item.category, true)}</Pill>
        <StatusBadge machine="action" state={item.status} />
        {item.statedUrgency && (
          <Pill tone={item.statedUrgency === 'urgent' || item.statedUrgency === 'high' ? 'warning' : 'neutral'}>
            <span className="sr-only">Urgency stated in the meeting: </span>
            <span aria-hidden>Stated: </span>
            {URGENCY_LABEL[item.statedUrgency]}
          </Pill>
        )}
        {item.aiPriority && (
          <Pill tone="info" icon={<Sparkles className="size-3" aria-hidden />}>
            <span className="sr-only">Priority suggested by AI: </span>
            <span aria-hidden>AI suggests: </span>
            {AI_PRIORITY_LABEL[item.aiPriority]}
          </Pill>
        )}
        {item.origin === 'ai' && !item.accepted && open && <Pill tone="neutral">Mentioned — not accepted</Pill>}
        {item.accepted && <Pill tone="success" icon={<Check className="size-3" aria-hidden />}>Accepted</Pill>}
        {item.overdue && <Pill tone="danger">Overdue</Pill>}
        {item.hasDraft && <Pill tone="info" icon={<FileEdit className="size-3" aria-hidden />}>Draft ready</Pill>}
        {item.hasNote && <Pill icon={<Lock className="size-3" aria-hidden />}>My note</Pill>}
        {item.pendingReassignment && <Pill tone="warning">Owner change pending</Pill>}
      </div>

      <div>
        <h3 id={headingId} className="text-[15.5px] font-semibold leading-snug">
          <button type="button" className="text-left hover:underline" onClick={() => onOpen()}>
            {item.title}
          </button>
        </h3>
        {item.detail && <p className="mt-1 line-clamp-2 text-[13.5px] text-fg-2">{item.detail}</p>}
      </div>

      <dl className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-fg-2">
        <div className="flex items-center gap-1.5">
          <UserRound className="size-3.5" aria-hidden />
          <dt className="sr-only">Owner</dt>
          <dd>{item.owner.isMe ? `${item.owner.label ?? 'You'} (you)` : (item.owner.label ?? 'No owner stated')}</dd>
        </div>
        {dueLabel(item) && (
          <div className={cn('flex items-center gap-1.5', item.overdue && 'text-danger-fg')}>
            <CalendarClock className="size-3.5" aria-hidden />
            <dt className="sr-only">Due</dt>
            <dd>{dueLabel(item)}</dd>
          </div>
        )}
        {showMeeting && item.meeting && (
          <div className="flex min-w-0 items-center gap-1.5">
            <Video className="size-3.5 shrink-0" aria-hidden />
            <dt className="sr-only">Meeting</dt>
            <dd className="min-w-0 truncate">
              <Link href={`/meetings/${item.meeting.id}`} className="hover:underline">
                {item.meeting.title}
              </Link>
              <span> · {SOURCE_LABEL[item.meeting.source] ?? item.meeting.source}</span>
              {item.meeting.client && <span> · {item.meeting.client}</span>}
            </dd>
          </div>
        )}
      </dl>

      {ev && (ev.excerpt || ev.missing) && (
        <figure className="rounded-2xl bg-surface-2 px-4 py-3">
          {ev.excerpt ? (
            <blockquote className="text-[13.5px] text-fg">“{ev.excerpt}”</blockquote>
          ) : (
            <p className="text-[13px] text-fg-2">The transcript changed since this was found, so the exact words aren’t available.</p>
          )}
          <figcaption className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-fg-2">
            {ev.speaker && <span>{ev.speaker}</span>}
            {ev.href && ev.startMs != null && (
              <Link href={ev.href} className="inline-flex min-h-8 items-center gap-1 font-medium text-accent-fg hover:underline">
                <Play className="size-3" aria-hidden /> Play from {formatClock(ev.startMs)}
              </Link>
            )}
            {item.evidence.length > 1 && <span>· {item.evidence.length - 1} more</span>}
          </figcaption>
        </figure>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {item.origin === 'ai' && !item.accepted && open && (
          <Button size="sm" variant="primary" onClick={onAccept} disabled={busy} icon={<Check className="size-4" />}>
            Accept
          </Button>
        )}
        <Button size="sm" variant="secondary" onClick={() => onOpen('draft')} icon={<FileEdit className="size-4" />}>
          {item.hasDraft ? 'Open draft' : 'Draft a reply'}
        </Button>
        {next.length > 0 && (
          <Menu
            align="start"
            trigger={(p) => (
              <Button size="sm" variant="ghost" disabled={busy} {...p}>
                Mark as <ChevronDown className="size-3.5" aria-hidden />
              </Button>
            )}
            items={next.map((s) => ({ label: stateLabel('action', s).label, onSelect: () => onTransition(s) }))}
          />
        )}
        <Button size="sm" variant="ghost" onClick={() => onOpen()}>
          Details
        </Button>
      </div>
    </Card>
  );
}
