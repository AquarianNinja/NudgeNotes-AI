'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Undo2, Wand2 } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { formatClock, formatDateTime } from '@/lib/format';
import { Banner, Button, Card, CardHeader, EmptyState, Field, Pill, Select, Skeleton, useToast } from '@/components/ui';
import { CLEANUP_MODES } from '@/lib/text/cleanup-rules';
import { VocabularyIndicator } from './VocabularyIndicator';

/**
 * Text processing for one meeting (CS-09): clean-up mode override + before/after comparison and undo
 * (APP01-F034), replacement runs with correction history and undo (APP01-F031), reprocess after rule
 * changes (+ optional note regeneration), and the optional after-AI stage with preview (APP01-F031).
 * Embeddable by the transcript module.
 */
interface State {
  meetingId: string;
  title: string;
  transcriptVersionId: string | null;
  prefs: { mode: string; tone: string; overridden: boolean };
  notice: { needsModel: string[]; message: string | null };
  stages: { beforeAi: boolean; afterAi: boolean };
  lastPipeline: { status: string; errorCode: string | null; changes: number; at: number } | null;
  runs: { id: string; kind: string; stage: string | null; status: string; mode: string | null; changes: number; artifactKind: string; skipped: number; at: number; canUndo: boolean }[];
}

interface CleanupPreview {
  fromVersionId: string;
  changed: number;
  reverted: number;
  notice: { message: string | null };
  items: { segKey: string; startMs: number; before: string; after: string }[];
}

const RUN_LABEL: Record<string, string> = {
  replacement: 'Word replacements',
  cleanup: 'Clean-up',
  after_ai: 'Replacements in notes (after AI)',
  undo: 'Undo',
};

