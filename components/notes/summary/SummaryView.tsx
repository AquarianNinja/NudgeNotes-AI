'use client';

/**
 * Meeting Summary tab (CS-10): official AI notes with draft/published state, template picker + cost estimate,
 * generate / regenerate / section regenerate, non-destructive editing, versions (compare, merge, restore),
 * title suggestions and the owner-only Private Personal Summary.
 * APP01-F022, APP01-F039/.1/.2, APP07-F042, APP07-F043, APP07-F045, APP07-F048.
 */
import * as React from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, GitCompare, History, Pencil, Send, Sparkles } from 'lucide-react';
import { Banner, Button, Card, ConfirmDialog, EmptyState, Pill, Skeleton, useToast } from '@/components/ui';
import { api, post, ApiClientError } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { AiJobBanner, AiNotConfiguredBanner, LocalOnlyBanner } from '@/components/notes/AiStatus';
import type { NotesVersionMeta, NotesViewDTO } from '@/components/notes/types';
import { notesKey, ORIGIN_LABEL } from './labels';
import { GenerateControls } from './GenerateControls';
import { NotesDocument } from './NotesDocument';
import { EditNotes } from './EditNotes';
import { VersionsDialog } from './VersionsDialog';
import { TitleSuggestions } from './TitleSuggestions';
import { PersonalSummaryPanel } from './PersonalSummaryPanel';

const isActive = (s?: string) => s === 'pending' || s === 'running';

function VersionMetaLine({ meta }: { meta: NotesVersionMeta }) {
  return (
    <p className="text-[12.5px] text-fg-2">
      v{meta.versionNo} · {meta.label ?? ORIGIN_LABEL[meta.origin] ?? meta.origin}
      {meta.templateName ? ` · ${meta.templateName}` : ''} · {formatDateTime(meta.createdAt)} · {meta.createdByOwner ? 'edited by you' : 'written by AI'}
    </p>
  );
}

