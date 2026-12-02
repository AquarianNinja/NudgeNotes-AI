import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { log } from '@/server/lib/log';
import { getMeeting, updateMeeting } from '@/server/services/cs02-core/meetings';
import { absolutePath, assetDir, registerAsset, type MediaAssetRow } from '@/server/services/cs03-storage/media-store';
import { onAudioReady } from '@/server/services/cs05-processing/pipeline';
import { transitionUpload } from '@/server/services/cs05-processing/uploads';
import { FatalJobError, RetryableJobError, WaitJobError, type JobContext } from '@/server/jobs/types';
import { CAPTURE, samplesToMs } from './config';
import { dropChunk, purgeChunkFiles, uploadChunks, uploadComplete } from './chunks';
import { assembleChannelWav } from './wav';
import {
  getChannel,
  getSession,
  isFresh,
  LIVE_STATES,
  notifySession,
  recordGap,
  sessionUploads,
  type CaptureUploadRow,
  type SessionRow,
} from './sessions';

/**
 * Job `capture.finalize` (CS-04 → CS-05 hand-off): verify every uploaded chunk, assemble one
 * canonical 16 kHz mono WAV per channel (lineage to the previous canonical on resume), set the
 * meeting duration, then hand over to transcription via onAudioReady().
 * Idempotent: re-running after a crash skips channels already assembled for these sessions.
 * Too short / no meaningful audio is a final state with no Retry (APP01-F007.5) — the audio is kept.
 */
export interface FinalizeResult extends Record<string, unknown> {
  durationMs: number;
  channels: number;
  processed: boolean;
}

function channelSessions(hostId: string) {
  return db().all<SessionRow>(
    `SELECT s.* FROM recording_sessions s JOIN capture_session_meta m ON m.session_id = s.id
      WHERE m.host_session_id = ? AND s.state != 'cancelled' ORDER BY s.created_at`,
    [hostId],
  );
}

function latestCanonical(channelId: string) {
  return db().get<MediaAssetRow>("SELECT * FROM media_assets WHERE channel_id = ? AND role = 'canonical' ORDER BY created_at DESC LIMIT 1", [channelId]);
}

function assetData(a: MediaAssetRow | undefined): { startSample?: number; sessionIds?: string[] } {
  if (!a?.data_json) return {};
  try {
    return JSON.parse(a.data_json);
  } catch {
    return {};
  }
}

function fileSha(file: string) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

const deviceName = (s: SessionRow) => s.device_label ?? (s.source_type === 'phone_mic' ? 'your phone' : 'the recording device');

