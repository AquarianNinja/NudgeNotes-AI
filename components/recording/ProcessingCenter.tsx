'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUp, Pause, Play, RotateCcw, X, UploadCloud, HardDrive, Trash2, Info, Activity } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { formatBytes, formatClock, formatDateTime, formatRelative } from '@/lib/format';
import { Banner, Button, Card, CardHeader, ConfirmDialog, EmptyState, InsetGroup, InsetRow, Pill, Progress, SegmentedTabs, Select, Skeleton, StatusBadge, Switch, useToast } from '@/components/ui';
import { useLocalRecordings, useNetwork, useNow, useUploadAgent } from '@/client/audio/hooks';
import { deleteRecording, storageStatus, type LocalRecording } from '@/client/offline/db';
import { uploadAgent } from '@/client/offline/uploader';
import type { CapturePrefs } from '@/client/offline/network';
import type { UploadPreference } from '@/client/audio/policy';
import { DiagnosisText, UploadStatusPill, useCapturePrefs } from './shared';
import { RecoveryNotice } from './RecoveryNotice';

/**
 * Meeting Processing Center (/processing) — APP01-F007.1 background processing with controls,
 * F007.2 honest progress/ETA, F007.3 uploads with preferences, F007.5 diagnostics,
 * F007.4/F007.6 Recovery & Continuity Center.
 */
export function ProcessingCenter({ ownerId, initialPrefs }: { ownerId: string; initialPrefs: CapturePrefs }) {
  return (
    <div className="flex flex-col gap-8">
      <RecoveryContinuityCenter ownerId={ownerId} initialPrefs={initialPrefs} />
      <DeviceUploads ownerId={ownerId} initialPrefs={initialPrefs} />
      <ProcessingActivity />
    </div>
  );
}

// ───────────────────────── Recovery & Continuity Center (F007.4, F007.6) ─────────────────────────
interface ServerRecoveryItem {
  sessionId: string;
  meetingId: string;
  meetingTitle: string;
  role: 'host' | 'channel';
  deviceLabel: string | null;
  state: string;
  recoveryState: string | null;
  lastHeartbeat: number | null;
  uploadedMs: number;
  uploadedChunks: number;
}

function RecoveryContinuityCenter({ ownerId, initialPrefs }: { ownerId: string; initialPrefs: CapturePrefs }) {
  const { prefs, update } = useCapturePrefs(initialPrefs);
  const toast = useToast();
  const qc = useQueryClient();
  const { items: local } = useLocalRecordings(ownerId);
  const q = useQuery({ queryKey: ['recording-recovery'], queryFn: () => api<{ items: ServerRecoveryItem[] }>('/api/recordings/recovery'), refetchInterval: 20_000 });
  const localSessions = new Set((local ?? []).map((r) => r.sessionId).filter(Boolean));
  const elsewhere = (q.data?.items ?? []).filter((i) => !localSessions.has(i.sessionId));
  const [confirm, setConfirm] = React.useState<ServerRecoveryItem | null>(null);
  const [busy, setBusy] = React.useState(false);

  return (
    <section id="recovery" aria-labelledby="recovery-h" className="flex flex-col gap-3">
      <h2 id="recovery-h" className="text-[17px] font-semibold">
        Recovery and continuity
      </h2>
      <RecoveryNotice ownerId={ownerId} compact />
      {elsewhere.map((i) => (
        <Card key={i.sessionId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge machine="recovery" state={i.recoveryState ?? 'recovery_available'} />
              <Link href={`/meetings/${i.meetingId}`} className="truncate text-[14.5px] font-semibold hover:underline">
                {i.meetingTitle}
              </Link>
            </div>
            <p className="mt-1 text-[13px] text-fg-2">
              {i.deviceLabel ?? (i.role === 'channel' ? 'A joined microphone' : 'Another device')} stopped reporting {formatRelative(i.lastHeartbeat)}. {formatClock(i.uploadedMs)} reached your library.
              {' '}If that device comes back online it continues by itself.
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setConfirm(i)}>
            Save what was uploaded
          </Button>
        </Card>
      ))}
      <InsetGroup
        title="Short interruptions"
        footer="If the microphone or audio drops briefly, recording continues automatically in the same session with your consent still valid. Gaps are always marked. Manual Pause and Stop are never overridden. The default threshold is a placeholder pending a product decision (OQ-51)."
      >
        <InsetRow
          label="Continue automatically after a short interruption"
          htmlFor="auto-resume"
          control={<Switch id="auto-resume" label="Continue automatically after a short interruption" checked={prefs.autoResumeShortInterruptions} onChange={(v) => void update({ autoResumeShortInterruptions: v })} />}
        />
        <InsetRow
          label="Counts as short up to"
          htmlFor="auto-resume-threshold"
          description="Longer interruptions ask you to continue, save or end."
          control={
            <Select id="auto-resume-threshold" className="w-32" value={String(prefs.autoResumeThresholdSeconds)} disabled={!prefs.autoResumeShortInterruptions} onChange={(e) => void update({ autoResumeThresholdSeconds: Number(e.target.value) })}>
              {[10, 20, 30, 60, 120].map((s) => (
                <option key={s} value={s}>
                  {s < 60 ? `${s} seconds` : `${s / 60} min`}
                </option>
              ))}
            </Select>
          }
        />
      </InsetGroup>
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        loading={busy}
        title="Keep only the audio that was uploaded?"
        description="Anything the other device has not uploaded yet will not be added later. Missing parts are marked as gaps."
        confirmLabel="Save uploaded audio"
        onConfirm={async () => {
          if (!confirm) return;
          setBusy(true);
          try {
            await post(`/api/recordings/${confirm.sessionId}/recover`, { action: 'save_uploaded' });
            toast('Saved — preparing the audio');
            void qc.invalidateQueries({ queryKey: ['recording-recovery'] });
            void qc.invalidateQueries({ queryKey: ['jobs'] });
          } catch (err) {
            toast(err instanceof ApiClientError ? err.message : 'Could not save right now', 'danger');
          } finally {
            setBusy(false);
            setConfirm(null);
          }
        }}
      />
    </section>
  );
}

