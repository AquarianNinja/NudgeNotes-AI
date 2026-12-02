'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, FileAudio, History } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { useLive } from '@/client/live';
import { Banner, Button, ButtonLink, Card, CardHeader, EmptyState, Pill, Progress, Skeleton, StatusBadge, useToast } from '@/components/ui';
import { formatBytes, formatRelative } from '@/lib/format';
import { engineLabel } from '@/client/transcription/engines';

/** Recent imports with honest processing state (APP02-F033; job stages from CS-05). */
export interface ImportView {
  id: string;
  batchId: string | null;
  meetingId: string | null;
  filename: string;
  title: string | null;
  format: string;
  totalBytes: number;
  engine: string;
  state: string;
  errorCode: string | null;
  errorHint: string | null;
  sections: number;
  upload: { status: string; missing: number[]; chunkCount: number } | null;
  job: { id: string; status: string; progress: number | null; stage: string | null; waitReason: string | null; hint: string | null; errorCode: string | null } | null;
  createdAt: number;
}

const ACTIVE = new Set(['uploading', 'extracting', 'sectioning', 'transcribing', 'consolidating']);

export function useImports() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['imports'], queryFn: () => api<{ imports: ImportView[] }>('/api/import'), refetchInterval: (query) => (query.state.data?.imports.some((i) => ACTIVE.has(i.state)) ? 5000 : false) });
  const refresh = React.useCallback(() => void qc.invalidateQueries({ queryKey: ['imports'] }), [qc]);
  useLive('meeting.updated', refresh);
  useLive('job.updated', refresh);
  return q;
}

export function RecentImports({ activeImportIds }: { activeImportIds: Set<string> }) {
  const { data, isLoading, isError } = useImports();
  const qc = useQueryClient();
  const toast = useToast();
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'approve_partial' | 'cancel' }) => post(`/api/import/${id}`, { action }),
    onSuccess: (_d, v) => {
      toast(v.action === 'approve_partial' ? 'Partial transcript approved — gaps will be labelled' : 'Processing cancelled');
      qc.invalidateQueries({ queryKey: ['imports'] });
    },
    onError: (e) => toast(e instanceof ApiClientError ? e.message : 'Could not update the import', 'danger'),
  });

  const items = data?.imports ?? [];
  return (
    <Card as="section" aria-labelledby="recent-imports-title">
      <CardHeader title={<span id="recent-imports-title">Recent imports</span>} subtitle="Each file becomes one meeting. Long recordings are split into sections at natural pauses only behind the scenes." />
      <div className="px-5 pb-5 pt-4">
        {isLoading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-16 rounded-2xl" />
            <Skeleton className="h-16 rounded-2xl" />
          </div>
        ) : isError ? (
          <Banner tone="danger" title="Imports could not be loaded">Reload the page to try again.</Banner>
        ) : items.length === 0 ? (
          <EmptyState icon={<History className="size-5" />} title="No imports yet" description="Files you import appear here while they are processed." />
        ) : (
          <ul className="flex flex-col divide-y divide-divider">
            {items.map((i) => {
              const processing = ACTIVE.has(i.state) && i.state !== 'uploading';
              const interrupted = i.state === 'uploading' && !activeImportIds.has(i.id) && (i.upload?.missing.length ?? 0) > 0;
              const waiting = i.job?.status === 'waiting';
              const cancellable = i.job && ['pending', 'running', 'waiting', 'paused'].includes(i.job.status) && !['completed', 'failed'].includes(i.state);
              return (
                <li key={i.id} className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <FileAudio className="mt-0.5 size-5 shrink-0 text-fg-3" aria-hidden />
                      <div className="min-w-0">
                        <div className="truncate text-[14px] font-medium text-fg">{i.title || i.filename}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-fg-2">
                          <span>{i.format}</span>
                          <span aria-hidden>·</span>
                          <span>{formatBytes(i.totalBytes)}</span>
                          <span aria-hidden>·</span>
                          <span>{engineLabel(i.engine)}</span>
                          <span aria-hidden>·</span>
                          <span>{formatRelative(i.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <StatusBadge machine="import" state={i.state} />
                      {waiting && <Pill tone="warning">Waiting</Pill>}
                    </div>
                  </div>
                  {processing && i.job && (
                    <div className="flex flex-col gap-1 pl-8">
                      <Progress value={i.job.status === 'running' ? i.job.progress : null} label={`Processing ${i.title || i.filename}`} />
                      <p className="text-[12.5px] text-fg-2" aria-live="polite">
                        {i.job.status === 'pending' ? 'Queued' : i.job.status === 'paused' ? 'Paused' : (i.job.stage ?? 'Working')}
                        {i.sections > 1 ? ` · ${i.sections} sections` : ''}
                      </p>
                    </div>
                  )}
                  {interrupted && (
                    <p className="pl-8 text-[12.5px] text-fg-2">Upload interrupted. Choose the same file again above to resume where it stopped.</p>
                  )}
                  {waiting && i.job?.hint && (
                    <Banner tone="warning" className="ml-8" action={i.job.waitReason?.startsWith('stt_') ? <ButtonLink href="/settings/keys" size="sm">Add key</ButtonLink> : undefined}>
                      {i.job.hint}
                    </Banner>
                  )}
                  {i.state === 'needs_approval' && (
                    <Banner
                      tone="warning"
                      className="ml-8"
                      title="Some sections could not be transcribed"
                      action={
                        <Button size="sm" variant="primary" loading={act.isPending} onClick={() => act.mutate({ id: i.id, action: 'approve_partial' })}>
                          Approve partial transcript
                        </Button>
                      }
                    >
                      {i.errorHint ?? 'Approve a transcript with the missing parts clearly labelled, or retry from the Processing Center.'}
                    </Banner>
                  )}
                  {i.state === 'failed' && (
                    <Banner tone="danger" className="ml-8" title="Import failed">
                      {i.errorHint ?? i.job?.hint ?? 'Something went wrong while processing this file.'}
                    </Banner>
                  )}
                  <div className="flex flex-wrap gap-2 pl-8">
                    {i.meetingId && (
                      <Link href={`/meetings/${i.meetingId}`} className="inline-flex h-9 items-center gap-1.5 rounded-full px-1 text-[13px] font-medium text-accent-fg hover:underline">
                        Open meeting <ArrowRight className="size-3.5" aria-hidden />
                      </Link>
                    )}
                    {cancellable && (
                      <Button size="sm" variant="ghost" disabled={act.isPending} onClick={() => act.mutate({ id: i.id, action: 'cancel' })}>
                        Cancel processing
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
