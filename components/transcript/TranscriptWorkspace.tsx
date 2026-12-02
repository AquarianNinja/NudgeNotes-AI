'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Columns2, FileText, PencilLine, RefreshCw, Save, X } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { useLive } from '@/client/live';
import { Banner, Button, ButtonLink, Card, EmptyState, Pill, Progress, Skeleton, useToast } from '@/components/ui';
import { AudioPlayer, type AudioPlayerHandle } from '@/components/audio/AudioPlayer';
import { engineLabel, isOnDevice } from '@/client/transcription/engines';
import { formatDuration } from '@/lib/format';
import { SegmentList } from './SegmentList';
import { VersionPicker, versionName } from './VersionPicker';
import { CompareView } from './CompareView';
import { RetranscribeDialog } from './RetranscribeDialog';
import { DeviceTranscribeCard } from './DeviceTranscribeCard';
import { InMeetingSearch } from '@/components/search/InMeetingSearch';
import { IdentityWarning } from '@/components/speakers/IdentityWarning';
import type { TranscriptsList, VersionDetail } from './types';

/**
 * Transcript tab (APP01-F021 editor, APP01-F008 versions, APP01-F020 channels, APP01-F002 on-device run).
 * - Version picker + compare; "Use this version".
 * - Inline edit → tracked 'edit' version via expectedCurrentVersionId (409 → "changed elsewhere", nothing lost).
 * - Speaker labels/colours from the speaker map; timestamps jump the audio player.
 * - Honest processing states from the latest transcription job (waiting for a key, approval, progress).
 */
