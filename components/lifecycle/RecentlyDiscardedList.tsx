'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Trash2, Undo2, ShieldAlert } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { Banner, Button, Card, ConfirmDialog, EmptyState, Skeleton, StatusBadge, Switch, useToast } from '@/components/ui';
import { formatBytes, formatDateTime, formatDuration, formatRelative } from '@/lib/format';
import { InventoryList, type InventoryItem } from './InventoryList';

/**
 * Recently Discarded (APP01-F060, F060.2): restore (returns private) or delete permanently with a
 * second, typed confirmation after a combined impact review. Bulk actions included.
 */
interface Row {
  id: string;
  title: string;
  startedAt: number | null;
  durationMs: number;
  state: string;
  discardedAt: number | null;
  purgeAfter: number | null;
  legalHold: boolean;
  mediaBytes: number;
  mediaFiles: number;
}

export function RecentlyDiscardedList() {
  const qc = useQueryClient();
  const toast = useToast();
  const list = useQuery({ queryKey: ['meetings', 'discarded'], queryFn: () => api<{ meetings: Row[]; retentionDays: number }>('/api/lifecycle/discarded'), refetchInterval: 15_000 });
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [deleting, setDeleting] = React.useState<string[] | null>(null);
  const [includeThoughts, setIncludeThoughts] = React.useState(false);
  const impact = useQuery({
    queryKey: ['meetings', 'discarded', 'impact', deleting, includeThoughts],
    queryFn: () => api<{ items: InventoryItem[]; legalHolds: number }>('/api/lifecycle/impact', { method: 'POST', json: { meetingIds: deleting, includeThoughts } }),
    enabled: !!deleting?.length,
  });

  const refresh = () => {
    setSelected(new Set());
    void qc.invalidateQueries({ queryKey: ['meetings'] });
  };
  const restore = useMutation({
    mutationFn: (ids: string[]) => post<{ done: number; failed: { id: string }[] }>('/api/lifecycle/bulk', { action: 'restore', meetingIds: ids }),
    onSuccess: (r) => {
      toast(`${r.done} meeting${r.done === 1 ? '' : 's'} restored. ${r.done === 1 ? 'It is' : 'They are'} private again.`, 'success');
      refresh();
    },
    onError: (e: Error) => toast(e instanceof ApiClientError ? e.message : 'Could not restore', 'danger'),
  });
  const remove = useMutation({
    mutationFn: (ids: string[]) => post<{ queued: number; restricted: number }>('/api/lifecycle/bulk', { action: 'delete', meetingIds: ids, includeThoughts, confirm: 'DELETE' }),
    onSuccess: (r) => {
      setDeleting(null);
      setIncludeThoughts(false);
      toast(r.restricted ? `${r.queued} queued for permanent deletion; ${r.restricted} restricted by a legal hold.` : `${r.queued} meeting${r.queued === 1 ? '' : 's'} queued for permanent deletion.`, 'success');
      refresh();
    },
    onError: (e: Error) => toast(e instanceof ApiClientError ? e.message : 'Could not delete', 'danger'),
  });

  if (list.isLoading) return <Skeleton className="h-40 w-full rounded-[20px]" />;
  if (list.error) return <Banner tone="danger" title="Could not load Recently Discarded">{(list.error as Error).message}</Banner>;
  const rows = list.data?.meetings ?? [];
  const days = list.data?.retentionDays ?? 7;
  if (!rows.length) {
    return (
      <EmptyState
        icon={<Trash2 className="size-5" aria-hidden />}
        title="Nothing in Recently Discarded"
        description={`Discarded meetings stay here for ${days} days, then they are deleted permanently. You can change this in Settings.`}
        action={<Link className="text-[13.5px] font-medium text-accent-fg underline" href="/settings/privacy">Privacy & data settings</Link>}
      />
    );
  }
  const toggle = (id: string) => setSelected((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });
  const all = selected.size === rows.length;
  const selectable = rows.filter((r) => r.state !== 'permanent_removal_pending');

  return (
    <div className="flex flex-col gap-4">
      <Banner tone="info">
        Meetings here are hidden from search, AI answers and the Action Center, and their shared links were revoked. Restoring brings a meeting back as private. After {days} days they are deleted permanently.
      </Banner>
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-divider bg-surface px-3 py-2" role="toolbar" aria-label="Bulk actions">
        <label className="inline-flex min-h-11 items-center gap-2 px-1 text-[13.5px]">
          <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={all} onChange={() => setSelected(all ? new Set() : new Set(selectable.map((r) => r.id)))} aria-label="Select all" />
          {selected.size ? `${selected.size} selected` : 'Select all'}
        </label>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={<Undo2 className="size-4" aria-hidden />} disabled={!selected.size} loading={restore.isPending} onClick={() => restore.mutate([...selected])}>
            Restore
          </Button>
          <Button size="sm" variant="danger" icon={<Trash2 className="size-4" aria-hidden />} disabled={!selected.size} onClick={() => setDeleting([...selected])}>
            Delete permanently
          </Button>
        </div>
      </div>
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.id}>
            <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-[var(--accent)]"
                checked={selected.has(r.id)}
                disabled={r.state === 'permanent_removal_pending'}
                onChange={() => toggle(r.id)}
                aria-label={`Select ${r.title}`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-[15px] font-semibold">{r.title}</span>
                  <StatusBadge machine="deletion" state={r.state} />
                  {r.legalHold && (
                    <span className="inline-flex items-center gap-1 text-[12px] text-warning">
                      <ShieldAlert className="size-3.5" aria-hidden /> Legal hold
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[12.5px] text-fg-2">
                  {formatDateTime(r.startedAt)}
                  {r.durationMs > 0 && ` · ${formatDuration(r.durationMs)}`}
                  {r.mediaFiles > 0 && ` · ${r.mediaFiles} file${r.mediaFiles === 1 ? '' : 's'}, ${formatBytes(r.mediaBytes)}`}
                  {r.discardedAt && ` · discarded ${formatRelative(r.discardedAt)}`}
                </p>
                {r.state === 'recently_discarded' && r.purgeAfter && <p className="mt-0.5 text-[12.5px] text-fg-2">Deleted permanently {formatRelative(r.purgeAfter)} ({formatDateTime(r.purgeAfter)}).</p>}
                {r.state === 'removal_restricted' && <p className="mt-0.5 text-[12.5px] text-warning">A legal hold applies, so it cannot be deleted yet.</p>}
                {r.state === 'permanent_removal_pending' && <p className="mt-0.5 text-[12.5px] text-fg-2">Being deleted permanently now.</p>}
              </div>
              {r.state !== 'permanent_removal_pending' && (
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" variant="secondary" icon={<RotateCcw className="size-4" aria-hidden />} onClick={() => restore.mutate([r.id])} disabled={restore.isPending}>
                    Restore
                  </Button>
                  <Button size="sm" variant="ghost" className="text-danger-fg" onClick={() => setDeleting([r.id])} aria-label={`Delete ${r.title} permanently`}>
                    Delete…
                  </Button>
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => {
          setDeleting(null);
          setIncludeThoughts(false);
        }}
        onConfirm={() => deleting && remove.mutate(deleting)}
        tone="danger"
        title={deleting && deleting.length > 1 ? `Delete ${deleting.length} meetings permanently?` : 'Delete permanently?'}
        description="This cannot be undone. Review what will be deleted first."
        confirmLabel="Delete permanently"
        requireText="DELETE"
        loading={remove.isPending}
      >
        <div className="mb-4 flex flex-col gap-3">
          {impact.isLoading ? <Skeleton className="h-32 w-full" /> : impact.data ? <InventoryList items={impact.data.items} compact={(deleting?.length ?? 0) > 1} /> : null}
          {impact.data?.legalHolds ? <Banner tone="warning">{impact.data.legalHolds} meeting(s) are under a legal hold and will be marked Removal Restricted instead.</Banner> : null}
          <div className="flex items-start justify-between gap-3 rounded-2xl bg-surface-2 p-3">
            <div>
              <div className="text-[14px] font-medium">Also delete my My Thoughts</div>
              <p className="text-[12.5px] text-fg-2">Off: they stay in your Office Diary, unlinked from the meeting.</p>
            </div>
            <Switch label="Also delete my My Thoughts" checked={includeThoughts} onChange={setIncludeThoughts} />
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
}