// ───────────────────────── On this device (F007.3, F007.5) ─────────────────────────
const PREF_LABEL: Record<UploadPreference, string> = {
  wifi_only: 'Wi-Fi only (recommended)',
  wifi_and_mobile: 'Wi-Fi and mobile data',
  manual: 'Manual upload only',
};

function DeviceUploads({ ownerId, initialPrefs }: { ownerId: string; initialPrefs: CapturePrefs }) {
  const { items, error } = useLocalRecordings(ownerId);
  const agent = useUploadAgent();
  const net = useNetwork();
  const { prefs, update } = useCapturePrefs(initialPrefs);
  const now = useNow(60_000);
  const [storage, setStorage] = React.useState<Awaited<ReturnType<typeof storageStatus>> | null>(null);
  React.useEffect(() => {
    void storageStatus().then(setStorage);
  }, [items]);
  const list = (items ?? []).filter((r) => r.state !== 'discarded' && (!r.verified || now - (r.verifiedAt ?? 0) < 24 * 3600_000));

  return (
    <section aria-labelledby="device-h" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <h2 id="device-h" className="text-[17px] font-semibold">
          On this device
        </h2>
        <p className="text-[12.5px] text-fg-2">
          {net.online ? 'Online' : 'Offline'}
          {net.typeSupported && net.type ? ` · ${net.type === 'wifi' ? 'Wi-Fi' : net.type === 'cellular' ? 'Mobile data' : net.type}` : ''}
          {storage?.usage != null && storage.quota != null ? ` · ${formatBytes(storage.usage)} of ${formatBytes(storage.quota)} used` : ''}
          {storage?.persisted === false ? ' · storage may be cleared by the browser' : ''}
        </p>
      </div>
      {error && <Banner tone="danger">{error}</Banner>}
      {agent.holder === 'other' && <Banner tone="info">Another Nudge Notes tab is uploading recordings from this browser.</Banner>}
      {agent.outboxBlocked.some((b) => b.error.startsWith('consent')) && (
        <Banner tone="warning" title="Consent needs confirming again">
          The consent wording changed while a recording was offline. Open the recording to confirm consent; its audio stays on this device until then.
        </Banner>
      )}
      <InsetGroup
        footer={
          net.typeSupported
            ? 'Recordings are kept on this device until the upload is verified. Roaming status is not available to web pages.'
            : 'This browser does not report whether you are on Wi-Fi or mobile data, so “Wi-Fi only” cannot be enforced here — uploads use the current connection. Roaming status is not available to web pages.'
        }
      >
        <InsetRow
          label="Upload recordings"
          htmlFor="upload-pref"
          description="For cloud processing. Uploading never shares a meeting with anyone."
          control={
            <Select id="upload-pref" className="w-56" value={prefs.uploadPreference} onChange={(e) => void update({ uploadPreference: e.target.value as UploadPreference }).then(() => uploadAgent.kick())}>
              {(Object.keys(PREF_LABEL) as UploadPreference[]).map((k) => (
                <option key={k} value={k}>
                  {PREF_LABEL[k]}
                </option>
              ))}
            </Select>
          }
        />
      </InsetGroup>
      {items === null ? (
        <Skeleton className="h-20 w-full" />
      ) : list.length === 0 ? (
        <EmptyState icon={<HardDrive className="size-5" aria-hidden />} title="Nothing waiting on this device" description="Recordings made in this browser appear here until they are uploaded and verified." />
      ) : (
        <div className="flex flex-col gap-2">
          {list.map((r) => (
            <DeviceRecordingRow key={r.key} rec={r} />
          ))}
        </div>
      )}
    </section>
  );
}

