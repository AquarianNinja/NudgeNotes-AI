'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Scissors } from 'lucide-react';
import { api, patch, post } from '@/lib/api';
import { formatClock } from '@/lib/format';
import { Button, Dialog, EmptyState, Field, Input, Skeleton, useToast } from '@/components/ui';
import type { SpeakerDto } from './speaker-ui';

interface Line {
  id: string;
  segKey: string;
  startMs: number;
  endMs: number;
  text: string;
}

/**
 * One speaker's lines: rename a single line (APP01-F017.1 "this line only") or move selected lines
 * to a new speaker (APP07-F006 split). Both create tracked transcript versions.
 */
export function SpeakerLinesDialog({ meetingId, speaker, open, onClose }: { meetingId: string; speaker: SpeakerDto | null; open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({
    queryKey: ['meeting', meetingId, 'speakers', speaker?.id, 'lines'],
    queryFn: () => api<{ transcriptVersionId: string; lines: Line[] }>(`/api/meetings/${meetingId}/speakers/${speaker!.id}`),
    enabled: open && !!speaker,
  });
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [editing, setEditing] = React.useState<string | null>(null);
  const [lineName, setLineName] = React.useState('');
  // State resets because the parent keys this dialog by speaker id.
  const [splitName, setSplitName] = React.useState('');

  const done = (msg: string) => {
    qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
    toast(msg, 'success');
  };
  const lineRename = useMutation({
    mutationFn: (v: { segmentId: string; label: string }) => patch(`/api/meetings/${meetingId}/speakers/lines/${v.segmentId}`, { label: v.label, expectedVersionId: q.data?.transcriptVersionId }),
    onSuccess: () => {
      setEditing(null);
      done('This line now has a different speaker. Saved as a new transcript version.');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  const split = useMutation({
    mutationFn: () => post(`/api/meetings/${meetingId}/speakers/split`, { speakerId: speaker!.id, segmentIds: [...selected], label: splitName.trim() || null }),
    onSuccess: () => {
      setSelected(new Set());
      done('Selected lines moved to a new speaker.');
      onClose();
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });

  const lines = q.data?.lines ?? [];
  const allSelected = lines.length > 0 && selected.size === lines.length;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={speaker ? `Lines from ${speaker.label}` : 'Lines'}
      description="Select lines that were actually someone else to split them into a new speaker, or rename just one line."
      footer={
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="sm:w-64">
            <Field label="Name for the new speaker (optional)" htmlFor="split-name">
              <Input id="split-name" value={splitName} maxLength={60} onChange={(e) => setSplitName(e.target.value)} placeholder="Leave empty for Speaker N" />
            </Field>
          </div>
          <Button variant="primary" icon={<Scissors className="size-4" />} disabled={!selected.size || allSelected} loading={split.isPending} onClick={() => split.mutate()}>
            Move {selected.size || ''} line{selected.size === 1 ? '' : 's'} to a new speaker
          </Button>
        </div>
      }
    >
      {q.isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : !lines.length ? (
        <EmptyState title="No lines" description="This speaker has no lines in the latest transcript." />
      ) : (
        <>
          {allSelected && <p className="mb-2 text-[12.5px] text-warning">Leave at least one line selected out. To rename every line, rename the speaker instead.</p>}
          <ul className="divide-y divide-divider">
            {lines.map((l) => {
              const checkId = `line-${l.id}`;
              return (
                <li key={l.id} className="flex flex-col gap-2 py-3">
                  <div className="flex items-start gap-3">
                    <input
                      id={checkId}
                      type="checkbox"
                      className="mt-1 size-5 shrink-0 accent-[var(--accent)]"
                      checked={selected.has(l.id)}
                      onChange={(e) =>
                        setSelected((s) => {
                          const n = new Set(s);
                          if (e.target.checked) n.add(l.id);
                          else n.delete(l.id);
                          return n;
                        })
                      }
                    />
                    <label htmlFor={checkId} className="min-w-0 flex-1 text-[14px]">
                      <span className="tabular mr-2 text-[12.5px] text-fg-3">{formatClock(l.startMs)}</span>
                      {l.text}
                    </label>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Pencil className="size-3.5" />}
                      onClick={() => {
                        setEditing(l.id);
                        setLineName('');
                      }}
                      aria-label={`Rename the speaker of the line at ${formatClock(l.startMs)} only`}
                    >
                      This line only
                    </Button>
                  </div>
                  {editing === l.id && (
                    <form
                      className="ml-8 flex flex-col gap-2 sm:flex-row sm:items-end"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (lineName.trim()) lineRename.mutate({ segmentId: l.id, label: lineName });
                      }}
                    >
                      <div className="flex-1">
                        <Field label="Who said this line?" htmlFor={`ln-${l.id}`} hint="Uses an existing speaker with this name, or creates a new one.">
                          <Input id={`ln-${l.id}`} value={lineName} maxLength={60} autoFocus onChange={(e) => setLineName(e.target.value)} />
                        </Field>
                      </div>
                      <div className="flex gap-2">
                        <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                          Cancel
                        </Button>
                        <Button type="submit" variant="primary" loading={lineRename.isPending} disabled={!lineName.trim()}>
                          Save
                        </Button>
                      </div>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Dialog>
  );
}