export function TranscriptWorkspace({ meetingId, openRetranscribe, initialMs }: { meetingId: string; openRetranscribe?: boolean; initialMs?: number | null }) {
  const qc = useQueryClient();
  const toast = useToast();
  const player = React.useRef<AudioPlayerHandle>(null);
  const list = useQuery({ queryKey: ['meeting', meetingId, 'transcripts'], queryFn: () => api<TranscriptsList>(`/api/meetings/${meetingId}/transcripts`) });
  const [selected, setSelected] = React.useState<string | null>(null);
  const [compareWith, setCompareWith] = React.useState<string | null>(null);
  const [comparing, setComparing] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [drafts, setDrafts] = React.useState<Map<string, string>>(new Map());
  const [conflict, setConflict] = React.useState(false);
  const [newer, setNewer] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [retranscribe, setRetranscribe] = React.useState(!!openRetranscribe);
  const [deviceEngine, setDeviceEngine] = React.useState<string | null>(null);
  const [currentMs, setCurrentMs] = React.useState(initialMs ?? 0);
  const [focusMs, setFocusMs] = React.useState<number | null>(initialMs ?? null);
  const [playing, setPlaying] = React.useState(false);

  const data = list.data;
  const versionId = selected ?? data?.currentVersionId ?? null;
  const detail = useQuery({
    queryKey: ['meeting', meetingId, 'transcript', versionId],
    queryFn: () => api<VersionDetail>(`/api/meetings/${meetingId}/transcripts/${versionId}`),
    enabled: !!versionId,
    staleTime: Infinity, // versions are immutable; speaker labels refresh via the list query
  });
  // Compare target: the user's pick, or the newest other version.
  const compareTarget = compareWith && compareWith !== versionId ? compareWith : (data?.versions.find((v) => v.id !== versionId)?.id ?? null);
  const other = useQuery({
    queryKey: ['meeting', meetingId, 'transcript', compareTarget],
    queryFn: () => api<VersionDetail>(`/api/meetings/${meetingId}/transcripts/${compareTarget}`),
    enabled: comparing && !!compareTarget,
    staleTime: Infinity,
  });

  const dirty = [...drafts.entries()].some(([k, v]) => detail.data?.segments.find((s) => s.segKey === k)?.text !== v);

  // Live updates: a new version while editing never replaces the editor; we offer to switch instead.
  useLive('artifact.updated', (d) => {
    if (d.meetingId !== meetingId || d.kind !== 'transcript') return;
    if (editing && dirty) setNewer(true);
  });

  React.useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // Deep link: once the transcript and player exist, cue the audio (without playing) at ?t=.
  const segmentsLoaded = !!detail.data?.segments.length;
  React.useEffect(() => {
    if (focusMs == null || !segmentsLoaded) return;
    player.current?.seek(focusMs, false);
  }, [focusMs, segmentsLoaded]);

  const speakers = { ...(data?.speakers ?? {}), ...(detail.data?.speakers ?? {}) };
  const channels = new Map((data?.channels ?? []).map((c) => [c.id, c.label]));
  const versions = data?.versions ?? [];
  const current = versions.find((v) => v.id === versionId);
  const job = data?.job;
  const jobActive = !!job && ['pending', 'running', 'waiting', 'paused'].includes(job.status);
  const awaitingDevice = data?.meeting.status === 'awaiting_device_transcription';
  const showDevice = !!deviceEngine || (awaitingDevice && !versions.length);

  async function saveEdits() {
    if (!detail.data || !versionId) return;
    const edits = [...drafts.entries()].filter(([k, v]) => detail.data!.segments.find((s) => s.segKey === k)?.text !== v).map(([segKey, text]) => ({ segKey, text }));
    if (!edits.length) {
      setEditing(false);
      return;
    }
    if (edits.some((e) => !e.text.trim())) {
      toast('A line cannot be empty. Keep at least one word.', 'danger');
      return;
    }
    setSaving(true);
    try {
      const res = await post<{ versionId: string; versionNo: number; changed: number }>(`/api/meetings/${meetingId}/transcripts/edit`, {
        baseVersionId: versionId,
        expectedCurrentVersionId: data?.currentVersionId ?? null,
        edits,
      });
      toast(`Saved as v${res.versionNo}. Earlier versions are kept.`, 'success');
      setDrafts(new Map());
      setEditing(false);
      setConflict(false);
      setNewer(false);
      setSelected(res.versionId);
      await qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'transcripts'] });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) setConflict(true);
      else toast(err instanceof ApiClientError ? err.message : 'Could not save your edits', 'danger');
    } finally {
      setSaving(false);
    }
  }

  async function makeCurrent(id: string) {
    try {
      await post(`/api/meetings/${meetingId}/transcripts/current`, { versionId: id });
      toast('This version is now the working transcript.');
      await qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'transcripts'] });
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not switch versions', 'danger');
    }
  }

  async function approvePartial() {
    try {
      await post(`/api/meetings/${meetingId}/transcripts/approve-partial`);
      toast('Approved. The transcript will be saved with the gaps marked.');
      await qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'transcripts'] });
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not approve', 'danger');
    }
  }

  if (list.isLoading) {
    return (
      <div className="flex flex-col gap-3" aria-busy>
        <Skeleton className="h-16 rounded-[20px]" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-6 w-2/3" />
      </div>
    );
  }
  if (list.isError || !data) return <Banner tone="danger" title="The transcript could not be loaded">Check your connection and try again.</Banner>;

  return (
    <div className="flex flex-col gap-5">
      {data.playback && (
        <Card className="sticky top-2 z-10 px-4 py-3 shadow-[var(--shadow-soft)]">
          <AudioPlayer
            ref={player}
            assetId={data.playback.assetId}
            durationMs={data.playback.durationMs ?? data.meeting.durationMs}
            label="meeting audio"
            onTime={setCurrentMs}
            onPlayingChange={setPlaying}
            compact
          />
        </Card>
      )}

      <JobBanner job={job ?? null} onApprove={approvePartial} />

      {showDevice && (
        <DeviceTranscribeCard
          meetingId={meetingId}
          language={data.meeting.language}
          initialEngine={deviceEngine ?? data.meeting.transcriptionEngine}
          onDismiss={deviceEngine ? () => setDeviceEngine(null) : undefined}
          onSaved={(id) => {
            setDeviceEngine(null);
            setSelected(id);
            void qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'transcripts'] });
          }}
        />
      )}

      {!versions.length ? (
        !showDevice &&
        !jobActive && (
          <EmptyState
            icon={<FileText className="size-5" />}
            title="No transcript yet"
            description={
              data.meeting.durationMs > 0
                ? 'Choose an engine to transcribe this meeting — on this device or in the cloud.'
                : 'The transcript appears here once the recording is saved or the import has been converted.'
            }
            action={
              data.meeting.durationMs > 0 ? (
                <Button variant="primary" icon={<RefreshCw className="size-4" />} onClick={() => setRetranscribe(true)}>
                  Transcribe…
                </Button>
              ) : undefined
            }
          />
        )
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 sm:w-80">
                <VersionPicker
                  id="transcript-version"
                  label="Version"
                  versions={versions}
                  value={versionId}
                  onChange={(id) => {
                    if (dirty && !window.confirm('Discard your unsaved edits?')) return;
                    setDrafts(new Map());
                    setEditing(false);
                    setSelected(id);
                  }}
                />
              </div>
              {comparing && (
                <div className="min-w-0 sm:w-80">
                  <VersionPicker id="transcript-compare" label="Compare with" versions={versions} value={compareTarget} exclude={versionId} onChange={setCompareWith} />
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {current && !current.isCurrent && !editing && (
                <Button size="sm" variant="secondary" onClick={() => void makeCurrent(current.id)}>
                  Use this version
                </Button>
              )}
              {!editing && versions.length > 1 && (
                <Button size="sm" variant={comparing ? 'primary' : 'secondary'} icon={<Columns2 className="size-4" />} aria-pressed={comparing} onClick={() => setComparing((c) => !c)}>
                  Compare
                </Button>
              )}
              {!comparing &&
                (editing ? (
                  <>
                    <Button size="sm" variant="ghost" icon={<X className="size-4" />} onClick={() => {
                      if (dirty && !window.confirm('Discard your unsaved edits?')) return;
                      setDrafts(new Map());
                      setEditing(false);
                    }}>
                      Cancel
                    </Button>
                    <Button size="sm" variant="primary" icon={<Save className="size-4" />} loading={saving} disabled={!dirty} onClick={() => void saveEdits()}>
                      Save as new version
                    </Button>
                  </>
                ) : (
                  <Button size="sm" variant="secondary" icon={<PencilLine className="size-4" />} onClick={() => setEditing(true)} disabled={!detail.data?.segments.length}>
                    Edit
                  </Button>
                ))}
              {!editing && (
                <Button size="sm" variant="secondary" icon={<RefreshCw className="size-4" />} onClick={() => setRetranscribe(true)}>
                  Re-transcribe with…
                </Button>
              )}
            </div>
          </div>

          <IdentityWarning meetingId={meetingId} variant="notice" />
          {!editing && !comparing && <InMeetingSearch meetingId={meetingId} />}

          {current && (
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-fg-2">
              <Pill tone={current.isCurrent ? 'success' : 'neutral'}>{current.isCurrent ? 'Working transcript' : 'Older version'}</Pill>
              <span>{current.engine ? engineLabel(current.engine) : versionName(current)}</span>
              {detail.data?.content && <span>· {detail.data.content.segmentCount} lines</span>}
              {detail.data?.content?.durationMs ? <span>· {formatDuration(detail.data.content.durationMs)}</span> : null}
              {current.engine && isOnDevice(current.engine) && <Pill>On this device</Pill>}
              <Link href={`/dictionary/meetings/${meetingId}`} className="ml-auto text-[13px] font-medium text-accent-fg underline-offset-2 hover:underline">
                Word replacements &amp; clean-up
              </Link>
            </div>
          )}
          {detail.data?.content?.notes?.map((n) => (
            <p key={n} className="-mt-3 text-[12.5px] text-fg-3">
              {n}
            </p>
          ))}

          {editing && (
            <Banner tone="info" title="Editing">
              Changes are saved as a new version — the original stays available in the version list. Corrected words help your dictionary learn.
            </Banner>
          )}
          {conflict && (
            <Banner
              tone="warning"
              title="This transcript changed elsewhere"
              action={
                <Button size="sm" onClick={() => {
                  setConflict(false);
                  void qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'transcripts'] });
                }}>
                  Refresh versions
                </Button>
              }
            >
              A newer version was saved while you were editing. Your edits are still here; refresh, then save again to add them as a new version.
            </Banner>
          )}
          {newer && !conflict && <Banner tone="info">A new version of this transcript arrived. Your unsaved edits are kept.</Banner>}

          <Card className="px-3 py-3 sm:px-4">
            {detail.isLoading ? (
              <div className="flex flex-col gap-3 p-2">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-5 w-1/2" />
              </div>
            ) : detail.isError ? (
              <Banner tone="danger">This version could not be loaded.</Banner>
            ) : comparing ? (
              other.data && detail.data ? (
                <CompareView a={detail.data.segments} b={other.data.segments} aLabel={current ? `v${current.versionNo}` : 'this version'} bLabel={`v${versions.find((v) => v.id === compareTarget)?.versionNo ?? '?'}`} />
              ) : (
                <Skeleton className="h-24" />
              )
            ) : detail.data?.segments.length ? (
              <SegmentList
                segments={detail.data.segments}
                speakers={speakers}
                channels={channels}
                currentMs={currentMs}
                playing={playing}
                editing={editing}
                drafts={drafts}
                canSeek={!!data.playback}
                onDraft={(k, v) => setDrafts((m) => new Map(m).set(k, v))}
                onSeek={(ms) => player.current?.seek(ms, true)}
                focusMs={focusMs}
                onFocused={() => setFocusMs(null)}
              />
            ) : (
              <p className="p-3 text-[14px] text-fg-2">This version has no speech lines.</p>
            )}
          </Card>
        </>
      )}

      <RetranscribeDialog
        open={retranscribe}
        onClose={() => setRetranscribe(false)}
        meetingId={meetingId}
        localOnly={data.meeting.localOnly}
        initialEngine={data.meeting.transcriptionEngine}
        onDevice={(e) => setDeviceEngine(e)}
        onQueued={() => void qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'transcripts'] })}
      />
    </div>
  );
}