function DeviceRecordingRow({ rec }: { rec: LocalRecording }) {
  const agent = useUploadAgent();
  const net = useNetwork();
  const now = useNow(1000);
  const toast = useToast();
  const [confirmRemove, setConfirmRemove] = React.useState(false);
  const st = agent.statuses[rec.key];
  const pct = st && st.total ? st.uploaded / st.total : null;
  const retryIn = st?.nextRetryAt ? Math.max(0, Math.round((st.nextRetryAt - now) / 1000)) : null;
  const live = ['recording', 'paused', 'interrupted', 'starting'].includes(rec.state);
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {rec.meetingId ? (
              <Link href={`/meetings/${rec.meetingId}`} className="truncate text-[14.5px] font-semibold hover:underline">
                {rec.title}
              </Link>
            ) : (
              <span className="truncate text-[14.5px] font-semibold">{rec.title}</span>
            )}
            {live && <Pill tone="progress">Recording now</Pill>}
            {rec.role === 'channel' && <Pill>Microphone channel</Pill>}
          </div>
          <p className="mt-0.5 text-[12.5px] text-fg-2">
            {formatDateTime(rec.startedAt ?? rec.createdAt)} · {formatClock(Math.round(rec.totalSamples / 16))} recorded
          </p>
        </div>
        <UploadStatusPill status={st} online={net.online} />
      </div>
      {st && st.state !== 'verified' && <Progress value={pct} label={`Upload progress for ${rec.title}`} />}
      <DiagnosisText status={st} />
      {retryIn != null && retryIn > 0 && <p className="text-[12.5px] text-fg-2">Retrying automatically in {retryIn}s.</p>}
      {rec.serverGone && <Banner tone="warning">This meeting was deleted on the server, so the rest of its audio was not uploaded.</Banner>}
      <div className="flex flex-wrap gap-2">
        {st?.state === 'paused' ? (
          <Button size="sm" variant="secondary" icon={<Play className="size-4" aria-hidden />} onClick={() => void uploadAgent.resume(rec.key)}>
            Resume upload
          </Button>
        ) : (
          st?.state !== 'verified' &&
          !rec.serverGone && (
            <Button size="sm" variant="ghost" icon={<Pause className="size-4" aria-hidden />} onClick={() => void uploadAgent.pause(rec.key)}>
              Pause upload
            </Button>
          )
        )}
        {(st?.state === 'saved_offline' || st?.state === 'waiting_for_connection') && net.online && (
          <Button size="sm" variant="primary" icon={<UploadCloud className="size-4" aria-hidden />} onClick={() => void uploadAgent.uploadNow(rec.key)}>
            Upload now
          </Button>
        )}
        {(st?.state === 'upload_failed' || (retryIn != null && retryIn > 0)) && (
          <Button size="sm" variant="secondary" icon={<RotateCcw className="size-4" aria-hidden />} onClick={() => uploadAgent.retryNow()}>
            Retry now
          </Button>
        )}
        {(rec.serverGone || rec.verified) && (
          <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" aria-hidden />} onClick={() => setConfirmRemove(true)}>
            Remove from this device
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        tone="danger"
        title="Remove the local copy?"
        description={rec.verified ? 'The recording is safe in your library; only this device’s copy is removed.' : 'The meeting was deleted on the server. This removes the last copy of the remaining audio from this device.'}
        confirmLabel="Remove"
        onConfirm={async () => {
          await deleteRecording(rec.key);
          setConfirmRemove(false);
          toast('Removed from this device');
        }}
      />
    </Card>
  );
}

// ───────────────────────── Processing activity (F007.1, F007.2, F007.5) ─────────────────────────
interface JobView {
  id: string;
  kind: string;
  kindLabel: string;
  meetingId: string | null;
  status: string;
  displayState: string | null;
  progress: number | null;
  stage: string | null;
  eta: { state: 'available' | 'calculating' | 'unavailable' | 'waiting' | 'none'; ms: number | null };
  errorTitle: string | null;
  hint: string | null;
  final: boolean;
  nextRetryAt: number | null;
  controls: { pause: boolean; resume: boolean; retry: boolean; cancel: boolean; prioritise: boolean };
  cancelBlockedReason: string | null;
  createdAt: number;
  updatedAt: number;
}
interface MeetingLite {
  id: string;
  title: string;
  status: string;
}

const ACTIVE_STATUSES = ['pending', 'running', 'waiting', 'paused'];

function etaText(j: JobView) {
  switch (j.eta.state) {
    case 'available': {
      const s = Math.round((j.eta.ms ?? 0) / 1000);
      return s < 60 ? 'Less than a minute left' : `About ${Math.round(s / 60)} min left`;
    }
    case 'calculating':
      return 'Calculating Estimate';
    case 'unavailable':
      return 'Estimate Unavailable';
    case 'waiting':
      return 'Waiting to Start';
    default:
      return null;
  }
}

function ProcessingActivity() {
  const [tab, setTab] = React.useState<'active' | 'done' | 'failed'>('active');
  const q = useQuery({ queryKey: ['jobs', 'processing-center'], queryFn: () => api<{ jobs: JobView[]; meetings: MeetingLite[] }>('/api/jobs?limit=200'), refetchInterval: 10_000 });
  const jobs = q.data?.jobs ?? [];
  const meetings = new Map((q.data?.meetings ?? []).map((m) => [m.id, m]));
  const filtered = jobs.filter((j) => (tab === 'active' ? ACTIVE_STATUSES.includes(j.status) : tab === 'failed' ? j.status === 'failed' : j.status === 'completed' || j.status === 'cancelled'));
  const groups = new Map<string, JobView[]>();
  for (const j of filtered) {
    const k = j.meetingId ?? 'other';
    groups.set(k, [...(groups.get(k) ?? []), j]);
  }
  const counts = {
    active: jobs.filter((j) => ACTIVE_STATUSES.includes(j.status)).length,
    failed: jobs.filter((j) => j.status === 'failed').length,
  };
  return (
    <section aria-labelledby="activity-h" className="flex flex-col gap-3">
      <h2 id="activity-h" className="text-[17px] font-semibold">
        Processing activity
      </h2>
      <p className="text-[13px] text-fg-2">Each meeting is processed on its own — new recordings can start while earlier ones finish, and an active recording always goes first.</p>
      <SegmentedTabs
        ariaLabel="Processing filter"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'active', label: 'In progress', count: counts.active },
          { value: 'failed', label: 'Needs attention', count: counts.failed },
          { value: 'done', label: 'Completed' },
        ]}
      />
      {q.isLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : q.isError ? (
        <Banner tone="warning">Processing status could not be loaded. It refreshes automatically.</Banner>
      ) : groups.size === 0 ? (
        <EmptyState icon={<Activity className="size-5" aria-hidden />} title={tab === 'active' ? 'Nothing is processing' : tab === 'failed' ? 'Nothing needs attention' : 'No completed work yet'} />
      ) : (
        <div className="flex flex-col gap-3">
          {[...groups.entries()].map(([meetingId, list]) => (
            <MeetingJobs key={meetingId} meeting={meetings.get(meetingId) ?? null} jobs={list} />
          ))}
        </div>
      )}
    </section>
  );
}

