import 'server-only';
import { ApiError, notFound } from '@/server/lib/http';
import { cancelJob, getJob, pauseJob, prioritiseJob, resumeJob, retryJob, type JobRow } from './queue';
import { JOB_KINDS } from './pipeline';

/**
 * Processing Center view-model (APP01-F007.1, F007.2, F007.5). Maps queue rows onto the
 * `processing` machine's display states, honest ETA states and actionable guidance.
 * - 100% only when genuinely complete; no countdown while paused, waiting or interrupted.
 * - Transcript Ready vs AI Notes Ready are distinct.
 * - Final "too short / no meaningful audio" states never offer Retry.
 */
export const JOB_KIND_LABELS: Record<string, string> = {
  [JOB_KINDS.finalizeRecording]: 'Preparing audio',
  [JOB_KINDS.importMedia]: 'Importing media',
  [JOB_KINDS.enhanceAudio]: 'Checking audio quality',
  [JOB_KINDS.transcribe]: 'Transcribing',
  [JOB_KINDS.postTranscription]: 'Applying dictionary and clean-up',
  [JOB_KINDS.speakerSuggestions]: 'Speaker suggestions',
  [JOB_KINDS.indexMeeting]: 'Making it searchable',
  [JOB_KINDS.generateNotes]: 'Generating notes',
};

/** Error codes that are final by nature (shown without Retry even if a handler forgot to say so). */
export const FINAL_CODES = new Set(['too_short', 'no_meaningful_audio', 'meeting_deleted', 'recording_missing']);

const CODE_TITLES: Record<string, string> = {
  too_short: 'Too short to transcribe',
  no_meaningful_audio: 'No meaningful audio',
  meeting_deleted: 'Meeting deleted',
  recording_missing: 'Recording missing',
  no_handler: 'Not available in this build',
  unexpected_error: 'Something went wrong',
  channel_still_recording: 'Waiting for a joined microphone',
  chunk_damaged: 'Part of the upload was damaged',
};

export type EtaState = 'available' | 'calculating' | 'unavailable' | 'waiting' | 'none';

export interface JobView {
  id: string;
  kind: string;
  kindLabel: string;
  meetingId: string | null;
  status: JobRow['status'];
  /** `processing` machine state when one applies; null when the step has its own label (e.g. Preparing audio). */
  displayState: string | null;
  progress: number | null;
  stage: string | null;
  eta: { state: EtaState; ms: number | null };
  waitReason: string | null;
  errorCode: string | null;
  errorTitle: string | null;
  hint: string | null;
  final: boolean;
  attempts: number;
  maxAttempts: number;
  nextRetryAt: number | null;
  priority: number;
  controls: { pause: boolean; resume: boolean; retry: boolean; cancel: boolean; prioritise: boolean };
  cancelBlockedReason: string | null;
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
}

function isRetryableFailure(j: JobRow) {
  if (j.status !== 'failed') return false;
  if (j.last_error_code && FINAL_CODES.has(j.last_error_code)) return false;
  try {
    const r = j.result_json ? (JSON.parse(j.result_json) as { retryable?: boolean }) : null;
    if (r && r.retryable === false) return false;
  } catch {
    /* treat as retryable */
  }
  return true;
}

function displayStateFor(j: JobRow, now: number): string | null {
  const transcribeKinds: string[] = [JOB_KINDS.transcribe, JOB_KINDS.postTranscription];
  switch (j.status) {
    case 'completed':
      if (transcribeKinds.includes(j.kind)) return 'transcript_ready';
      if (j.kind === JOB_KINDS.generateNotes) return 'notes_ready';
      return 'completed';
    case 'failed':
      return 'failed';
    case 'cancelled':
      return null;
    case 'paused':
      return 'paused';
    case 'waiting':
      return j.wait_reason?.startsWith('waiting_for_upload') || j.wait_reason?.startsWith('offline') ? 'waiting_for_connection' : 'needs_approval';
    case 'pending':
      return j.attempts > 0 && j.run_after > now ? 'automatically_recovering' : 'waiting_to_start';
    case 'running':
      if (j.kind === JOB_KINDS.transcribe) return 'transcribing';
      if (j.kind === JOB_KINDS.generateNotes) return 'generating_notes';
      return null;
  }
}

function etaFor(j: JobRow, now: number): JobView['eta'] {
  if (j.status === 'running') {
    if (j.eta_ms != null && j.eta_ms > 0) return { state: 'available', ms: j.eta_ms };
    return { state: now - j.updated_at < 20_000 && j.progress == null ? 'calculating' : 'unavailable', ms: null };
  }
  if (j.status === 'pending') return { state: 'waiting', ms: null };
  return { state: 'none', ms: null };
}

export function jobView(j: JobRow, now = Date.now()): JobView {
  const final = j.status === 'failed' && !isRetryableFailure(j);
  const isFinalize = j.kind === JOB_KINDS.finalizeRecording;
  const open = ['pending', 'running', 'waiting', 'paused'].includes(j.status);
  return {
    id: j.id,
    kind: j.kind,
    kindLabel: JOB_KIND_LABELS[j.kind] ?? 'Processing',
    meetingId: j.meeting_id,
    status: j.status,
    displayState: displayStateFor(j, now),
    // 100% only when genuinely complete (APP01-F007.2).
    progress: j.status === 'completed' ? 1 : j.progress == null ? null : Math.min(0.99, Math.max(0, j.progress)),
    stage: j.stage,
    eta: etaFor(j, now),
    waitReason: j.wait_reason,
    errorCode: j.last_error_code,
    errorTitle: j.last_error_code ? (CODE_TITLES[j.last_error_code] ?? null) : null,
    hint: j.last_error_hint,
    final,
    attempts: j.attempts,
    maxAttempts: j.max_attempts,
    nextRetryAt: j.status === 'pending' && j.run_after > now ? j.run_after : null,
    priority: j.priority,
    controls: {
      pause: ['pending', 'waiting', 'running'].includes(j.status),
      resume: j.status === 'paused',
      retry: (j.status === 'failed' && !final) || j.status === 'cancelled',
      // Never lose a recording: assembling the audio cannot be cancelled, only paused or retried.
      cancel: open && !isFinalize,
      prioritise: ['pending', 'waiting', 'paused'].includes(j.status),
    },
    cancelBlockedReason: isFinalize && open ? 'Saving the recording cannot be cancelled. You can pause it.' : null,
    createdAt: j.created_at,
    updatedAt: j.updated_at,
    completedAt: j.completed_at,
  };
}

export type JobAction = 'pause' | 'resume' | 'retry' | 'cancel' | 'prioritise';

/** User controls (APP01-F007.1). Retry reuses the job and its uploaded audio — nothing is duplicated (F007.5). */
export function controlJob(userId: string, jobId: string, action: JobAction): JobView {
  const j = getJob(jobId);
  if (!j || j.user_id !== userId) throw notFound('Task not found');
  const view = jobView(j);
  if (!view.controls[action]) {
    if (action === 'retry' && view.final) throw new ApiError(409, 'not_retryable', view.hint ?? 'This result is final and cannot be retried.');
    if (action === 'cancel' && view.cancelBlockedReason) throw new ApiError(409, 'not_cancellable', view.cancelBlockedReason);
    throw new ApiError(409, 'action_unavailable', `You can't ${action} this task right now.`);
  }
  const fns = { pause: pauseJob, resume: resumeJob, retry: retryJob, cancel: cancelJob, prioritise: prioritiseJob } as const;
  const updated = fns[action](jobId, userId) ?? getJob(jobId)!;
  return jobView(updated);
}
