import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, badRequest, notFound } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { publish } from '@/server/lib/events';
import { canTransition, recordTransition } from '@/server/services/cs02-core/state-registry';
import { createMeeting, getMeeting, updateMeeting } from '@/server/services/cs02-core/meetings';
import { absolutePath, assetDir, extFor, getAsset, listAssets } from '@/server/services/cs03-storage/media-store';
import { cancelJob, enqueue, getJob, resumeJob } from '@/server/services/cs05-processing/queue';
import { JOB_KINDS, onAudioReady } from '@/server/services/cs05-processing/pipeline';
import { FatalJobError, type JobContext } from '@/server/jobs/types';
import { getEngine, isOnDevice } from '@/client/transcription/engines';
import { CANONICAL, IMPORT_LIMITS, SECTIONING, formatForFilename, maxFileBytes } from './config';
import { FfmpegError, probe, toCanonicalWav, type ProbeResult } from './ffmpeg';
import { assetSilences, createChannel, ensurePeaks, listChannels, registerMediaAsset } from './assets';
import { planSections } from './sections';
import { createUpload, finishUpload, getOwnedUpload, getUpload, markVerified, uploadTempPath, uploadView } from './uploads';
import { readWavInfo } from './wav';
import { assessAsset, setEnhancementState } from './enhance';

/**
 * Intelligent large media import (APP01-F014, APP01-F015 batch, APP02-F033).
 * One recording in, one meeting out (source 'imported'); natural-pause sections stay internal.
 * State follows the `import` machine in lib/states.ts.
 */
export interface ImportRow {
  id: string;
  owner_id: string;
  batch_id: string | null;
  upload_id: string | null;
  meeting_id: string | null;
  job_id: string | null;
  filename: string;
  title: string | null;
  mime: string | null;
  ext: string;
  total_bytes: number;
  advanced: number;
  split_channels: number;
  engine: string;
  language: string;
  state: string;
  preview_json: string | null;
  probe_json: string | null;
  error_code: string | null;
  error_hint: string | null;
  created_at: number;
  updated_at: number;
}

export interface ClientPreview {
  durationMs?: number | null;
  lastModified?: number | null;
  hasVideo?: boolean | null;
}

export function getImport(id: string) {
  return db().get<ImportRow>('SELECT * FROM media_imports WHERE id = ?', [id]);
}

export function getOwnedImport(id: string, ownerId: string) {
  const r = getImport(id);
  if (!r || r.owner_id !== ownerId) throw notFound('Import not found');
  return r;
}

export function listImports(ownerId: string, limit = 50) {
  return db().all<ImportRow>('SELECT * FROM media_imports WHERE owner_id = ? ORDER BY created_at DESC LIMIT ?', [ownerId, limit]);
}