export function SummaryView({ meetingId }: { meetingId: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({
    queryKey: notesKey(meetingId),
    queryFn: () => api<NotesViewDTO>(`/api/meetings/${meetingId}/notes`),
    // Honest progress while a generation runs (APP01-F007.2); live events also refresh this key.
    refetchInterval: (query) => (isActive(query.state.data?.job?.status) ? 4000 : false),
  });
  const [editBase, setEditBase] = React.useState<NonNullable<NotesViewDTO['notes']>['current'] | null>(null);
  const [versionsOpen, setVersionsOpen] = React.useState(false);
  const [compareId, setCompareId] = React.useState<string | null>(null);
  const [publishOpen, setPublishOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const refresh = React.useCallback(() => {
    void qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
  }, [qc, meetingId]);

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-28 w-full rounded-[20px]" />
        <Skeleton className="h-64 w-full rounded-[20px]" />
      </div>
    );
  }
  if (q.isError || !q.data) {
    return (
      <Banner tone="danger" title="The notes could not be loaded" action={<Button size="sm" onClick={() => void q.refetch()}>Try again</Button>}>
        {q.error instanceof ApiClientError ? q.error.message : 'Check your connection and try again.'}
      </Banner>
    );
  }

  const view = q.data;
  const { meeting, notes, job } = view;
  const generating = isActive(job?.status);
  const disabledReason = meeting.localOnly
    ? 'Local Only meeting: cloud AI is off.'
    : !meeting.hasTranscript
      ? 'AI notes are written from the transcript once it is ready.'
      : !view.ai.available
        ? 'AI is not configured — add a key or upgrade.'
        : generating
          ? 'Notes are being generated…'
          : null;
  const current = notes?.current ?? null;

  async function publish() {
    if (!current) return;
    setBusy(true);
    try {
      await post(`/api/meetings/${meetingId}/notes/publish`, { versionId: current.meta.id });
      toast(`Published v${current.meta.versionNo}`, 'success');
      setPublishOpen(false);
      refresh();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not publish', 'danger');
    } finally {
      setBusy(false);
    }
  }

  async function switchToPending() {
    if (!notes?.pending) return;
    setBusy(true);
    try {
      await post(`/api/meetings/${meetingId}/notes/versions/${notes.pending.id}/use`, { expectedCurrentVersionId: notes.current.meta.id });
      toast(`Now showing v${notes.pending.versionNo}. Your edited version is kept in history.`, 'success');
      refresh();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not switch versions', 'danger');
      refresh();
    } finally {
      setBusy(false);
    }
  }

  const publishedNo = notes?.versions.find((v) => v.id === notes.publishedVersionId)?.versionNo;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <AiNotConfiguredBanner ai={view.ai} />
      {meeting.localOnly && <LocalOnlyBanner />}
      <AiJobBanner job={job} label={job?.sectionKey ? 'Section regeneration' : 'AI notes'} notesState onChanged={refresh} />
      <TitleSuggestions meetingId={meetingId} suggestions={view.titleSuggestions} onChanged={refresh} />

      <Card as="section" aria-labelledby="notes-controls-title" className="p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 id="notes-controls-title" className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-fg">
              AI notes
              {current &&
                (current.meta.isPublished ? (
                  <Pill tone="success">Published — recipients see this</Pill>
                ) : (
                  <Pill tone="warning">Draft — not visible to recipients</Pill>
                ))}
            </h2>
            {current ? (
              <>
                <VersionMetaLine meta={current.meta} />
                {!current.meta.isPublished && (
                  <p className="text-[12.5px] text-fg-2">{publishedNo ? `Recipients see v${publishedNo} until you publish this version.` : 'Nothing is published yet, so recipients see no notes.'}</p>
                )}
              </>
            ) : (
              <p className="text-[13px] text-fg-2">The transcript is kept separately and never changed by AI notes.</p>
            )}
          </div>
          {current && !editBase && (
            <div className="flex flex-wrap gap-2">
              {!current.meta.isPublished && (
                <Button variant="primary" size="sm" icon={<Send className="size-3.5" aria-hidden />} onClick={() => setPublishOpen(true)}>
                  Publish
                </Button>
              )}
              <Button variant="secondary" size="sm" icon={<Pencil className="size-3.5" aria-hidden />} onClick={() => setEditBase(current)} disabled={generating}>
                Edit
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<History className="size-3.5" aria-hidden />}
                onClick={() => {
                  setCompareId(null);
                  setVersionsOpen(true);
                }}
              >
                Versions ({notes!.versions.length})
              </Button>
            </div>
          )}
        </div>
        {!editBase && <GenerateControls view={view} onChanged={refresh} disabledReason={disabledReason} />}
      </Card>

      {notes?.pending && !editBase && (
        <Banner
          tone="info"
          title={`A regenerated version is ready (v${notes.pending.versionNo})`}
          action={
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                icon={<GitCompare className="size-3.5" aria-hidden />}
                onClick={() => {
                  setCompareId(notes.pending!.id);
                  setVersionsOpen(true);
                }}
              >
                Compare
              </Button>
              <Button size="sm" variant="primary" loading={busy} onClick={() => void switchToPending()}>
                Use it
              </Button>
            </div>
          }
        >
          Your edited version is kept and still shown. Compare them, merge sections, or switch.
        </Banner>
      )}

      <Card as="div" className="p-5 sm:p-6">
        {editBase ? (
          <EditNotes
            meetingId={meetingId}
            base={editBase}
            speakers={view.speakers}
            onCancel={() => setEditBase(null)}
            onSaved={() => {
              setEditBase(null);
              refresh();
            }}
            onReload={() => {
              setEditBase(null);
              refresh();
            }}
          />
        ) : current ? (
          <NotesDocument
            meetingId={meetingId}
            content={current.content}
            speakers={view.speakers}
            canRegenerate={!disabledReason}
            regeneratingSection={generating ? (job?.sectionKey ?? null) : null}
            onChanged={refresh}
          />
        ) : generating ? (
          <div className="flex flex-col gap-3" aria-hidden>
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="mt-4 h-5 w-1/4" />
            <Skeleton className="h-4 w-full" />
          </div>
        ) : !meeting.hasTranscript ? (
          <EmptyState
            icon={<FileText className="size-5" aria-hidden />}
            title="No transcript yet"
            description="AI notes are written from the transcript. Once transcription finishes, notes are generated automatically within your budget, or you can generate them here."
            action={
              <Link href={`/meetings/${meetingId}/transcript`} className="text-[14px] font-medium text-accent-fg underline underline-offset-2">
                Go to transcript
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon={<Sparkles className="size-5" aria-hidden />}
            title="No AI notes yet"
            description={view.ai.available && !meeting.localOnly ? 'Choose a template above, check the estimate, then generate.' : 'AI notes need cloud AI, which is not available for this meeting.'}
          />
        )}
      </Card>

      <PersonalSummaryPanel meetingId={meetingId} disabledReason={meeting.localOnly ? 'Local Only meeting: cloud AI is off.' : !meeting.hasTranscript ? 'Available once the transcript is ready.' : null} />

      {notes && versionsOpen && (
        <VersionsDialog
          open
          onClose={() => setVersionsOpen(false)}
          meetingId={meetingId}
          notes={notes}
          speakers={view.speakers}
          initialCompareId={compareId}
          onChanged={refresh}
        />
      )}
      <ConfirmDialog
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        onConfirm={() => void publish()}
        loading={busy}
        title={current ? `Publish v${current.meta.versionNo}?` : 'Publish'}
        description="People you have shared this meeting with will see this version. Your other versions stay private drafts."
        confirmLabel="Publish"
      />
    </div>
  );
}
