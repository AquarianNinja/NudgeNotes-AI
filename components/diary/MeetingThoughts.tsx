'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Lock, NotebookPen } from 'lucide-react';
import { api } from '@/lib/api';
import { Banner, Button, EmptyState, Skeleton } from '@/components/ui';
import { ThoughtComposer } from './ThoughtComposer';
import { ThoughtCard } from './ThoughtCard';
import { diaryKeys, type ThoughtsResponse } from './diary-api';

/**
 * Meeting tab "My thoughts" (APP07-F024): this meeting's private thoughts in timestamp order, each jumping
 * to the transcript at its time (`?t=` ms). Add and edit here; everything is also in the Office Diary.
 */
export function MeetingThoughts({ meetingId }: { meetingId: string }) {
  const q = useQuery({ queryKey: diaryKeys.meetingThoughts(meetingId), queryFn: () => api<ThoughtsResponse>(`/api/thoughts?meetingId=${encodeURIComponent(meetingId)}`) });
  const categories = q.data?.categories.map((c) => c.name) ?? [];
  return (
    <div className="flex flex-col gap-5">
      <p className="flex items-start gap-2 text-[13.5px] text-fg-2">
        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          Only you can see these. They’re never included in this meeting’s shared notes, summary, actions or exports. Find them all in your{' '}
          <Link href="/diary" className="underline">
            Office Diary
          </Link>
          .
        </span>
      </p>
      <ThoughtComposer fixedMeetingId={meetingId} categories={categories} compact />
      {q.isLoading && <Skeleton className="h-24 w-full" />}
      {q.isError && (
        <Banner tone="danger" title="Couldn’t load your thoughts" action={<Button size="sm" onClick={() => q.refetch()}>Retry</Button>}>
          {(q.error as Error).message}
        </Banner>
      )}
      {q.data && !q.data.items.length && (
        <EmptyState icon={<NotebookPen className="size-5" />} title="No thoughts on this meeting yet" description="Add a thought with an optional timestamp (mm:ss) to jump back to that moment in the transcript." />
      )}
      <div className="flex flex-col gap-3">
        {q.data?.items.map((t) => (
          <ThoughtCard key={t.id} t={t} categories={categories} hideMeeting />
        ))}
      </div>
    </div>
  );
}
