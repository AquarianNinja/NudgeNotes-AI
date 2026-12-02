'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { Bell, CheckSquare, Clock, MoreHorizontal, Pencil, Star, Trash2, UserRoundCheck, Video, Sparkles, Mic } from 'lucide-react';
import { del, patch, ApiClientError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatClock, formatRelative } from '@/lib/format';
import { ConfirmDialog, IconButton, Menu, Pill, useToast } from '@/components/ui';
import { Snippet } from '@/components/chat/bits';
import { SOURCE_LABELS, transcriptHref, type Thought } from './diary-api';
import { ConvertDialog, EditThoughtDialog } from './dialogs';

/** One private thought (APP07-F024): edit, favourite, convert, delete; meeting link jumps to the transcript time. */
export function ThoughtCard({
  t,
  snippet,
  selectable,
  selected,
  onSelect,
  highlight,
  categories = [],
  hideMeeting,
}: {
  t: Thought;
  snippet?: string;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: (v: boolean) => void;
  highlight?: boolean;
  categories?: string[];
  hideMeeting?: boolean;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const [dialog, setDialog] = React.useState<null | 'edit' | 'delete' | 'reminder' | 'follow_up' | 'action'>(null);
  const [expanded, setExpanded] = React.useState(false);
  const ref = React.useRef<HTMLElement>(null);
  const long = t.body.length > 420 || t.body.split('\n').length > 6;

  React.useEffect(() => {
    if (highlight) ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [highlight]);

  async function toggleFavorite() {
    try {
      await patch(`/api/thoughts/${t.id}`, { favorite: !t.favorite });
      qc.invalidateQueries({ queryKey: ['diary'] });
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Couldn’t update.', 'danger');
    }
  }
  async function remove() {
    try {
      await del(`/api/thoughts/${t.id}`);
      qc.invalidateQueries({ queryKey: ['diary'] });
      toast('Thought deleted.', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Couldn’t delete.', 'danger');
    } finally {
      setDialog(null);
    }
  }

  const SourceIcon = t.source === 'dictated' ? Mic : t.source === 'ai' ? Sparkles : null;
  return (
    <article
      ref={ref}
      aria-labelledby={`thought-${t.id}`}
      className={cn('flex gap-3 rounded-[20px] border bg-surface p-4 transition-colors', highlight ? 'border-accent' : 'border-divider', selected && 'bg-accent-soft/40')}
    >
      {selectable && (
        <input
          type="checkbox"
          className="mt-1 size-5 shrink-0 accent-accent"
          checked={!!selected}
          onChange={(e) => onSelect?.(e.target.checked)}
          aria-label={`Select “${t.title || t.body.slice(0, 40)}” for AI`}
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 id={`thought-${t.id}`} className={cn('min-w-0 text-[15px] font-semibold', !t.title && 'sr-only')}>
            {t.title || `Thought from ${formatRelative(t.createdAt)}`}
          </h3>
          <div className={cn('-mr-1 -mt-1 flex shrink-0 items-center', !t.title && 'ml-auto')}>
            <IconButton label={t.favorite ? 'Remove from favourites' : 'Add to favourites'} size="sm" variant="plain" aria-pressed={t.favorite} onClick={toggleFavorite}>
              <Star className={cn('size-4', t.favorite && 'fill-current text-warning')} />
            </IconButton>
            <Menu
              trigger={(p) => (
                <IconButton label="Thought options" size="sm" variant="plain" {...p}>
                  <MoreHorizontal className="size-4" />
                </IconButton>
              )}
              items={[
                { label: 'Edit', icon: <Pencil className="size-4" aria-hidden />, onSelect: () => setDialog('edit') },
                { label: 'Remind me', icon: <Bell className="size-4" aria-hidden />, onSelect: () => setDialog('reminder') },
                { label: 'Add follow-up', icon: <UserRoundCheck className="size-4" aria-hidden />, onSelect: () => setDialog('follow_up') },
                { label: 'Convert to action', icon: <CheckSquare className="size-4" aria-hidden />, onSelect: () => setDialog('action') },
                'separator',
                { label: 'Delete', icon: <Trash2 className="size-4" aria-hidden />, danger: true, onSelect: () => setDialog('delete') },
              ]}
            />
          </div>
        </div>
        {snippet ? (
          <p className="mt-1 whitespace-pre-wrap break-words text-[14.5px] text-fg">
            <Snippet text={snippet} />
          </p>
        ) : (
          <>
            <p className={cn('mt-1 whitespace-pre-wrap break-words text-[14.5px] text-fg', long && !expanded && 'line-clamp-6')}>{t.body}</p>
            {long && (
              <button className="mt-1 text-[13px] font-medium text-accent-fg underline-offset-2 hover:underline" onClick={() => setExpanded((e) => !e)} aria-expanded={expanded}>
                {expanded ? 'Show less' : 'Show more'}
              </button>
            )}
          </>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[12px] text-fg-2">
          <span>{formatRelative(t.updatedAt)}</span>
          {t.category && <Pill>{t.category}</Pill>}
          {SourceIcon && <Pill icon={<SourceIcon className="size-3" aria-hidden />}>{SOURCE_LABELS[t.source]}</Pill>}
          {t.meetingId && !hideMeeting && (
            <Link href={transcriptHref(t.meetingId, t.tMs)} className="inline-flex h-6 items-center gap-1 rounded-full bg-sky px-2.5 font-medium text-fg hover:underline">
              <Video className="size-3" aria-hidden />
              <span className="max-w-48 truncate">{t.meetingTitle ?? 'Linked meeting'}</span>
              {t.tMs != null && <span className="tabular">· {formatClock(t.tMs)}</span>}
            </Link>
          )}
          {hideMeeting && t.tMs != null && t.meetingId && (
            <Link href={transcriptHref(t.meetingId, t.tMs)} className="inline-flex h-6 items-center gap-1 rounded-full bg-sky px-2.5 font-medium text-fg hover:underline">
              <Clock className="size-3" aria-hidden /> <span className="tabular">{formatClock(t.tMs)}</span>
              <span className="sr-only"> — jump to transcript</span>
            </Link>
          )}
          {t.actionIds.length > 0 && (
            <Link href="/actions" className="inline-flex h-6 items-center gap-1 rounded-full bg-mint px-2.5 font-medium text-fg hover:underline">
              <CheckSquare className="size-3" aria-hidden /> Action created
            </Link>
          )}
        </div>
      </div>
      <EditThoughtDialog open={dialog === 'edit'} thought={t} categories={categories} onClose={() => setDialog(null)} />
      <ConvertDialog open={dialog === 'reminder' || dialog === 'follow_up' || dialog === 'action'} mode={dialog === 'reminder' || dialog === 'follow_up' || dialog === 'action' ? dialog : 'reminder'} thought={t} onClose={() => setDialog(null)} />
      <ConfirmDialog
        open={dialog === 'delete'}
        onClose={() => setDialog(null)}
        onConfirm={remove}
        tone="danger"
        title="Delete this thought?"
        description="It’s removed from your diary and search, and its pending reminders are cancelled. Actions already created from it stay in Action Center."
        confirmLabel="Delete"
      />
    </article>
  );
}