export async function finalizeRecording(ctx: JobContext): Promise<FinalizeResult> {
  const meetingId = String(ctx.payload.meetingId ?? '');
  const sessionId = String(ctx.payload.sessionId ?? '');
  const now = Date.now();
  const meeting = getMeeting(meetingId);
  // APP01-F007.6: deleted content is never restored from stale queues.
  if (!meeting || meeting.lifecycle_state === 'permanently_deleted' || meeting.lifecycle_state === 'permanent_removal_pending') {
    throw new FatalJobError('meeting_deleted', 'This meeting was deleted, so its recording was not restored.', false);
  }
  const host = getSession(sessionId);
  if (!host || host.meeting_id !== meetingId) throw new FatalJobError('recording_missing', 'The recording session for this meeting no longer exists.', false);

  ctx.progress({ progress: 0.02, stage: 'Checking uploads', etaMs: null });
  const sessions = [host, ...channelSessions(host.id)];
  const partialOk = new Set<string>();
  const toAssemble: { session: SessionRow; up: CaptureUploadRow }[] = [];

  for (const s of sessions) {
    const isChannel = s.id !== host.id;
    for (const up of sessionUploads(s.id)) {
      if (up.discarded_at || up.verified_at) continue;
      if (up.accept_partial) partialOk.add(up.upload_id);
      if (up.expected_chunks == null) {
        const lost = isChannel && (!LIVE_STATES.includes(s.state) || !isFresh(s, now, CAPTURE.staleChannelMs));
        if (lost) {
          // A joined microphone disappeared: keep whatever it uploaded (holes stay silent and are marked).
          partialOk.add(up.upload_id);
        } else if (isChannel) {
          throw new RetryableJobError('channel_still_recording', 'Waiting for a joined microphone to stop and finish uploading.', 15_000);
        } else {
          throw new WaitJobError(`waiting_for_upload:${meetingId}`, `Waiting for ${deviceName(s)} to finish saving the recording.`);
        }
      } else if (!uploadComplete(up)) {
        const have = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM upload_chunks WHERE upload_id = ? AND seq < ?', [up.upload_id, up.expected_chunks])?.n ?? 0;
        throw new WaitJobError(
          `waiting_for_upload:${meetingId}`,
          `Waiting for ${up.expected_chunks - have} more part${up.expected_chunks - have === 1 ? '' : 's'} of the recording from ${deviceName(s)}. Keep the recorder or the Processing page open on that device while it uploads.`,
        );
      }
      toAssemble.push({ session: s, up });
    }
  }

  // ── Verify (Uploaded → Verified, APP01-F007.6) ──
  ctx.progress({ progress: 0.08, stage: 'Verifying audio' });
  let damaged = 0;
  for (const { up } of toAssemble) {
    for (const c of uploadChunks(up.upload_id)) {
      let ok = false;
      try {
        const abs = absolutePath(c.rel_path);
        ok = fs.existsSync(abs) && fs.statSync(abs).size === c.bytes && fileSha(abs) === c.sha256;
      } catch {
        ok = false;
      }
      if (!ok) {
        dropChunk(up.upload_id, c.seq);
        damaged++;
        if (!partialOk.has(up.upload_id)) transitionUpload(up.upload_id, 'upload_failed', null, 'verification_failed', { errorCode: 'chunk_damaged' });
      }
    }
    ctx.heartbeat();
  }
  if (damaged && toAssemble.some(({ up }) => !partialOk.has(up.upload_id) && !uploadComplete(up))) {
    throw new WaitJobError(`waiting_for_upload:${meetingId}`, 'Part of the recording was damaged in upload and is being sent again from your device.');
  }

  // ── Assemble one canonical WAV per channel ──
  const byChannel = new Map<string, { session: SessionRow; up: CaptureUploadRow }[]>();
  for (const item of toAssemble) {
    const list = byChannel.get(item.up.channel_id) ?? [];
    list.push(item);
    byChannel.set(item.up.channel_id, list);
  }
  let done = 0;
  let assembledAny = false;
  const totalChannels = byChannel.size || 1;
  for (const [channelId, items] of byChannel) {
    const channel = getChannel(channelId);
    if (!channel) continue;
    const prior = latestCanonical(channelId);
    const priorData = assetData(prior);
    const sessionIds = items.map((i) => i.session.id);
    const alreadyAssembled = prior && sessionIds.every((id) => priorData.sessionIds?.includes(id));
    const empty = items.every(({ up }) => (up.expected_chunks ?? 0) === 0 && !partialOk.has(up.upload_id));
    if (alreadyAssembled && !empty) assembledAny = true;
    if (alreadyAssembled || empty) {
      db().tx(() => {
        for (const { up } of items) {
          db().run('UPDATE capture_uploads SET verified_at = COALESCE(verified_at, ?), assembled_asset_id = COALESCE(assembled_asset_id, ?) WHERE upload_id = ?', [now, prior?.id ?? null, up.upload_id]);
          transitionUpload(up.upload_id, 'verified', null, empty ? 'nothing_recorded' : 'already_assembled');
        }
      });
      continue;
    }
    ctx.progress({ progress: 0.15 + 0.65 * (done / totalChannels), stage: totalChannels > 1 ? `Preparing audio (${done + 1} of ${totalChannels})` : 'Preparing audio' });
    const chunks = items.flatMap(({ up }) =>
      uploadChunks(up.upload_id).map((c) => ({ absPath: absolutePath(c.rel_path), startSample: c.start_sample, samples: c.samples })),
    );
    const base = prior && priorData.startSample != null && fs.existsSync(absolutePath(prior.path)) ? { path: absolutePath(prior.path), startSample: priorData.startSample } : null;
    const assetId = newId();
    const dir = assetDir(meeting.owner_id, meeting.id);
    const out = path.join(dir, `${assetId}.wav`);
    const tmp = `${out}.tmp`;
    const res = assembleChannelWav(tmp, { base, chunks, sampleRate: CAPTURE.sampleRate });
    fs.renameSync(tmp, out);
    const baseEnd = base ? base.startSample + Math.round((prior!.duration_ms ?? 0) * 16) : -1;
    db().tx(() => {
      registerAsset({
        id: assetId,
        ownerId: meeting.owner_id,
        meetingId: meeting.id,
        role: 'canonical',
        mime: 'audio/wav',
        absPath: out,
        channelId,
        durationMs: samplesToMs(res.endSample - res.startSample),
        sampleRate: CAPTURE.sampleRate,
        channelsCount: 1,
        label: channel.device_label ?? (channel.kind === 'phone_mic' ? 'Phone microphone' : 'Microphone'),
        parentAssetId: prior?.id ?? null,
        data: {
          startSample: res.startSample,
          globalStartMs: samplesToMs(res.startSample),
          sessionIds: [...(priorData.sessionIds ?? []), ...sessionIds],
          uploadIds: items.map((i) => i.up.upload_id),
          holes: res.holes.length,
          overlapSamples: res.overlapSamples,
        },
      });
      db().run("UPDATE channels SET global_start_ms = ?, duration_ms = ?, status = 'complete' WHERE id = ?", [
        samplesToMs(res.startSample),
        samplesToMs(res.endSample - res.startSample),
        channelId,
      ]);
      for (const { up } of items) {
        db().run('UPDATE capture_uploads SET assembled_asset_id = ?, verified_at = ? WHERE upload_id = ?', [assetId, Date.now(), up.upload_id]);
        transitionUpload(up.upload_id, 'verified', null, 'assembled');
      }
      for (const h of res.holes) {
        if (h.endSample - h.startSample < CAPTURE.reportGapSamples || h.startSample <= baseEnd) continue;
        recordGap({ ownerId: meeting.owner_id, meetingId: meeting.id, channelId, startMs: samplesToMs(h.startSample), endMs: samplesToMs(h.endSample), reason: 'missing_audio' });
      }
      if (items.some(({ up }) => partialOk.has(up.upload_id))) {
        recordGap({ ownerId: meeting.owner_id, meetingId: meeting.id, channelId, startMs: samplesToMs(res.endSample), endMs: samplesToMs(res.endSample), reason: 'channel_lost' });
      }
    });
    for (const { up } of items) purgeChunkFiles(up.upload_id);
    assembledAny = true;
    done++;
    ctx.heartbeat();
  }

  // ── Duration, honest final states ──
  ctx.progress({ progress: 0.9, stage: 'Saving' });
  const totals = db().get<{ samples: number | null; end: number | null; peak: number | null }>(
    `SELECT SUM(c.samples) AS samples, MAX(c.start_sample + c.samples) AS end, MAX(c.peak) AS peak
       FROM capture_chunks c JOIN capture_uploads cu ON cu.upload_id = c.upload_id
      WHERE cu.meeting_id = ? AND cu.discarded_at IS NULL`,
    [meeting.id],
  );
  const durationMs = samplesToMs(totals?.end ?? 0);
  const recordedMs = samplesToMs(totals?.samples ?? 0);
  updateMeeting(meeting.id, { duration_ms: durationMs, ended_at: meeting.ended_at ?? host.ended_at ?? now });
  for (const s of sessions) notifySession(getSession(s.id) ?? s);

  if (recordedMs < CAPTURE.minProcessableMs) {
    if (meeting.lifecycle_state === 'active') updateMeeting(meeting.id, { status: 'failed' });
    throw new FatalJobError('too_short', 'This recording is too short to transcribe. It has been kept in your library.', false);
  }
  if ((totals?.peak ?? 0) < CAPTURE.meaningfulPeak) {
    if (meeting.lifecycle_state === 'active') updateMeeting(meeting.id, { status: 'failed' });
    throw new FatalJobError(
      'no_meaningful_audio',
      'No meaningful audio was detected — the microphone may have been muted or blocked. The recording has been kept.',
      false,
    );
  }
  if (!assembledAny) {
    // Nothing new reached the meeting audio (e.g. a discarded or empty resumed segment): no re-processing.
    return { durationMs, channels: 0, processed: false };
  }
  if (meeting.lifecycle_state !== 'active') {
    // Recently Discarded: audio is kept for restore, but nothing is processed or charged.
    log.info('capture.finalize_skipped_discarded', { meetingId: meeting.id });
    return { durationMs, channels: byChannel.size, processed: false };
  }
  onAudioReady(meeting.id, { reason: `capture:${host.id}` });
  log.info('capture.finalized', { meetingId: meeting.id, sessionId: host.id, channels: byChannel.size, durationMs });
  return { durationMs, channels: byChannel.size, processed: true };
}