export function MeetingTextPanel({ meetingId }: { meetingId: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const key = ['meeting', meetingId, 'text'];
  const q = useQuery({ queryKey: key, queryFn: () => api<State>(`/api/text/meetings/${meetingId}`) });
  const [modeChoice, setMode] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<CleanupPreview | null>(null);
  const [openRun, setOpenRun] = React.useState<string | null>(null);
  const mode = modeChoice ?? q.data?.prefs.mode ?? "standard";
  const refresh = () => qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
  const err = (e: Error) => toast(e instanceof ApiClientError ? e.message : 'Something went wrong', 'danger');

  const savePrefs = useMutation({
    mutationFn: (m: string | null) => api(`/api/text/meetings/${meetingId}`, { method: 'PUT', json: m ? { mode: m } : null }),
    onSuccess: refresh,
    onError: err,
  });
  const cleanup = useMutation({
    mutationFn: (apply: boolean) => post<CleanupPreview & { versionId?: string | null; changed: number }>(`/api/text/meetings/${meetingId}/cleanup`, { mode, apply }),
    onSuccess: (d, apply) => {
      if (apply) {
        setPreview(null);
        refresh();
        toast(d.versionId ? `Cleaned ${d.changed} line${d.changed === 1 ? '' : 's'} — saved as a new version` : 'Nothing to clean up', 'success');
      } else setPreview(d);
    },
    onError: err,
  });
  const undo = useMutation({
    mutationFn: (runId: string) => post(`/api/text/meetings/${meetingId}/runs/${runId}`, { action: 'undo' }),
    onSuccess: () => {
      refresh();
      toast('Undone — the earlier text is back as a new version', 'success');
    },
    onError: err,
  });
  const reprocess = useMutation({
    mutationFn: (regenerateNotes: boolean) => post<{ changes: number; timedOut: string[] }>(`/api/text/meetings/${meetingId}/reprocess`, { regenerateNotes }),
    onSuccess: (d, regen) => {
      refresh();
      toast(d.changes ? `${d.changes} replacement${d.changes === 1 ? '' : 's'} applied${regen ? '; notes will be regenerated' : ''}` : regen ? 'No new replacements; notes will be regenerated' : 'Your rules made no further changes');
    },
    onError: err,
  });

  if (q.isLoading) return <Skeleton className="h-64 w-full" />;
  if (!q.data) return <Banner tone="danger">This meeting could not be loaded.</Banner>;
  const d = q.data;
  if (!d.transcriptVersionId) return <EmptyState title="No transcript yet" description="Replacements and clean-up run after the meeting is transcribed." />;
  return (
    <div className="flex flex-col gap-5">
      {d.lastPipeline?.status === 'failed' && (
        <Banner tone="warning" title="Replacements could not be applied automatically">
          The transcript was used as transcribed so processing could continue. Use “Reprocess with my rules” to try again.
        </Banner>
      )}

      <Card>
        <CardHeader title="Clean-up" subtitle="Rule-based, on this account only — no cloud AI. The original is always kept." />
        <div className="flex flex-col gap-4 px-5 pb-5 pt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="sm:w-60">
              <Field label="Mode for this meeting" htmlFor="meeting-cleanup-mode" hint={d.prefs.overridden ? 'Overrides your default.' : 'Your default from Dictionary → Clean-up.'}>
                <Select
                  id="meeting-cleanup-mode"
                  value={mode}
                  onChange={(e) => {
                    setMode(e.target.value);
                    setPreview(null);
                    savePrefs.mutate(e.target.value);
                  }}
                >
                  {CLEANUP_MODES.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => cleanup.mutate(false)} loading={cleanup.isPending && cleanup.variables === false} disabled={mode === 'verbatim'}>
                Compare before / after
              </Button>
              {d.prefs.overridden && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setMode(null);
                    setPreview(null);
                    savePrefs.mutate(null);
                  }}
                >
                  Use my default
                </Button>
              )}
            </div>
          </div>
          {mode === 'verbatim' && <p className="text-[13px] text-fg-2">Verbatim keeps the transcript exactly as transcribed. To return to it, undo a clean-up below or restore a version.</p>}
          {d.notice.message && <Banner tone="info">{d.notice.message}</Banner>}
          {preview && (
            <div className="flex flex-col gap-3">
              <div className="text-[13.5px]">
                {preview.changed} line{preview.changed === 1 ? '' : 's'} would change{preview.reverted ? ` · ${preview.reverted} left as transcribed to protect figures, dates or negations` : ''}.
              </div>
              {preview.items.length > 0 && (
                <ul className="max-h-96 divide-y divide-divider overflow-y-auto rounded-2xl border border-divider">
                  {preview.items.map((it) => (
                    <li key={it.segKey} className="grid gap-2 px-4 py-3 text-[13.5px] sm:grid-cols-[4rem_1fr_1fr]">
                      <span className="tabular text-fg-3">{formatClock(it.startMs)}</span>
                      <div>
                        <span className="sr-only">Before: </span>
                        <span className="text-fg-2">{it.before}</span>
                      </div>
                      <div>
                        <span className="sr-only">After: </span>
                        {it.after}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex gap-2">
                <Button variant="primary" icon={<Wand2 className="size-4" />} onClick={() => cleanup.mutate(true)} loading={cleanup.isPending && cleanup.variables === true} disabled={!preview.changed}>
                  Apply clean-up
                </Button>
                <Button variant="ghost" onClick={() => setPreview(null)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Word replacements"
          subtitle={d.stages.beforeAi ? 'Applied automatically after transcription, before AI.' : 'The before-AI stage is switched off in Dictionary → Replacements.'}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button size="sm" icon={<RefreshCw className="size-4" />} onClick={() => reprocess.mutate(false)} loading={reprocess.isPending && reprocess.variables === false}>
                Reprocess with my rules
              </Button>
              <Button size="sm" variant="ghost" onClick={() => reprocess.mutate(true)} loading={reprocess.isPending && reprocess.variables === true}>
                …and regenerate notes
              </Button>
            </div>
          }
        />
        <div className="px-5 pb-5 pt-4">
          <VocabularyIndicator meetingId={meetingId} />
          <h3 className="label-caps mb-2 mt-5">History</h3>
          {!d.runs.length ? (
            <p className="text-[13px] text-fg-2">No replacements or clean-ups for this meeting yet.</p>
          ) : (
            <ol className="divide-y divide-divider rounded-2xl border border-divider">
              {d.runs.map((r) => (
                <li key={r.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 text-[13.5px]">
                      <span className="font-medium">{RUN_LABEL[r.kind] ?? r.kind}</span>
                      {r.mode && <span className="text-fg-2"> · {r.mode}</span>}
                      <span className="text-fg-2">
                        {' '}
                        · {r.changes} change{r.changes === 1 ? '' : 's'} · {formatDateTime(r.at)}
                      </span>
                      {r.status === 'undone' && (
                        <Pill className="ml-2" tone="neutral">
                          Undone
                        </Pill>
                      )}
                      {r.skipped > 0 && (
                        <Pill className="ml-2" tone="warning">
                          {r.skipped} skipped
                        </Pill>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {(r.kind === 'replacement' || r.kind === 'after_ai') && (
                        <Button size="sm" variant="ghost" aria-expanded={openRun === r.id} onClick={() => setOpenRun((o) => (o === r.id ? null : r.id))}>
                          {openRun === r.id ? 'Hide changes' : 'Show changes'}
                        </Button>
                      )}
                      {r.canUndo && (
                        <Button size="sm" icon={<Undo2 className="size-4" />} onClick={() => undo.mutate(r.id)} loading={undo.isPending && undo.variables === r.id}>
                          Undo
                        </Button>
                      )}
                    </div>
                  </div>
                  {openRun === r.id && <RunCorrections meetingId={meetingId} runId={r.id} />}
                </li>
              ))}
            </ol>
          )}
        </div>
      </Card>

      {d.stages.afterAi && <AfterAiCard meetingId={meetingId} />}
    </div>
  );
}

function RunCorrections({ meetingId, runId }: { meetingId: string; runId: string }) {
  const q = useQuery({
    queryKey: ['meeting', meetingId, 'text', 'run', runId],
    queryFn: () => api<{ corrections: { id: string; segKey: string | null; location: string | null; before: string; after: string }[] }>(`/api/text/meetings/${meetingId}/runs/${runId}`),
  });
  if (q.isLoading) return <Skeleton className="mt-2 h-10 w-full" />;
  return (
    <ul className="mt-2 flex flex-col gap-1 text-[13px]">
      {(q.data?.corrections ?? []).map((c) => (
        <li key={c.id} className="rounded-xl bg-surface-2 px-3 py-1.5">
          <span className="text-fg-2 line-through decoration-fg-3">{c.before}</span> → <span className="font-medium">{c.after}</span>
        </li>
      ))}
    </ul>
  );
}

function AfterAiCard({ meetingId }: { meetingId: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({
    queryKey: ['meeting', meetingId, 'text', 'after-ai'],
    queryFn: () =>
      api<{ available: boolean; reason?: string; notesVersionId?: string; ruleCount?: number; changes?: { location: string; before: string; after: string }[]; timedOut?: string[] }>(`/api/text/meetings/${meetingId}/after-ai`),
  });
  const apply = useMutation({
    mutationFn: () => post<{ versionId: string | null; changes: number }>(`/api/text/meetings/${meetingId}/after-ai`, { notesVersionId: q.data?.notesVersionId }),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
      toast(d.versionId ? `Applied ${d.changes} change${d.changes === 1 ? '' : 's'} as a new draft of the notes` : 'Nothing to change', 'success');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  return (
    <Card>
      <CardHeader title="Replacements in the AI notes" subtitle="Optional after-AI stage. Creates a draft notes version; people you share with keep seeing the published version." />
      <div className="px-5 pb-5 pt-4">
        {q.isLoading ? (
          <Skeleton className="h-12 w-full" />
        ) : !q.data?.available ? (
          <p className="text-[13px] text-fg-2">This meeting has no AI notes yet.</p>
        ) : !q.data.changes?.length ? (
          <p className="text-[13px] text-fg-2">{q.data.ruleCount ? 'Your after-AI rules would not change these notes.' : 'You have no rules set to run after AI.'}</p>
        ) : (
          <>
            <ul className="mb-3 flex max-h-72 flex-col gap-1 overflow-y-auto text-[13px]">
              {q.data.changes.map((c, i) => (
                <li key={i} className="rounded-xl bg-surface-2 px-3 py-1.5">
                  <span className="text-fg-2 line-through decoration-fg-3">{c.before}</span> → <span className="font-medium">{c.after}</span>
                </li>
              ))}
            </ul>
            <Button variant="primary" onClick={() => apply.mutate()} loading={apply.isPending}>
              Apply to notes
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}
