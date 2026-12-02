'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { History, Play } from 'lucide-react';
import { api } from '@/lib/api';
import { formatClock, formatDateTime } from '@/lib/format';
import { Banner, Card, EmptyState, Pill, Skeleton } from '@/components/ui';
import { Snippet } from './Snippet';
import type { SnippetPart } from './model';

interface Point {
  meetingId: string;
  title: string;
  at: number | null;
  source: string | null;
  mentions: number;
  firstTMs: number | null;
  snippet: SnippetPart[];
  href: string;
  jumpHref: string;
}

const monthLabel = (m: string) => new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`));

/** Topic History Timeline (APP07-F047): how a topic appears across meetings over time. */
export function TopicTimeline({ params, query }: { params: string; query: string }) {
  const q = useQuery({
    queryKey: ['search-timeline', params],
    queryFn: () => api<{ points: Point[]; months: { month: string; mentions: number }[]; truncated: boolean }>(`/api/search/timeline?${params}`),
    enabled: !!query.trim(),
  });
  if (!query.trim()) return <EmptyState icon={<History className="size-5" />} title="Follow a topic over time" description="Type a word or phrase to see every meeting where it came up, oldest first." />;
  if (q.isLoading) return <Skeleton className="h-48 w-full" />;
  if (q.isError) return <Banner tone="danger" title="The timeline couldn't load">{(q.error as Error).message}</Banner>;
  const data = q.data!;
  if (!data.points.length) return <EmptyState icon={<History className="size-5" />} title="No meetings mention this yet" description="Try approximate matching or a shorter word." />;
  const max = Math.max(...data.months.map((m) => m.mentions), 1);
  return (
    <div className="flex flex-col gap-6">
      {data.months.length > 1 && (
        <Card className="p-5">
          <h3 className="label-caps mb-3">Mentions by month</h3>
          <ul className="flex flex-col gap-2">
            {data.months.map((m) => (
              <li key={m.month} className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-3 text-[13px]">
                <span className="text-fg-2">{monthLabel(m.month)}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(4, (m.mentions / max) * 100)}%` }} />
                </span>
                <span className="tabular text-right text-fg">
                  {m.mentions}
                  <span className="sr-only"> mentions</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <ol className="relative flex flex-col gap-4 border-l border-divider-strong pl-6" aria-label={`Timeline for “${query}”`}>
        {data.points.map((p) => (
          <li key={p.meetingId} className="relative">
            <span className="absolute -left-[31px] top-5 size-3 rounded-full border-2 border-canvas bg-accent" aria-hidden />
            <Card className="px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[12.5px] text-fg-2">{formatDateTime(p.at, { dateStyle: 'medium' })}</div>
                  <Link href={p.href} className="block truncate text-[15px] font-medium hover:underline">
                    {p.title}
                  </Link>
                </div>
                <Pill tone="info">
                  {p.mentions} {p.mentions === 1 ? 'mention' : 'mentions'}
                </Pill>
              </div>
              <Snippet parts={p.snippet} className="mt-2" />
              {p.firstTMs != null && (
                <Link href={p.jumpHref} className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-accent-fg hover:underline">
                  <Play className="size-3.5" aria-hidden /> Play first mention ({formatClock(p.firstTMs)})
                </Link>
              )}
            </Card>
          </li>
        ))}
      </ol>
      {data.truncated && <p className="text-[12.5px] text-fg-2">Showing the first 2,000 matches. Narrow the dates to see more.</p>}
    </div>
  );
}
