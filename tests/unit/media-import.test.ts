import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { absolutePath, listAssets } from '@/server/services/cs03-storage/media-store';
import { ApiError } from '@/server/lib/http';
import { detectSilences, generateTestWav, parseProbe, probe } from '@/server/services/cs06-media/ffmpeg';
import { planSections } from '@/server/services/cs06-media/sections';
import { readWavInfo, readWavSlice } from '@/server/services/cs06-media/wav';
import { completeImportUpload, createImport, getImport, runImportJob, validateImportFile } from '@/server/services/cs06-media/imports';
import { getUpload, receiveChunk, uploadView } from '@/server/services/cs06-media/uploads';
import { parseRange } from '@/server/services/cs06-media/stream';
import { storeTranscript } from '@/server/services/cs07-transcription/store';
import { IMPORT_LIMITS, formatForFilename } from '@/server/services/cs06-media/config';
import { makeUser } from '../helpers/factories';
import { jobCtx } from './media-helpers';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nudge-import-'));
const owner = makeUser({ name: 'Importer' });

describe('[APP02-F033] automatic sections at natural pauses (ffmpeg sine + anullsrc)', () => {
  it('detects the pauses in a generated recording and cuts sections inside them', { timeout: 60_000 }, async () => {
    const file = path.join(tmp, 'speechlike.wav');
    await generateTestWav(file, [{ tone: 300, sec: 4 }, { silenceSec: 1.5 }, { tone: 450, sec: 5 }, { silenceSec: 1.2 }, { tone: 350, sec: 4 }]);
    const info = readWavInfo(file);
    expect(info).toMatchObject({ sampleRate: 16_000, channels: 1, bitsPerSample: 16 });
    expect(info.durationMs).toBeGreaterThan(15_000);
    const silences = await detectSilences(file, { durationMs: info.durationMs });
    expect(silences).toHaveLength(2);
    expect(silences[0].startMs).toBeGreaterThan(3_900);
    expect(silences[0].startMs).toBeLessThan(4_200);
    const plan = planSections(info.durationMs, silences, { targetMs: 5_000, maxMs: 8_000, minMs: 2_000 });
    expect(plan.length).toBe(3);
    // Each cut lands inside a detected pause — no word is split.
    for (const s of plan.slice(0, -1)) expect(silences.some((x) => s.endMs > x.startMs && s.endMs < x.endMs)).toBe(true);
    // Slicing a section gives an exact standalone WAV.
    const slice = readWavSlice(file, plan[1].startMs, plan[1].endMs);
    expect(slice.toString('ascii', 0, 4)).toBe('RIFF');
    expect(slice.length - 44).toBe(Math.floor(((plan[1].endMs - plan[1].startMs) / 1000) * 16_000) * 2);
  });

  it('parses ffmpeg probe output for video containers (no ffprobe in ffmpeg-static)', () => {
    const p = parseProbe(`Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'x.mp4':
  Duration: 01:02:03.50, start: 0.000000, bitrate: 1200 kb/s
  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p, 1280x720, 1000 kb/s, 30 fps
  Stream #0:1[0x2](und): Audio: aac (LC) (mp4a / 0x6134706D), 44100 Hz, stereo, fltp, 128 kb/s (default)`);
    expect(p).toMatchObject({ container: 'mov', durationMs: 3_723_500, bitrateKbps: 1200, hasAudio: true, hasVideo: true });
    expect(p.streams[1]).toMatchObject({ type: 'audio', codec: 'aac', sampleRate: 44100, channels: 2 });
  });
});

describe('[APP01-F014][APP01-F015] import limits and formats', () => {
  it('accepts every listed format and enforces the configurable size targets', () => {
    for (const ext of ['mp3', 'm4a', 'wav', 'flac', 'aac', 'ogg', 'opus', 'amr', '3gp', 'mp4', 'mov', 'mkv', 'webm', 'avi', 'wmv', 'mpeg', 'mpg', 'm4v']) {
      expect(formatForFilename(`a.${ext.toUpperCase()}`)?.ext).toBe(ext);
    }
    expect(() => validateImportFile('notes.pdf', 10, false)).toThrow(ApiError);
    expect(() => validateImportFile('big.mp4', IMPORT_LIMITS.perFileBytes + 1, false)).toThrow(/Advanced mode/);
    expect(validateImportFile('big.mp4', IMPORT_LIMITS.perFileBytes + 1, true).ext).toBe('mp4');
    expect(() => validateImportFile('huge.mp4', IMPORT_LIMITS.perFileAdvancedBytes + 1, true)).toThrow(ApiError);
    expect(IMPORT_LIMITS.perBatchBytes).toBe(50 * 1024 ** 3);
  });
});