function JobBanner({ job, onApprove }: { job: TranscriptsList['job']; onApprove: () => void }) {
  if (!job || job.status === 'completed' || job.status === 'cancelled') return null;
  const engine = job.engine ? engineLabel(job.engine) : 'the cloud engine';
  if (job.status === 'waiting') {
    if (job.waitReason === 'partial_needs_approval') {
      return (
        <Banner tone="warning" title="Some sections could not be transcribed" action={<Button size="sm" variant="primary" onClick={onApprove}>Approve partial</Button>}>
          {job.hint} Approving stores the transcript with the gaps clearly marked. Or retry from the Processing page.
        </Banner>
      );
    }
    const needsKey = job.waitReason === 'stt_not_configured' || job.waitReason === 'stt_key_rejected';
    return (
      <Banner
        tone="warning"
        title={needsKey ? `${engine} is not configured` : job.waitReason?.startsWith('needs_approval') ? 'Waiting for your approval' : 'Waiting'}
        action={
          needsKey ? (
            <ButtonLink href="/settings/keys" size="sm">
              Add a key
            </ButtonLink>
          ) : (
            <ButtonLink href="/processing" size="sm">
              Review
            </ButtonLink>
          )
        }
      >
        {job.hint ?? 'This transcription is waiting for you.'}
      </Banner>
    );
  }
  if (job.status === 'failed') {
    return (
      <Banner tone="danger" title={`Transcription with ${engine} failed`} action={<ButtonLink href="/processing" size="sm">Details</ButtonLink>}>
        {job.hint ?? 'Something went wrong.'}
      </Banner>
    );
  }
  return (
    <Card className="flex flex-col gap-2 px-5 py-4" aria-live="polite">
      <div className="flex items-center justify-between gap-3 text-[14px]">
        <span className="font-medium text-fg">{job.status === 'paused' ? 'Transcription paused' : `Transcribing with ${engine}`}</span>
        <Link href="/processing" className="text-[13px] text-fg-2 underline">
          Processing
        </Link>
      </div>
      <Progress value={job.progress} label="Transcription progress" />
      {job.stage && <p className="text-[12.5px] text-fg-2">{job.stage}</p>}
    </Card>
  );
}
