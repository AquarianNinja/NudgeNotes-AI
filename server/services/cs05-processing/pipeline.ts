import 'server-only';
import { enqueue } from './queue';
import { getMeeting, updateMeeting } from '@/server/services/cs02-core/meetings';
import { getSettings } from '@/server/services/cs01-identity/settings';

/**
 * Meeting processing chain (CS-05 orchestrator). Each meeting keeps its own audio, transcript,
 * speakers, template and preferences — never combined (APP01-F007.1). Stages hand off via these
 * functions so modules stay decoupled. Job kinds and their owning service:
 *
 *   capture.finalize          CS-04  assemble uploaded chunks → canonical WAV per channel
 *   media.import              CS-06  probe/extract/section imported media (APP02-F033)
 *   media.enhance             CS-06  audio health + enhancement (APP09-F001)
 *   transcription.run         CS-07  cloud engine transcription (on-device runs in the browser)
 *   text.post_transcription   CS-09  replacements (before-AI default), clean-up version
 *   speakers.suggest          CS-08  conversation-clue suggestions (APP07-F008)
 *   knowledge.index_meeting   CS-11  keyword index (free)
 *   notes.generate            CS-10  AI notes + titles (budget-aware, APP01-F022 / APP07-F022)
 */
export const JOB_KINDS = {
  finalizeRecording: 'capture.finalize',
  importMedia: 'media.import',
  enhanceAudio: 'media.enhance',
  transcribe: 'transcription.run',
  postTranscription: 'text.post_transcription',
  speakerSuggestions: 'speakers.suggest',
  indexMeeting: 'knowledge.index_meeting',
  generateNotes: 'notes.generate',
} as const;

/** Audio for a meeting is ready (recording finalized or import extracted) → transcribe if a cloud engine is chosen. */
export function onAudioReady(meetingId: string, opts: { engine?: string; reason?: string } = {}) {
  const m = getMeeting(meetingId);
  if (!m) return;
  const engine = opts.engine ?? m.transcription_engine ?? getSettings(m.owner_id).defaultEngine;
  if (engine.startsWith('browser-')) {
    // On-device engines run in the owner's browser; the meeting waits for that device (honest state).
    updateMeeting(meetingId, { status: 'awaiting_device_transcription', transcription_engine: engine });
    return;
  }
  updateMeeting(meetingId, { status: 'transcribing', transcription_engine: engine });
  enqueue({
    kind: JOB_KINDS.transcribe,
    userId: m.owner_id,
    meetingId,
    lane: 'transcribe',
    payload: { meetingId, engine, reason: opts.reason ?? 'audio_ready' },
    idempotencyKey: `transcribe:${meetingId}:${engine}:${opts.reason ?? 'audio_ready'}`,
  });
}

/** A transcript version (live, engine, import) was stored → text pipeline, then downstream. */
export function onTranscriptStored(meetingId: string, transcriptVersionId: string) {
  const m = getMeeting(meetingId);
  if (!m) return;
  enqueue({
    kind: JOB_KINDS.postTranscription,
    userId: m.owner_id,
    meetingId,
    lane: 'transcribe',
    payload: { meetingId, transcriptVersionId },
    idempotencyKey: `post:${transcriptVersionId}`,
  });
}

/** The transcript to build on is final (after replacements) → index, speaker suggestions, notes. */
export function onTranscriptFinal(meetingId: string, transcriptVersionId: string, opts: { generateNotes?: boolean } = {}) {
  const m = getMeeting(meetingId);
  if (!m) return;
  updateMeeting(meetingId, { primary_transcript_version_id: transcriptVersionId, status: 'transcript_ready' });
  enqueue({ kind: JOB_KINDS.indexMeeting, userId: m.owner_id, meetingId, lane: 'maintenance', payload: { meetingId }, idempotencyKey: `index:${transcriptVersionId}` });
  enqueue({ kind: JOB_KINDS.speakerSuggestions, userId: m.owner_id, meetingId, lane: 'ai', payload: { meetingId, transcriptVersionId }, idempotencyKey: `clues:${transcriptVersionId}` });
  const auto = opts.generateNotes ?? getSettings(m.owner_id).autoGenerateNotes;
  if (auto) {
    enqueue({
      kind: JOB_KINDS.generateNotes,
      userId: m.owner_id,
      meetingId,
      lane: 'ai',
      payload: { meetingId, transcriptVersionId, automatic: true },
      idempotencyKey: `notes:auto:${transcriptVersionId}`,
    });
  }
}