describe('[APP02-F033] one recording in, one meeting out — chunked resumable upload → media.import', () => {
  it('uploads in chunks (idempotent, corrupt chunk rejected), extracts canonical audio, sections it and hands off to on-device transcription', { timeout: 120_000 }, async () => {
    // A stereo M4A-like source: ffmpeg must extract audio from a container (AAC in MP4).
    const wav = path.join(tmp, 'meeting.wav');
    await generateTestWav(wav, [{ tone: 300, sec: 3 }, { silenceSec: 1 }, { tone: 500, sec: 3 }]);
    const src = path.join(tmp, 'Team sync.m4a');
    const { runFfmpeg } = await import('@/server/services/cs06-media/ffmpeg');
    await runFfmpeg(['-y', '-i', wav, '-ac', '2', '-c:a', 'aac', '-b:a', '64k', src]);
    const bytes = fs.readFileSync(src);

    const { import: imp, upload } = createImport({ ownerId: owner.id, filename: 'Team sync.m4a', mime: 'audio/mp4', bytes: bytes.length, engine: 'browser-whisper:base.en', language: 'en', preview: { durationMs: 7000 } });
    expect(imp.state).toBe('uploading');
    // Small files are a single chunk; split into two by using a smaller chunk size for the test.
    db().run('UPDATE upload_sessions SET chunk_size = ? WHERE id = ?', [Math.ceil(bytes.length / 2), upload.id]);
    const u = getUpload(upload.id)!;
    const c0 = bytes.subarray(0, u.chunk_size);
    const c1 = bytes.subarray(u.chunk_size);
    const sha = (b: Buffer) => crypto.createHash('sha256').update(b).digest('hex');
    expect(() => receiveChunk(getUpload(u.id)!, 1, new Uint8Array(c1), sha(c0))).toThrow(/checksum/);
    receiveChunk(getUpload(u.id)!, 1, new Uint8Array(c1), sha(c1));
    expect(uploadView(getUpload(u.id)!).missing).toEqual([0]);
    expect(() => completeImportUpload(imp.id, owner.id)).toThrow(/not arrived/);
    receiveChunk(getUpload(u.id)!, 0, new Uint8Array(c0), sha(c0));
    expect(receiveChunk(getUpload(u.id)!, 0, new Uint8Array(c0), sha(c0)).duplicate).toBe(true);

    const done = completeImportUpload(imp.id, owner.id);
    const again = completeImportUpload(imp.id, owner.id);
    expect(again.meetingId).toBe(done.meetingId);
    expect(again.jobId).toBe(done.jobId);

    const ctx = jobCtx('media.import', { importId: imp.id }, owner.id, done.meetingId, done.jobId);
    const res = (await runImportJob(ctx)) as { meetingId: string; channels: number; sections: number };
    expect(res).toMatchObject({ meetingId: done.meetingId, channels: 1 });

    const meetings = db().all<{ id: string; source: string }>("SELECT id, source FROM meetings WHERE owner_id = ? AND source = 'imported'", [owner.id]);
    expect(meetings).toHaveLength(1);
    const m = getMeeting(done.meetingId)!;
    expect(m.source).toBe('imported');
    expect(m.status).toBe('awaiting_device_transcription');
    expect(m.duration_ms).toBeGreaterThan(6_500);
    const original = listAssets(m.id, ['original']);
    const canonical = listAssets(m.id, ['canonical']);
    expect(original).toHaveLength(1);
    expect(fs.readFileSync(absolutePath(original[0].path)).equals(bytes)).toBe(true);
    expect(original[0].sha256).toBe(sha(bytes));
    expect(canonical).toHaveLength(1);
    expect(canonical[0]).toMatchObject({ mime: 'audio/wav', sample_rate: 16_000, channels_count: 1, parent_asset_id: original[0].id });
    expect(canonical[0].peaks_path).toBeTruthy();
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM media_sections WHERE meeting_id = ?', [m.id])!.n).toBe(res.sections);
    expect(getImport(imp.id)!.state).toBe('awaiting_device');
    expect(getUpload(u.id)!.status).toBe('verified');

    // Idempotent re-run (crash recovery): nothing duplicated.
    await runImportJob(ctx);
    expect(listAssets(m.id, ['canonical'])).toHaveLength(1);
    expect(listAssets(m.id, ['original'])).toHaveLength(1);

    // The consolidated transcript completes the import.
    storeTranscript({ meetingId: m.id, ownerId: owner.id, engine: 'browser-whisper:base.en', kind: 'post', origin: 'engine', language: 'en', durationMs: m.duration_ms, segments: [{ segKey: 's1', channelId: null, speakerKey: null, startMs: 0, endMs: 2000, text: 'Hello' }], createdBy: owner.id });
    expect(getImport(imp.id)!.state).toBe('completed');
    expect((await probe(absolutePath(canonical[0].path))).durationMs).toBeGreaterThan(6_500);
  });

  it('fails honestly for a file without an audio track', { timeout: 60_000 }, async () => {
    const txt = Buffer.from('not media at all');
    const { import: imp, upload } = createImport({ ownerId: owner.id, filename: 'broken.mp3', mime: 'audio/mpeg', bytes: txt.length, engine: 'browser-whisper:base.en', language: 'en' });
    receiveChunk(getUpload(upload.id)!, 0, new Uint8Array(txt), null);
    const done = completeImportUpload(imp.id, owner.id);
    const err = await runImportJob(jobCtx('media.import', { importId: imp.id }, owner.id, done.meetingId, done.jobId)).catch((e) => e);
    expect(err).toHaveProperty('code');
    expect(getImport(imp.id)!.state).toBe('failed');
    expect(getImport(imp.id)!.error_hint).toBeTruthy();
  });
});

describe('[APP01-F021] media streaming supports HTTP Range for seeking', () => {
  it('parses byte ranges', () => {
    expect(parseRange('bytes=0-99', 1000)).toEqual({ start: 0, end: 99 });
    expect(parseRange('bytes=900-', 1000)).toEqual({ start: 900, end: 999 });
    expect(parseRange('bytes=-100', 1000)).toEqual({ start: 900, end: 999 });
    expect(parseRange('bytes=2000-', 1000)).toBe('unsatisfiable');
    expect(parseRange(null, 1000)).toBeNull();
  });
});
