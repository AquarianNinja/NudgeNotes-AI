'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, ScanText, Trash2, Pencil, Check, X, Search, Loader2 } from 'lucide-react';
import { api, del, patch, ApiClientError } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Banner, Button, Card, ConfirmDialog, EmptyState, IconButton, Input, Pill, Skeleton, Textarea, useToast } from '@/components/ui';
import { recognizeText } from '@/client/audio/ocr';
import { TimelineStamp } from './shared';

/**
 * Photos tab (APP13-F001): photo moments pinned to the meeting timeline with text read on the
 * device. Text is searchable; it can be corrected here or read again on this device.
 */
interface PhotoMoment {
  id: string;
  tMs: number | null;
  label: string | null;
  ocrText: string | null;
  ocrStatus: 'pending' | 'done' | 'none';
  width: number | null;
  height: number | null;
  createdAt: number;
}

export function PhotoMoments({ meetingId }: { meetingId: string }) {
  const q = useQuery({
    queryKey: ['meeting', meetingId, 'photos'],
    queryFn: () => api<{ photos: PhotoMoment[] }>(`/api/meetings/${meetingId}/photos`),
    refetchInterval: (query) => (query.state.data?.photos.some((p) => p.ocrStatus === 'pending') ? 8_000 : false),
  });
  if (q.isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="aspect-[4/3] h-auto w-full" />
        ))}
      </div>
    );
  }
  if (q.isError) return <Banner tone="warning">Photos could not be loaded. Try again in a moment.</Banner>;
  const photos = q.data?.photos ?? [];
  if (!photos.length) {
    return (
      <EmptyState
        icon={<Camera className="size-5" aria-hidden />}
        title="No photo moments yet"
        description="While recording, choose Photo to snap a whiteboard or slide. It is pinned to that moment and its text becomes searchable."
      />
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-center gap-1.5 text-[13px] text-fg-2">
        <Search className="size-4" aria-hidden /> Text in these photos is included in search. Text is read on your device.
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((p) => (
          <PhotoCard key={p.id} meetingId={meetingId} photo={p} />
        ))}
      </ul>
    </div>
  );
}

function PhotoCard({ meetingId, photo }: { meetingId: string; photo: PhotoMoment }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = React.useState(false);
  const [label, setLabel] = React.useState(photo.label ?? '');
  const [text, setText] = React.useState(photo.ocrText ?? '');
  const [reading, setReading] = React.useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const src = `/api/meetings/${meetingId}/photos/${photo.id}/image`;
  const refresh = () => qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'photos'] });

  async function save(p: { label?: string | null; ocrText?: string | null }) {
    try {
      await patch(`/api/meetings/${meetingId}/photos/${photo.id}`, p);
      await refresh();
      return true;
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not save', 'danger');
      return false;
    }
  }

  async function readAgain() {
    setReading(0);
    try {
      const blob = await (await fetch(src, { credentials: 'same-origin' })).blob();
      const t = await recognizeText(blob, (p) => setReading(p));
      if (await save({ ocrText: t })) {
        setText(t);
        toast(t ? 'Text updated' : 'No readable text found');
      }
    } catch {
      toast('Text could not be read on this device.', 'danger');
    } finally {
      setReading(null);
    }
  }

  const title = photo.label || 'Photo moment';
  return (
    <li>
      <Card className="flex h-full flex-col overflow-hidden">
        <a href={src} target="_blank" rel="noopener noreferrer" className="block bg-surface-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={photo.ocrText ? `${title}: ${photo.ocrText.slice(0, 120)}` : title} loading="lazy" className="aspect-[4/3] w-full object-cover" />
        </a>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <div className="flex items-start justify-between gap-2">
            {editing ? (
              <form
                className="flex flex-1 items-center gap-1.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void save({ label: label.trim() || null, ocrText: text }).then((ok) => ok && setEditing(false));
                }}
              >
                <Input aria-label="Photo label" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={120} placeholder="Label" className="h-9" />
                <IconButton label="Save" size="sm" type="submit">
                  <Check className="size-4" />
                </IconButton>
                <IconButton
                  label="Cancel"
                  size="sm"
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setLabel(photo.label ?? '');
                    setText(photo.ocrText ?? '');
                  }}
                >
                  <X className="size-4" />
                </IconButton>
              </form>
            ) : (
              <div className="min-w-0">
                <div className="truncate text-[14.5px] font-medium">{title}</div>
                <div className="flex items-center gap-2 text-[12px] text-fg-2">
                  {photo.tMs != null ? <TimelineStamp ms={photo.tMs} /> : <span>{formatDateTime(photo.createdAt)}</span>}
                  {photo.ocrStatus === 'pending' && <Pill tone="progress">Reading text…</Pill>}
                  {photo.ocrStatus === 'none' && <Pill>No text found</Pill>}
                </div>
              </div>
            )}
            {!editing && (
              <div className="flex shrink-0">
                <IconButton label="Edit label and text" size="sm" variant="plain" onClick={() => setEditing(true)}>
                  <Pencil className="size-4" />
                </IconButton>
                <IconButton label="Delete photo" size="sm" variant="plain" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            )}
          </div>
          {editing ? (
            <Textarea aria-label="Recognised text" rows={5} value={text} onChange={(e) => setText(e.target.value)} maxLength={20_000} />
          ) : photo.ocrText ? (
            <div>
              <p className={expanded ? 'whitespace-pre-wrap text-[13.5px] text-fg' : 'line-clamp-4 whitespace-pre-wrap text-[13.5px] text-fg'}>{photo.ocrText}</p>
              {photo.ocrText.length > 160 && (
                <button type="button" className="mt-1 text-[12.5px] font-medium text-accent-fg" onClick={() => setExpanded((x) => !x)}>
                  {expanded ? 'Show less' : 'Show all text'}
                </button>
              )}
            </div>
          ) : null}
          <div className="mt-auto pt-1">
            <Button size="sm" variant="ghost" onClick={() => void readAgain()} disabled={reading !== null} icon={reading !== null ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ScanText className="size-4" aria-hidden />}>
              {reading !== null ? `Reading… ${Math.round(reading * 100)}%` : 'Read text again'}
            </Button>
          </div>
        </div>
      </Card>
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        tone="danger"
        title="Delete this photo?"
        description="The photo and its text are removed from this meeting and from search."
        confirmLabel="Delete"
        onConfirm={async () => {
          try {
            await del(`/api/meetings/${meetingId}/photos/${photo.id}`);
            setConfirmDelete(false);
            await refresh();
          } catch (err) {
            toast(err instanceof ApiClientError ? err.message : 'Could not delete', 'danger');
          }
        }}
      />
    </li>
  );
}
