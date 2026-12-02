'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Pencil, Play, Trash2 } from 'lucide-react';
import { api, del, patch, ApiClientError } from '@/lib/api';
import { formatClock, formatDateTime } from '@/lib/format';
import { Banner, Button, Card, Dialog, EmptyState, Field, IconButton, Input, Skeleton, Textarea, useToast } from '@/components/ui';

interface Passage {
  id: string;
  meetingId: string | null;
  meetingTitle: string | null;
  tMs: number | null;
  label: string | null;
  note: string | null;
  text: string;
  createdAt: number;
  href: string | null;
}

/** Saved passages (APP07-F047): excerpts you kept from search, owner-only. Distinct from Bookmarks and Pins. */
export function SavedPassages({ meetingId }: { meetingId?: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = React.useState<Passage | null>(null);
  const key = ['passages', meetingId ?? 'all'];
  const q = useQuery({ queryKey: key, queryFn: () => api<{ passages: Passage[] }>(`/api/passages${meetingId ? `?meetingId=${meetingId}` : ''}`) });
  const remove = useMutation({
    mutationFn: (id: string) => del(`/api/passages/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['passages'] });
      toast('Passage removed');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });

  if (q.isLoading) return <Skeleton className="h-32 w-full" />;
  if (q.isError) return <Banner tone="danger" title="Saved passages couldn't load">{(q.error as Error).message}</Banner>;
  const items = q.data!.passages;
  if (!items.length)
    return (
      <EmptyState
        icon={<Bookmark className="size-5" />}
        title="No saved passages yet"
        description="In search results, use the bookmark button on a transcript line to keep it here. Only you can see saved passages."
      />
    );
  return (
    <>
      <ul className="flex flex-col gap-3">
        {items.map((p) => (
          <li key={p.id}>
            <Card className="flex items-start gap-3 px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 text-[12.5px] text-fg-2">
                  {p.meetingTitle && p.meetingId && (
                    <Link href={`/meetings/${p.meetingId}`} className="font-medium text-fg hover:underline">
                      {p.meetingTitle}
                    </Link>
                  )}
                  <span>· Saved {formatDateTime(p.createdAt, { dateStyle: 'medium' })}</span>
                </div>
                {p.label && <div className="mt-1 text-[14px] font-medium">{p.label}</div>}
                <blockquote className="mt-1 border-l-2 border-divider-strong pl-3 text-[14px] text-fg">{p.text}</blockquote>
                {p.note && <p className="mt-1.5 text-[13px] text-fg-2">{p.note}</p>}
                {p.href && (
                  <Link href={p.href} className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-accent-fg hover:underline">
                    <Play className="size-3.5" aria-hidden /> Play{p.tMs != null ? ` from ${formatClock(p.tMs)}` : ''}
                  </Link>
                )}
              </div>
              <div className="flex shrink-0 gap-1">
                <IconButton label="Edit label and note" size="sm" variant="plain" onClick={() => setEditing(p)}>
                  <Pencil className="size-4" />
                </IconButton>
                <IconButton label="Remove passage" size="sm" variant="plain" onClick={() => remove.mutate(p.id)} disabled={remove.isPending}>
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      {editing && <EditPassage passage={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function EditPassage({ passage, onClose }: { passage: Passage; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [label, setLabel] = React.useState(passage.label ?? '');
  const [note, setNote] = React.useState(passage.note ?? '');
  const [busy, setBusy] = React.useState(false);
  async function save() {
    setBusy(true);
    try {
      await patch(`/api/passages/${passage.id}`, { label: label || null, note: note || null });
      qc.invalidateQueries({ queryKey: ['passages'] });
      onClose();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not save', 'danger');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Edit saved passage"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} loading={busy}>
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Label" htmlFor="passage-label">
          <Input id="passage-label" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={120} />
        </Field>
        <Field label="Your note" hint="Only you can see this." htmlFor="passage-note">
          <Textarea id="passage-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} />
        </Field>
      </div>
    </Dialog>
  );
}
