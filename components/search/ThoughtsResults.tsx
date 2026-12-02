'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Lock, NotebookPen } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Banner, Card, EmptyState, Skeleton } from '@/components/ui';
import { Snippet } from './Snippet';
import type { SnippetPart } from './model';

interface ThoughtHit {
  noteId: string;
  title: string | null;
  meetingId: string | null;
  meetingTitle: string | null;
  updatedAt: number;
  snippet: SnippetPart[];
  href: string;
}

/** My Thoughts search — a separate, owner-only index (APP07-F047). */
export function ThoughtsResults({ query, mode }: { query: string; mode: string }) {
  const q = useQuery({
    queryKey: ['search-thoughts', query, mode],
    queryFn: () => api<{ hits: ThoughtHit[] }>(`/api/search/thoughts?q=${encodeURIComponent(query)}&mode=${mode}`),
    enabled: !!query.trim(),
  });
  return (
    <div className="flex flex-col gap-4">
      <Banner tone="info" title="Only you can see these">
        My Thoughts are searched on their own and never appear in meeting results, shares or AI tools.
      </Banner>
      {!query.trim() && <EmptyState icon={<NotebookPen className="size-5" />} title="Search your private thoughts" description="Type a word to find notes you wrote to yourself during or after meetings." />}
      {q.isLoading && query.trim() && <Skeleton className="h-24 w-full" />}
      {q.isError && <Banner tone="danger" title="Search failed">{(q.error as Error).message}</Banner>}
      {q.data && !q.data.hits.length && <EmptyState icon={<Lock className="size-5" />} title="No thoughts match" description="Try approximate matching or a different word." />}
      {q.data && q.data.hits.length > 0 && (
        <ul className="flex flex-col gap-3">
          {q.data.hits.map((h) => (
            <li key={h.noteId}>
              <Link href={h.href} className="block rounded-[20px]">
                <Card className="px-5 py-4 transition-colors hover:bg-surface-2">
                  <div className="flex flex-wrap items-center gap-x-2 text-[12.5px] text-fg-2">
                    <Lock className="size-3.5" aria-hidden />
                    <span className="font-medium text-fg">{h.title || 'My thought'}</span>
                    {h.meetingTitle && <span>· {h.meetingTitle}</span>}
                    <span>· {formatDateTime(h.updatedAt, { dateStyle: 'medium' })}</span>
                  </div>
                  <Snippet parts={h.snippet} className="mt-1" />
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