function MeetingJobs({ meeting, jobs }: { meeting: MeetingLite | null; jobs: JobView[] }) {
  const transcriptReady = jobs.some((j) => j.displayState === 'transcript_ready') || meeting?.status === 'transcript_ready';
  const notesReady = jobs.some((j) => j.displayState === 'notes_ready') || meeting?.status === 'notes_ready';
  return (
    <Card>
      <CardHeader
        title={meeting ? <Link href={`/meetings/${meeting.id}`} className="hover:underline">{meeting.title}</Link> : 'Other tasks'}
        actions={
          <div className="flex flex-wrap gap-1.5">
            {transcriptReady && <StatusBadge machine="processing" state="transcript_ready" />}
            {notesReady && <StatusBadge machine="processing" state="notes_ready" />}
          </div>
        }
      />
      <ul className="divide-y divide-divider px-5 pb-2 pt-2">
        {jobs.map((j) => (
          <JobRowView key={j.id} job={j} />
        ))}
      </ul>
    </Card>
  );
}

function JobRowView({ job: j }: { job: JobView }) {
  const qc = useQueryClient();
  const toast = useToast();
  const now = useNow(1000);
  const [busy, setBusy] = React.useState<string | null>(null);
  const act = async (action: 'pause' | 'resume' | 'retry' | 'cancel' | 'prioritise') => {
    setBusy(action);
    try {
      await post(`/api/jobs/${j.id}`, { action });
      void qc.invalidateQueries({ queryKey: ['jobs'] });
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not update this task', 'danger');
    } finally {
      setBusy(null);
    }
  };
  const eta = etaText(j);
  const pct = j.progress == null ? null : Math.round(j.progress * 100);
  const retryIn = j.nextRetryAt ? Math.max(0, Math.round((j.nextRetryAt - now) / 1000)) : null;
  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-[14px] font-medium">{j.kindLabel}</span>
          {j.displayState ? <StatusBadge machine="processing" state={j.displayState} /> : <Pill tone={j.status === 'cancelled' ? 'neutral' : 'progress'}>{j.status === 'cancelled' ? 'Cancelled' : (j.stage ?? 'In progress')}</Pill>}
        </div>
        <div className="flex flex-wrap gap-1">
          {j.controls.prioritise && (
            <Button size="sm" variant="ghost" icon={<ArrowUp className="size-4" aria-hidden />} loading={busy === 'prioritise'} onClick={() => void act('prioritise')}>
              Prioritise
            </Button>
          )}
          {j.controls.pause && (
            <Button size="sm" variant="ghost" icon={<Pause className="size-4" aria-hidden />} loading={busy === 'pause'} onClick={() => void act('pause')}>
              Pause
            </Button>
          )}
          {j.controls.resume && (
            <Button size="sm" variant="secondary" icon={<Play className="size-4" aria-hidden />} loading={busy === 'resume'} onClick={() => void act('resume')}>
              Resume
            </Button>
          )}
          {j.controls.retry && (
            <Button size="sm" variant="secondary" icon={<RotateCcw className="size-4" aria-hidden />} loading={busy === 'retry'} onClick={() => void act('retry')}>
              Retry
            </Button>
          )}
          {j.controls.cancel && (
            <Button size="sm" variant="ghost" icon={<X className="size-4" aria-hidden />} loading={busy === 'cancel'} onClick={() => void act('cancel')}>
              Cancel
            </Button>
          )}
        </div>
      </div>
      {(j.status === 'running' || (j.progress != null && ['pending', 'waiting', 'paused'].includes(j.status))) && (
        <div className="flex items-center gap-3">
          <Progress value={j.progress} label={`${j.kindLabel} progress`} className="flex-1" />
          <span className="tabular w-10 text-right text-[12px] text-fg-2">{pct != null ? `${pct}%` : ''}</span>
        </div>
      )}
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-fg-2">
        {j.stage && j.status === 'running' && <span>{j.stage}</span>}
        {eta && <span>{eta}</span>}
        {retryIn != null && retryIn > 0 && <span>Retrying automatically in {retryIn}s</span>}
      </div>
      {(j.hint || j.errorTitle) && (j.status === 'failed' || j.status === 'waiting' || j.nextRetryAt) && (
        <p className="flex items-start gap-1.5 text-[12.5px] text-fg-2">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>
            {j.errorTitle && <span className="font-medium text-fg">{j.errorTitle}. </span>}
            {j.hint}
            {j.final && ' This is final, so there is nothing to retry.'}
          </span>
        </p>
      )}
      {j.cancelBlockedReason && <p className="text-[12px] text-fg-3">{j.cancelBlockedReason}</p>}
    </li>
  );
}
