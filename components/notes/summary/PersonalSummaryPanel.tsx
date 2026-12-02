'use client';

/**
 * Private Personal Summary (APP07-F042): owner-only, generated from the My Thoughts the owner selects, saved
 * in the Office Diary. Official notes never use My Thoughts; personal interpretations are kept apart from
 * facts, and sharing personal content never changes the official summary.
 */
import * as React from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, NotebookPen } from 'lucide-react';
import { Button, Card, CardHeader, EmptyState, Pill, Skeleton, useToast } from '@/components/ui';
import { api, post, ApiClientError } from '@/lib/api';
import { formatClock, formatDateTime } from '@/lib/format';
import { NotesMarkdown } from '@/components/notes/NotesMarkdown';
import { AiJobBanner, AiNotConfiguredBanner, EstimateLine } from '@/components/notes/AiStatus';
import type { EstimateDTO, PersonalSummaryViewDTO } from '@/components/notes/types';
import { personalKey } from './labels';

export function PersonalSummaryPanel({ meetingId, disabledReason }: { meetingId: string; disabledReason: string | null }) {
  const toast = useToast();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: personalKey(meetingId),
    queryFn: () => api<PersonalSummaryViewDTO>(`/api/meetings/${meetingId}/notes/personal-summary`),
    refetchInterval: (query) => (query.state.data?.job && ['pending', 'running'].includes(query.state.data.job.status) ? 4000 : false),
  });
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [busy, setBusy] = React.useState(false);
  const [showOlder, setShowOlder] = React.useState(false);
  const ids = [...selected].sort();
  const est = useQuery({
    queryKey: ['estimate', 'personal', meetingId, ids.join(',')],
    queryFn: () => post<EstimateDTO>(`/api/meetings/${meetingId}/notes/personal-summary/estimate`, { thoughtIds: ids }),
    enabled: ids.length > 0 && !disabledReason,
    staleTime: 30_000,
  });
  const refresh = () => void qc.invalidateQueries({ queryKey: personalKey(meetingId) });
  const data = q.data;
  const running = !!data?.job && ['pending', 'running'].includes(data.job.status);

  async function generate() {
    setBusy(true);
    try {
      await post(`/api/meetings/${meetingId}/notes/personal-summary`, { thoughtIds: ids });
      toast('Writing your private summary…', 'success');
      refresh();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not start the private summary', 'danger');
    } finally {
      setBusy(false);
    }
  }

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const blocked = !est.data || !est.data.available || est.data.blocked;

  return (
    <Card as="section" aria-labelledby="personal-summary-title">
      <CardHeader
        title={
          <span id="personal-summary-title" className="inline-flex flex-wrap items-center gap-2">
            Private personal summary
            <Pill icon={<Lock className="size-3" aria-hidden />}>Only you</Pill>
          </span>
        }
        subtitle="Private — only you. Never used in the official notes. Saved in your Office Diary."
      />
      <div className="flex flex-col gap-4 px-5 pt-4 pb-5">
        {q.isLoading && <Skeleton className="h-24 w-full rounded-2xl" />}
        {q.isError && <p className="text-[13px] text-danger-fg">Your thoughts could not be loaded.</p>}
        {data && (
          <>
            <AiNotConfiguredBanner ai={data.ai} />
            <AiJobBanner job={data.job} label="Private summary" onChanged={refresh} />
            {data.thoughts.length === 0 ? (
              <EmptyState
                icon={<NotebookPen className="size-5" aria-hidden />}
                title="No thoughts for this meeting yet"
                description="Write My Thoughts during or after the meeting, then select the ones to build a private summary from."
                action={
                  <Link href={`/meetings/${meetingId}/thoughts`} className="text-[14px] font-medium text-accent-fg underline underline-offset-2">
                    Go to My thoughts
                  </Link>
                }
              />
            ) : (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-[13px] font-medium text-fg">Choose the thoughts to include</legend>
                <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto pr-1 scrollbar-thin">
                  {data.thoughts.map((t) => (
                    <li key={t.id}>
                      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-surface-2">
                        <input type="checkbox" className="mt-1 size-4 accent-accent" checked={selected.has(t.id)} onChange={() => toggle(t.id)} />
                        <span className="min-w-0 text-[13.5px]">
                          {t.tMs != null && <span className="mr-1.5 tabular text-fg-3">{formatClock(t.tMs)}</span>}
                          {t.title && <span className="font-medium text-fg">{t.title} — </span>}
                          <span className="text-fg-2">{t.body.length > 220 ? `${t.body.slice(0, 220)}…` : t.body}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  {ids.length > 0 && !disabledReason ? <EstimateLine estimate={est.data} loading={est.isLoading} /> : <span className="text-[13px] text-fg-2">{disabledReason ?? 'Select at least one thought.'}</span>}
                  <Button variant="primary" onClick={() => void generate()} loading={busy} disabled={!ids.length || !!disabledReason || running || blocked || !data.ai.available}>
                    Write private summary
                  </Button>
                </div>
              </fieldset>
            )}
            {data.summaries.length > 0 && (
              <div className="flex flex-col gap-3 border-t border-divider pt-4">
                {(showOlder ? data.summaries : data.summaries.slice(0, 1)).map((s, i) => (
                  <article key={s.id} className="rounded-2xl bg-lavender px-4 py-3" aria-label={`Private summary from ${formatDateTime(s.createdAt)}`}>
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-fg-2">
                      <span>
                        {i === 0 ? 'Latest' : 'Earlier'} · {formatDateTime(s.createdAt)} · from {s.thoughtIds.length} thought{s.thoughtIds.length === 1 ? '' : 's'}
                      </span>
                      <Link href="/diary" className="font-medium text-accent-fg underline underline-offset-2">
                        Open in Office Diary
                      </Link>
                    </div>
                    <NotesMarkdown markdown={s.body} />
                  </article>
                ))}
                {data.summaries.length > 1 && (
                  <Button variant="ghost" size="sm" className="self-start" onClick={() => setShowOlder((v) => !v)} aria-expanded={showOlder}>
                    {showOlder ? 'Show latest only' : `Show ${data.summaries.length - 1} earlier`}
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
