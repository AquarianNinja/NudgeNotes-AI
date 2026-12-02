'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, Pencil, Trash2 } from 'lucide-react';
import { Banner, Button, Card, IconButton, Skeleton, Textarea, useToast } from '@/components/ui';
import { api, del, patch, post, ApiClientError } from '@/lib/api';
import { formatRelative } from '@/lib/format';
import type { RecipientNote } from '@/server/services/cs15-access/recipient-notes';

/**
 * Recipient's private notes on a shared meeting (APP07-F035.1). Stored in the recipient's own
 * personal-notes store; never visible to the owner or other recipients; removed if access is revoked.
 */
export function RecipientNotes({ shareId }: { shareId: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const key = ['shares', 'viewer', shareId, 'notes'];
  const q = useQuery({ queryKey: key, queryFn: () => api<{ notes: RecipientNote[] }>(`/api/viewer/${shareId}/notes`) });
  const [draft, setDraft] = React.useState('');
  const [editing, setEditing] = React.useState<{ id: string; body: string } | null>(null);
  const onError = (e: Error) => toast(e instanceof ApiClientError ? e.message : 'Could not save your note', 'danger');
  const create = useMutation({
    mutationFn: (body: string) => post(`/api/viewer/${shareId}/notes`, { body }),
    onSuccess: () => {
      setDraft('');
      void qc.invalidateQueries({ queryKey: key });
    },
    onError,
  });
  const update = useMutation({
    mutationFn: (n: { id: string; body: string }) => patch(`/api/viewer/${shareId}/notes/${n.id}`, { body: n.body }),
    onSuccess: () => {
      setEditing(null);
      void qc.invalidateQueries({ queryKey: key });
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (id: string) => del(`/api/viewer/${shareId}/notes/${id}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: key }),
    onError,
  });

  return (
    <Card as="aside" aria-labelledby="recipient-notes-title">
      <div className="px-5 pt-5">
        <h2 id="recipient-notes-title" className="text-[15px] font-semibold">
          My private notes
        </h2>
        <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-fg-2">
          <Lock className="size-3.5" aria-hidden /> Only you can see these. They are removed if your access ends.
        </p>
      </div>
      <div className="flex flex-col gap-3 p-5">
        {q.isLoading && <Skeleton className="h-16 w-full" />}
        {q.error && <Banner tone="danger">{q.error instanceof ApiClientError ? q.error.message : 'Your notes could not load.'}</Banner>}
        {q.data?.notes.map((n) =>
          editing?.id === n.id ? (
            <form
              key={n.id}
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                update.mutate(editing);
              }}
            >
              <Textarea aria-label="Edit note" rows={3} value={editing.body} onChange={(e) => setEditing({ id: n.id, body: e.target.value })} autoFocus />
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" variant="primary" loading={update.isPending} disabled={!editing.body.trim()}>
                  Save
                </Button>
              </div>
            </form>
          ) : (
            <div key={n.id} className="group flex items-start gap-2 rounded-2xl bg-surface-2 px-3 py-2.5">
              <p className="min-w-0 flex-1 whitespace-pre-wrap text-[14px]">{n.body}</p>
              <span className="sr-only">Edited {formatRelative(n.updatedAt)}</span>
              <IconButton label="Edit note" size="sm" variant="plain" onClick={() => setEditing({ id: n.id, body: n.body })}>
                <Pencil className="size-3.5" />
              </IconButton>
              <IconButton label="Delete note" size="sm" variant="plain" onClick={() => remove.mutate(n.id)}>
                <Trash2 className="size-3.5" />
              </IconButton>
            </div>
          ),
        )}
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) create.mutate(draft);
          }}
        >
          <Textarea aria-label="New private note" rows={3} placeholder="Write a private note…" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <Button type="submit" size="sm" variant="secondary" className="self-end" loading={create.isPending} disabled={!draft.trim()}>
            Add note
          </Button>
        </form>
      </div>
    </Card>
  );
}