function setImportState(r: ImportRow, to: string, extra: Partial<Pick<ImportRow, 'error_code' | 'error_hint' | 'meeting_id' | 'job_id' | 'probe_json'>> = {}) {
  const cur = getImport(r.id)!;
  if (cur.state !== to) {
    if (!canTransition('import', cur.state, to)) return cur;
    recordTransition('import', r.id, cur.state, to, cur.owner_id);
  }
  const fields: Record<string, string | number | null> = { state: to, updated_at: Date.now(), ...extra };
  const keys = Object.keys(fields);
  db().run(`UPDATE media_imports SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, [...keys.map((k) => fields[k]), r.id]);
  const updated = getImport(r.id)!;
  publish(updated.owner_id, 'meeting.updated', { meetingId: updated.meeting_id, fields: ['import'], importId: updated.id });
  return updated;
}

// ───────────────────────── Create ─────────────────────────
export function createBatch(ownerId: string, files: { bytes: number }[]) {
  const total = files.reduce((a, f) => a + f.bytes, 0);
  if (total > IMPORT_LIMITS.perBatchBytes) {
    throw new ApiError(413, 'batch_too_large', 'This batch is larger than the batch limit.', { limitBytes: IMPORT_LIMITS.perBatchBytes, totalBytes: total });
  }
  const id = newId();
  db().run('INSERT INTO media_import_batches (id, owner_id, file_count, total_bytes, created_at) VALUES (?, ?, ?, ?, ?)', [id, ownerId, files.length, total, Date.now()]);
  return { id, totalBytes: total, fileCount: files.length };
}

export interface CreateImportInput {
  ownerId: string;
  filename: string;
  mime: string | null;
  bytes: number;
  engine: string;
  language: string;
  title?: string | null;
  advanced?: boolean;
  splitChannels?: boolean;
  batchId?: string | null;
  preview?: ClientPreview;
}

export function validateImportFile(name: string, bytes: number, advanced: boolean) {
  const fmt = formatForFilename(name);
  if (!fmt) throw new ApiError(415, 'unsupported_format', 'This file type is not supported. Use an audio or video file such as MP3, M4A, WAV or MP4.');
  if (bytes <= 0) throw badRequest('The file is empty.');
  const max = maxFileBytes(advanced);
  if (bytes > max) {
    throw new ApiError(413, 'file_too_large', advanced ? 'This file is larger than the Advanced mode limit.' : 'This file is larger than the standard limit. Turn on Advanced mode for larger files.', {
      limitBytes: max,
    });
  }
  return fmt;
}

export function createImport(input: CreateImportInput) {
  const fmt = validateImportFile(input.filename, input.bytes, !!input.advanced);
  if (!getEngine(input.engine)) throw badRequest('Unknown transcription engine');
  if (input.batchId) {
    const b = db().get<{ owner_id: string; total_bytes: number }>('SELECT owner_id, total_bytes FROM media_import_batches WHERE id = ?', [input.batchId]);
    if (!b || b.owner_id !== input.ownerId) throw notFound('Batch not found');
    const used = db().get<{ s: number }>('SELECT COALESCE(SUM(total_bytes), 0) AS s FROM media_imports WHERE batch_id = ?', [input.batchId])?.s ?? 0;
    if (used + input.bytes > IMPORT_LIMITS.perBatchBytes) throw new ApiError(413, 'batch_too_large', 'This batch is larger than the batch limit.', { limitBytes: IMPORT_LIMITS.perBatchBytes });
  }
  const upload = createUpload({ ownerId: input.ownerId, purpose: 'import', filename: input.filename, mime: input.mime, totalBytes: input.bytes });
  const id = newId();
  const now = Date.now();
  db().run(
    `INSERT INTO media_imports (id, owner_id, batch_id, upload_id, filename, title, mime, ext, total_bytes, advanced, split_channels, engine, language, state, preview_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'preview', ?, ?, ?)`,
    [
      id,
      input.ownerId,
      input.batchId ?? null,
      upload.id,
      input.filename.slice(0, 255),
      input.title?.trim().slice(0, 200) || null,
      input.mime,
      fmt.ext,
      input.bytes,
      input.advanced ? 1 : 0,
      input.splitChannels ? 1 : 0,
      input.engine,
      input.language || 'en',
      JSON.stringify(input.preview ?? {}),
      now,
      now,
    ],
  );
  recordTransition('import', id, null, 'preview', input.ownerId);
  const row = setImportState(getImport(id)!, 'uploading');
  return { import: row, upload };
}

export function titleFromFilename(name: string) {
  return (
    name
      .replace(/\.[a-z0-9]{2,5}$/i, '')
      .replace(/[_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 200) || 'Imported recording'
  );
}

/** All chunks arrived → one meeting is created and the import job is queued (idempotent). */
export function completeImportUpload(importId: string, ownerId: string) {
  const r = getOwnedImport(importId, ownerId);
  if (!r.upload_id) throw badRequest('This import has no upload');
  const u = getOwnedUpload(r.upload_id, ownerId);
  finishUpload(u);
  let meetingId = r.meeting_id;
  if (!meetingId) {
    const preview = (r.preview_json ? JSON.parse(r.preview_json) : {}) as ClientPreview;
    const started = preview.lastModified && preview.lastModified < Date.now() && preview.lastModified > Date.UTC(2000, 0, 1) ? preview.lastModified : Date.now();
    const m = createMeeting({
      ownerId,
      source: 'imported',
      title: r.title ?? titleFromFilename(r.filename),
      titleSource: r.title ? 'user' : 'fallback',
      sourceDetail: r.ext.toUpperCase(),
      processingMode: isOnDevice(r.engine) ? 'on_device' : 'cloud',
      startedAt: started,
      status: 'processing',
      language: r.language,
    });
    updateMeeting(m.id, { transcription_engine: r.engine });
    meetingId = m.id;
    db().run('UPDATE media_imports SET meeting_id = ?, updated_at = ? WHERE id = ?', [meetingId, Date.now(), r.id]);
    db().run('UPDATE upload_sessions SET meeting_id = ? WHERE id = ?', [meetingId, u.id]);
  }
  const job = enqueue({
    kind: JOB_KINDS.importMedia,
    userId: ownerId,
    meetingId,
    lane: 'media',
    payload: { importId: r.id },
    idempotencyKey: `import:${r.id}`,
  });
  db().run('UPDATE media_imports SET job_id = ?, updated_at = ? WHERE id = ?', [job.id, Date.now(), r.id]);
  return { import: getImport(r.id)!, meetingId, jobId: job.id };
}

export function importView(r: ImportRow) {
  const job = r.job_id ? getJob(r.job_id) : undefined;
  const u = r.upload_id ? getUpload(r.upload_id) : undefined;
  const sections = r.meeting_id ? (db().get<{ n: number }>('SELECT COUNT(*) AS n FROM media_sections WHERE meeting_id = ?', [r.meeting_id])?.n ?? 0) : 0;
  return {
    id: r.id,
    batchId: r.batch_id,
    meetingId: r.meeting_id,
    filename: r.filename,
    title: r.title,
    format: r.ext.toUpperCase(),
    totalBytes: r.total_bytes,
    engine: r.engine,
    language: r.language,
    advanced: !!r.advanced,
    state: r.state,
    errorCode: r.error_code,
    errorHint: r.error_hint,
    probe: r.probe_json ? (JSON.parse(r.probe_json) as ProbeResult) : null,
    sections,
    upload: u ? uploadView(u) : null,
    job: job ? { id: job.id, status: job.status, progress: job.progress, stage: job.stage, waitReason: job.wait_reason, hint: job.last_error_hint, errorCode: job.last_error_code } : null,
    createdAt: r.created_at,
  };
}

/** Called by transcript storage: consolidated transcript stored → import complete. */
export function onImportTranscriptStored(meetingId: string) {
  const r = db().get<ImportRow>("SELECT * FROM media_imports WHERE meeting_id = ? AND state IN ('transcribing','awaiting_device','needs_approval','consolidating')", [meetingId]);
  if (!r) return;
  let cur = r;
  if (cur.state === 'needs_approval') cur = setImportState(cur, 'consolidating');
  if (cur.state !== 'consolidating') cur = setImportState(cur, 'consolidating');
  setImportState(cur, 'completed', { error_code: null, error_hint: null });
}

/** The cloud job found sections it could not transcribe: ask before storing a partial transcript. */
export function onImportNeedsApproval(meetingId: string, hint: string) {
  const r = db().get<ImportRow>("SELECT * FROM media_imports WHERE meeting_id = ? AND state = 'transcribing'", [meetingId]);
  if (r) setImportState(r, 'needs_approval', { error_code: 'partial_needs_approval', error_hint: hint });
}

/** User approves a partial transcript with labelled gaps (APP02-F033 "partial only with approval"). */
export function approvePartial(meetingId: string, ownerId: string) {
  const run = db().get<{ id: string; job_id: string | null }>("SELECT id, job_id FROM stt_runs WHERE meeting_id = ? AND owner_id = ? AND status = 'needs_approval' ORDER BY created_at DESC LIMIT 1", [meetingId, ownerId]);
  if (!run) throw notFound('Nothing is waiting for approval');
  db().run("UPDATE stt_runs SET partial_approved = 1, status = 'running', updated_at = ? WHERE id = ?", [Date.now(), run.id]);
  const r = db().get<ImportRow>("SELECT * FROM media_imports WHERE meeting_id = ? AND state = 'needs_approval'", [meetingId]);
  if (r) setImportState(r, 'transcribing', { error_code: null, error_hint: null });
  if (run.job_id) resumeJob(run.job_id, ownerId);
  return { ok: true };
}

/** Cancel an import: an unfinished upload is discarded (temp file removed); a running job is cancelled. */
export function cancelImport(importId: string, ownerId: string) {
  const r = getOwnedImport(importId, ownerId);
  if (r.job_id) {
    cancelJob(r.job_id, ownerId);
  }
  if (r.state === 'uploading' || r.state === 'preview') {
    if (r.upload_id) {
      try {
        fs.rmSync(uploadTempPath(r.upload_id), { force: true });
      } catch {
        /* already gone */
      }
      db().run('DELETE FROM upload_chunks WHERE upload_id = ?', [r.upload_id]);
    }
    setImportState(r, 'failed', { error_code: 'cancelled', error_hint: 'You cancelled this import.' });
  } else if (!['completed', 'failed'].includes(r.state)) {
    setImportState(r, 'failed', { error_code: 'cancelled', error_hint: 'You cancelled processing. The original file is kept with the meeting.' });
  }
  return getImport(r.id)!;
}

// ───────────────────────── Job: media.import ─────────────────────────
function throttle(fn: (p: number, stage: string) => void, ms = 1000) {
  let last = 0;
  return (p: number, stage: string) => {
    const now = Date.now();
    if (now - last >= ms) {
      last = now;
      fn(p, stage);
    }
  };
}

function mapFfmpeg(err: unknown): Error {
  if (err instanceof FfmpegError) {
    if (err.code === 'ffmpeg_missing') return new FatalJobError('ffmpeg_missing', 'Audio conversion is not available on this server (ffmpeg was not found).', true);
    if (err.code === 'no_audio') return new FatalJobError('no_audio_track', 'This file has no audio track we can read.', false);
    if (err.code === 'ffmpeg_failed') return new FatalJobError('conversion_failed', 'We could not read the audio in this file. It may be damaged or use an unsupported codec.', true);
  }
  return err as Error;
}

export async function runImportJob(ctx: JobContext) {
  const importId = String(ctx.payload.importId ?? '');
  const r = getImport(importId);
  if (!r || !r.meeting_id) throw new FatalJobError('import_missing', 'This import no longer exists.', false);
  const meeting = getMeeting(r.meeting_id);
  if (!meeting || meeting.lifecycle_state !== 'active') throw new FatalJobError('meeting_unavailable', 'The meeting for this import was discarded.', false);
  try {
    return await importSteps(ctx, r, meeting.id);
  } catch (err) {
    const mapped = mapFfmpeg(err);
    if (mapped instanceof FatalJobError || ctx.job.attempts >= ctx.job.max_attempts) {
      const code = mapped instanceof FatalJobError ? mapped.code : 'import_failed';
      const hint = mapped instanceof FatalJobError ? mapped.hint : 'The import failed after several attempts.';
      setImportState(getImport(r.id)!, 'failed', { error_code: code, error_hint: hint });
      updateMeeting(meeting.id, { status: 'failed' });
    }
    if (!(mapped instanceof FatalJobError)) log.errorOf('import.step_failed', err, { importId: r.id });
    throw mapped;
  }
}

async function importSteps(ctx: JobContext, r: ImportRow, meetingId: string) {
  const report = throttle((progress, stage) => ctx.progress({ progress, stage }));
  let cur = getImport(r.id)!;
  if (cur.state === 'failed') cur = setImportState(cur, 'extracting');
  if (cur.state === 'uploading') cur = setImportState(cur, 'extracting');
  ctx.progress({ progress: 0.02, stage: 'Checking the file' });

  // 1) Original asset (kept untouched — APP01-F025). Integrity is verified with a streamed sha256.
  let original = listAssets(meetingId, ['original'])[0];
  if (!original) {
    const u = getUpload(r.upload_id!)!;
    const dest = path.join(assetDir(r.owner_id, meetingId), `${r.id}-original.${extFor(r.mime ?? '', r.filename)}`);
    const tmp = uploadTempPath(u.id);
    if (fs.existsSync(tmp)) fs.renameSync(tmp, dest);
    if (!fs.existsSync(dest)) throw new FatalJobError('upload_missing', 'The uploaded file is no longer available. Please import it again.', false);
    if (fs.statSync(dest).size !== r.total_bytes) throw new FatalJobError('upload_size_mismatch', 'The uploaded file is incomplete. Please import it again.', true);
    original = await registerMediaAsset({
      ownerId: r.owner_id,
      meetingId,
      role: 'original',
      mime: r.mime || 'application/octet-stream',
      absPath: dest,
      label: r.filename,
      data: { importId: r.id },
    });
    markVerified(u.id, original.id, original.sha256 ?? '');
  }
  ctx.heartbeat();

  // 2) Probe (duration, streams) — ffmpeg-static has no ffprobe.
  const info = await probe(absolutePath(original.path), ctx.signal);
  db().run('UPDATE media_imports SET probe_json = ?, updated_at = ? WHERE id = ?', [JSON.stringify(info), Date.now(), r.id]);
  if (!info.hasAudio) throw new FfmpegError('no_audio', 1, '');
  const audio = info.streams.find((s) => s.type === 'audio');
  const split = !!r.split_channels && (audio?.channels ?? 1) >= 2;
  const channelCount = split ? 2 : 1;

  // 3) Extract → canonical 16 kHz mono WAV per channel (stereo split is an Advanced option).
  let channels = listChannels(meetingId);
  while (channels.length < channelCount) {
    createChannel({ meetingId, kind: 'import', label: split ? (channels.length === 0 ? 'Left channel' : 'Right channel') : 'Imported audio', sampleRate: CANONICAL.sampleRate, ownerUserId: r.owner_id });
    channels = listChannels(meetingId);
  }
  const total = info.durationMs ?? 0;
  const canonicals = [];
  for (let i = 0; i < channelCount; i++) {
    const ch = channels[i];
    let canon = listAssets(meetingId, ['canonical']).find((a) => a.channel_id === ch.id);
    if (!canon) {
      const out = path.join(assetDir(r.owner_id, meetingId), `${r.id}-ch${i}.wav`);
      await toCanonicalWav(absolutePath(original.path), out, {
        channel: split ? i : undefined,
        signal: ctx.signal,
        onProgressMs: (ms) => report(0.05 + 0.6 * ((i + (total ? Math.min(1, ms / total) : 0)) / channelCount), `Extracting audio${channelCount > 1 ? ` (channel ${i + 1} of ${channelCount})` : ''}`),
      });
      const wav = readWavInfo(out);
      canon = await registerMediaAsset({
        ownerId: r.owner_id,
        meetingId,
        role: 'canonical',
        mime: CANONICAL.mime,
        absPath: out,
        channelId: ch.id,
        durationMs: wav.durationMs,
        sampleRate: wav.sampleRate,
        channelsCount: wav.channels,
        parentAssetId: original.id,
        label: split ? `Canonical audio · ${ch.device_label}` : 'Canonical audio',
      });
      db().run('UPDATE channels SET duration_ms = ? WHERE id = ?', [wav.durationMs, ch.id]);
    }
    canonicals.push(canon);
    ctx.heartbeat();
  }
  const durationMs = Math.max(...canonicals.map((c) => c.duration_ms ?? 0));
  const m = getMeeting(meetingId)!;
  updateMeeting(meetingId, { duration_ms: durationMs, ended_at: (m.started_at ?? Date.now()) + durationMs });

  // 4) Natural-pause sections (internal units, never separate meetings).
  cur = getImport(r.id)!;
  if (cur.state === 'extracting') cur = setImportState(cur, 'sectioning');
  ctx.progress({ progress: 0.7, stage: 'Finding natural pauses' });
  for (const canon of canonicals) {
    const silences = await assetSilences(canon, ctx.signal);
    const have = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM media_sections WHERE asset_id = ?', [canon.id])?.n ?? 0;
    if (!have) {
      const plan = planSections(canon.duration_ms ?? 0, silences, SECTIONING);
      db().tx(() => {
        for (const s of plan) {
          db().run(
            'INSERT OR IGNORE INTO media_sections (id, meeting_id, asset_id, channel_id, idx, start_ms, end_ms, cut_reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [newId(), meetingId, canon.id, canon.channel_id, s.idx, s.startMs, s.endMs, s.cutReason, Date.now()],
          );
        }
      });
    }
    ctx.heartbeat();
  }

  // 5) Waveform + Audio Health Assessment (APP09-F001 integrates import). Never blocks the import.
  ctx.progress({ progress: 0.82, stage: 'Preparing the waveform' });
  for (const canon of canonicals) {
    try {
      ensurePeaks(getAsset(canon.id)!);
    } catch (err) {
      log.errorOf('import.peaks_failed', err, { importId: r.id });
    }
  }
  ctx.progress({ progress: 0.9, stage: 'Checking audio health' });
  try {
    setEnhancementState(meetingId, 'assessing', null, 'import');
    let poor = false;
    for (const canon of canonicals) poor = (await assessAsset(getAsset(canon.id)!, ctx.signal)).verdict !== 'good' || poor;
    setEnhancementState(meetingId, poor ? 'assessed' : 'skipped', null, 'import');
  } catch (err) {
    if (ctx.signal.aborted) throw err;
    setEnhancementState(meetingId, 'failed', null, 'import');
    log.errorOf('import.assess_failed', err, { importId: r.id });
  }

  // 6) Phased transcription hand-off (CS-05 pipeline → CS-07).
  cur = getImport(r.id)!;
  const device = isOnDevice(r.engine);
  if (cur.state === 'sectioning') cur = setImportState(cur, device ? 'awaiting_device' : 'transcribing');
  onAudioReady(meetingId, { engine: r.engine, reason: `import:${r.id}` });
  return { meetingId, durationMs, channels: channelCount, sections: db().get<{ n: number }>('SELECT COUNT(*) AS n FROM media_sections WHERE meeting_id = ?', [meetingId])?.n ?? 0 };
}

