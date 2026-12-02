'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Download } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { useLive } from '@/client/live';
import { Banner, Button, Card, CardHeader, Pill, Progress, Skeleton, Switch, useToast } from '@/components/ui';
import { formatBytes, formatDateTime, formatRelative } from '@/lib/format';
import { downloadGet } from '@/components/export/download';

/**
 * Full account data archive (APP01-F023.3): available any time and offered before closing the
 * account (APP02-F036). Folder 06 (My Thoughts, Personal Summaries) is included by default.
 */
interface ArchiveView {
  id: string;
  status: 'queued' | 'building' | 'ready' | 'failed' | 'expired';
  includePrivate: boolean;
  bytes: number | null;
  createdAt: number;
  completedAt: number | null;
  expiresAt: number | null;
  manifest: { folders: { folder: string; files: number }[]; meetings: number; skipped: number } | null;
  job: { status: string; progress: number | null; stage: string | null; hint: string | null } | null;
}

const STATUS: Record<ArchiveView['status'], { label: string; tone: 'neutral' | 'progress' | 'success' | 'danger' }> = {
  queued: { label: 'Queued', tone: 'neutral' },
  building: { label: 'Building', tone: 'progress' },
  ready: { label: 'Ready', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  expired: { label: 'Expired', tone: 'neutral' },
};

export function ArchivePanel({ title = 'Download all my data', subtitle }: { title?: string; subtitle?: React.ReactNode }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [includePrivate, setIncludePrivate] = React.useState(true);
  const q = useQuery({
    queryKey: ['archives'],
    queryFn: () => api<{ archives: ArchiveView[] }>('/api/archive'),
    refetchInterval: (query) => (query.state.data?.archives.some((a) => a.status === 'queued' || a.status === 'building') ? 2000 : false),
  });
  useLive('job.updated', (d) => {
    if (d.kind === 'archive.build') void qc.invalidateQueries({ queryKey: ['archives'] });
  });
  const start = useMutation({
    mutationFn: () => post<{ archive: ArchiveView }>('/api/archive', { includePrivate }),
    onSuccess: () => {
      toast('Building your archive. You can keep using the app.', 'success');
      void qc.invalidateQueries({ queryKey: ['archives'] });
    },
    onError: (e: Error) => toast(e instanceof ApiClientError ? e.message : 'Could not start the archive', 'danger'),
  });
  const latest = q.data?.archives[0];
  const busy = latest && (latest.status === 'queued' || latest.status === 'building');

  return (
    <Card className="p-5" id="archive">
      <CardHeader
        className="px-0 pt-0"
        title={title}
        subtitle={subtitle ?? 'One ZIP with START-HERE.html, a manifest, an export report and 13 folders: account, recordings, transcripts, notes, MindNotes, Office Diary, Action Center, AI chats, dictionary and templates, bot and calendar, sharing, usage and billing, consent and privacy.'}
      />
      <div className="mt-4 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3 rounded-2xl bg-surface-2 p-3">
          <div>
            <div className="text-[14px] font-medium">Include My Thoughts and Personal Summaries</div>
            <p className="text-[12.5px] text-fg-2">On by default because this archive is only for you. It will contain private notes — store it safely.</p>
          </div>
          <Switch label="Include My Thoughts and Personal Summaries" checked={includePrivate} onChange={setIncludePrivate} disabled={!!busy} />
        </div>
        <p className="text-[12.5px] text-fg-2">Only your own content is included — not meetings other people shared with you. Voice profiles are listed with their consent records; voice fingerprints are never exported.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" icon={<Archive className="size-4" aria-hidden />} loading={start.isPending} disabled={!!busy} onClick={() => start.mutate()}>
            {busy ? 'Building…' : 'Create archive'}
          </Button>
        </div>
        {q.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : latest ? (
          <div className="rounded-2xl border border-divider p-3" aria-live="polite">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={STATUS[latest.status].tone}>{STATUS[latest.status].label}</Pill>
              <span className="text-[13px] text-fg-2">Requested {formatRelative(latest.createdAt)}</span>
              {latest.bytes ? <span className="text-[13px] text-fg-2">· {formatBytes(latest.bytes)}</span> : null}
            </div>
            {busy && (
              <div className="mt-3">
                <Progress value={latest.job?.progress ?? null} label="Archive progress" />
                <p className="mt-1 text-[12.5px] text-fg-2">{latest.job?.stage ?? 'Waiting to start'}</p>
              </div>
            )}
            {latest.status === 'ready' && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button variant="secondary" icon={<Download className="size-4" aria-hidden />} onClick={() => void downloadGet(`/api/archive/${latest.id}/download`)}>
                  Download ZIP
                </Button>
                {latest.expiresAt && <span className="text-[12.5px] text-fg-2">Available until {formatDateTime(latest.expiresAt)}</span>}
                {latest.manifest && <span className="text-[12.5px] text-fg-2">{latest.manifest.meetings} meeting(s)</span>}
              </div>
            )}
            {latest.status === 'failed' && <Banner className="mt-3" tone="danger" title="The archive could not be built">{latest.job?.hint ?? 'Please try again.'}</Banner>}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
