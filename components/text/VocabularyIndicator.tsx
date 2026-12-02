'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Banner, Pill, Skeleton } from '@/components/ui';

/**
 * Dictionary limit indicator (APP01-F027): terms are never dropped silently. When a live cloud engine
 * accepts fewer terms than you have, the ones that did not fit are listed here; the post-meeting pass
 * uses the full list. Attendee names are always sent first, then your most-used words.
 */
interface Indicator {
  activeTermCount: number;
  runs: { id: string; meetingId: string | null; provider: string; limit: number; total: number; used: number; dropped: string[]; at: number }[];
}

export function VocabularyIndicator({ meetingId }: { meetingId?: string }) {
  const q = useQuery({ queryKey: ['dictionary', 'vocabulary', meetingId ?? null], queryFn: () => api<Indicator>(`/api/dictionary/vocabulary${meetingId ? `?meetingId=${meetingId}` : ''}`) });
  const [open, setOpen] = React.useState(false);
  if (q.isLoading) return <Skeleton className="h-16 w-full" />;
  if (!q.data) return null;
  const last = q.data.runs.find((r) => r.dropped.length) ?? q.data.runs[0];
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-[13.5px]">
        <Pill tone="info">{q.data.activeTermCount} active words</Pill>
        <span className="text-fg-2">feed cloud transcription. Attendee names go first, then the words you use most.</span>
      </div>
      {last && last.dropped.length > 0 && (
        <Banner
          tone="warning"
          title={`${last.dropped.length} word${last.dropped.length === 1 ? '' : 's'} did not fit live mode`}
          action={
            <button type="button" className="text-[13px] font-medium text-accent-fg underline-offset-2 hover:underline" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              {open ? 'Hide' : 'Show'}
            </button>
          }
        >
          {last.provider} accepts {last.limit} terms ({formatDateTime(last.at)}). The full list is still used for the after-meeting pass.
          {open && (
            <ul className="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
              {last.dropped.map((t) => (
                <li key={t}>
                  <Pill>{t}</Pill>
                </li>
              ))}
            </ul>
          )}
        </Banner>
      )}
    </div>
  );
}
