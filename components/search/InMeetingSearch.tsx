'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQuery } from '@tanstack/react-query';
import { RefreshCw, Search } from 'lucide-react';
import { api, post } from '@/lib/api';
import { formatRelative } from '@/lib/format';
import { Banner, Button, Input, Skeleton, useToast } from '@/components/ui';
import type { MatchMode, SearchResponse } from './model';
import { MatchToggle } from './MatchToggle';
import { HitRow } from './HitRow';

/**
 * In-meeting keyword search (APP07-F047) — embeddable in any meeting tab (e.g. Transcript).
 * Results are in time order with jump-to-audio and "Save passage". Free: no AI credits.
 */
export function InMeetingSearch({ meetingId, className }: { meetingId: string; className?: string }) {
  const toast = useToast();
  const [draft, setDraft] = React.useState('');
  const [q, setQ] = React.useState('');
  const [mode, setMode] = React.useState<MatchMode>('approximate');
  React.useEffect(() => {
    const t = setTimeout(() => setQ(draft.trim()), 300);
    return () => clearTimeout(t);
  }, [draft]);
  const params = new URLSearchParams({ q, meetingId, ...(mode === 'exact' ? { mode: 'exact' } : {}) }).toString();
  const results = useQuery({ queryKey: ['search', 'meeting', params], queryFn: () => api<SearchResponse>(`/api/search?${params}`), enabled: !!q });
  const status = useQuery({
    queryKey: ['search-index-status', meetingId],
    queryFn: () => api<{ localOnly: boolean; state: { status: string; indexed_at: number; doc_count: number } | null }>(`/api/search/index-status?meetingId=${meetingId}`),
  });
  const rebuild = useMutation({
    mutationFn: () => post('/api/search/index-status', { meetingId }),
    onSuccess: () => toast('Rebuilding the search index for this meeting'),
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  const hits = results.data?.groups[0]?.hits ?? [];
  const id = React.useId();

  return (
    <section aria-labelledby={`${id}-h`} className={className}>
      <h2 id={`${id}-h`} className="sr-only">
        Search this meeting
      </h2>
      <form
        role="search"
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setQ(draft.trim());
        }}
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-3" aria-hidden />
          <Input type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search this meeting" aria-label="Search this meeting" className="pl-10" maxLength={200} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MatchToggle value={mode} onChange={setMode} name={`${id}-mode`} />
          {status.data?.state && (
            <span className="text-[12px] text-fg-2">
              Index updated {formatRelative(status.data.state.indexed_at)}
            </span>
          )}
          <Button type="button" size="sm" variant="ghost" icon={<RefreshCw className="size-3.5" />} onClick={() => rebuild.mutate()} loading={rebuild.isPending}>
            Rebuild index
          </Button>
        </div>
      </form>
      {status.data && !status.data.state && <Banner tone="info" className="mt-3" title="This meeting hasn't been indexed yet">Search will find it once indexing finishes — usually within a minute.</Banner>}
      {status.data?.localOnly && <Banner tone="info" className="mt-3" title="Local Only">This meeting is searched only on the device that recorded it.</Banner>}
      {q && (
        <div className="mt-3 rounded-[20px] border border-divider bg-surface" aria-live="polite">
          {results.isLoading && <Skeleton className="m-4 h-16" />}
          {results.isError && <p className="px-5 py-4 text-[13.5px] text-danger-fg">{(results.error as Error).message}</p>}
          {results.data && !hits.length && <p className="px-5 py-4 text-[13.5px] text-fg-2">No matches for “{q}” in this meeting.</p>}
          {hits.length > 0 && (
            <ul className="max-h-[420px] divide-y divide-divider overflow-y-auto scrollbar-thin">
              {hits.map((h) => (
                <HitRow
                  key={`${h.docKind}:${h.docId}`}
                  hit={h}
                  meetingId={meetingId}
                  query={q}
                  shared={!!results.data?.groups[0]?.shared}
                  groupHref={results.data?.groups[0]?.href ?? `/meetings/${meetingId}`}
                />
              ))}
            </ul>
          )}
          {q && (
            <div className="border-t border-divider px-5 py-2.5 text-[12.5px]">
              <Link className="text-accent-fg hover:underline" href={`/search?q=${encodeURIComponent(q)}${mode === 'exact' ? '&mode=exact' : ''}`}>
                Search all meetings for “{q}”
              </Link>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
