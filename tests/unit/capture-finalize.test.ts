import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { makeUser } from '../helpers/factories';
import { CONSENT_WORDING } from '@/server/services/cs14-consent-privacy/consent-gate';
import { changeSessionState, createRecordingSession, getSession, sessionChannel, type SessionRow } from '@/server/services/cs04-capture/sessions';
import { putChunk, sha256Hex } from '@/server/services/cs04-capture/chunks';
import { assembleChannelWav, readWavInfo, wavHeader } from '@/server/services/cs04-capture/wav';
import { absolutePath, listAssets } from '@/server/services/cs03-storage/media-store';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { enqueue, getJob, type JobRow } from '@/server/services/cs05-processing/queue';
import { drainForTests } from '@/server/services/cs05-processing/worker';
import { controlJob, jobView } from '@/server/services/cs05-processing/diagnostics';
import '@/server/services/cs04-capture/jobs';

const consent = { wordingVersion: CONSENT_WORDING.version };
let n = 0;
const rid = () => `fin${Date.now().toString(36)}x${++n}`;

function tone(samples: number, amp = 3000) {
  const b = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++) b.writeInt16LE(Math.round(amp * Math.sin((2 * Math.PI * 440 * i) / 16000)), i * 2);
  return b;
}

function startHost(userId: string) {
  const s = createRecordingSession({ userId, mode: 'new', clientRequestId: rid(), consent, deviceKind: 'computer', allowConcurrent: true });
  return changeSessionState(userId, s.id, { to: 'recording', tMs: 0 });
}

function put(s: SessionRow, seq: number, body: Buffer, startSample: number) {
  const ch = sessionChannel(s.id)!;
  return putChunk({ userId: s.owner_id, sessionId: s.id, channelId: ch.id, seq, startSample, sha256: sha256Hex(body), body });
}

function save(s: SessionRow, chunkCount: number, sampleCount: number) {
  return changeSessionState(s.owner_id, s.id, { to: 'saved', channels: [{ channelId: sessionChannel(s.id)!.id, chunkCount, sampleCount }] });
}

function finalizeJob(meetingId: string) {
  return db().get<JobRow>("SELECT * FROM jobs WHERE meeting_id = ? AND kind = 'capture.finalize' ORDER BY created_at DESC LIMIT 1", [meetingId])!;
}

function wavSamples(file: string) {
  const info = readWavInfo(file);
  const buf = fs.readFileSync(file).subarray(info.dataOffset, info.dataOffset + info.dataBytes);
  return { info, buf };
}

describe('[APP01-F007] capture.finalize assembles canonical audio', () => {
  it('builds one 16 kHz mono 16-bit WAV per channel, sets duration and hands over to transcription', async () => {
    const u = makeUser();
    const host = startHost(u.id);
    const a = tone(4000);
    put(host, 0, a, 0);
    put(host, 2, tone(4000, 2000), 8000);
    put(host, 1, tone(4000, 1000), 4000);
    // A phone joins as a second channel and has a 0.25 s hole (network glitch): it stays silent.
    const phone = createRecordingSession({ userId: u.id, mode: 'join', clientRequestId: rid(), consent, deviceKind: 'phone', hostSessionId: host.id });
    changeSessionState(u.id, phone.id, { to: 'recording' });
    put(getSession(phone.id)!, 0, tone(4000), 1600);
    put(getSession(phone.id)!, 1, tone(4000), 9600);
    changeSessionState(u.id, phone.id, { to: 'saved', channels: [{ channelId: sessionChannel(phone.id)!.id, chunkCount: 2, sampleCount: 8000 }] });
    save(host, 3, 12000);

    await drainForTests();
    const job = finalizeJob(host.meeting_id);
    expect(job.status).toBe('completed');
    expect(job.progress).toBe(1);

    const assets = listAssets(host.meeting_id, ['canonical']);
    expect(assets).toHaveLength(2);
    const hostAsset = assets.find((x) => x.channel_id === sessionChannel(host.id)!.id)!;
    const { info, buf } = wavSamples(absolutePath(hostAsset.path));
    expect(info).toMatchObject({ sampleRate: 16000, channels: 1, bitsPerSample: 16, dataBytes: 24000 });
    expect(buf.subarray(0, 8000).equals(a)).toBe(true);
    expect(hostAsset.duration_ms).toBe(750);

    const phoneAsset = assets.find((x) => x.channel_id === sessionChannel(phone.id)!.id)!;
    const p = wavSamples(absolutePath(phoneAsset.path));
    expect(p.info.dataBytes).toBe((9600 + 4000 - 1600) * 2);
    expect(p.buf.subarray(8000, 16000).every((b) => b === 0)).toBe(true);
    expect(JSON.parse(phoneAsset.data_json!)).toMatchObject({ startSample: 1600, globalStartMs: 100 });

    const m = getMeeting(host.meeting_id)!;
    expect(m.duration_ms).toBe(Math.round(13600 / 16));
    expect(m.status).toBe('awaiting_device_transcription'); // default on-device engine (onAudioReady)
    const ups = db().all<{ status: string }>("SELECT status FROM upload_sessions WHERE meeting_id = ? AND purpose = 'recording'", [host.meeting_id]);
    expect(ups.every((x) => x.status === 'verified')).toBe(true);
    const chunkFiles = db().all<{ rel_path: string }>('SELECT c.rel_path FROM capture_chunks c JOIN capture_uploads cu ON cu.upload_id = c.upload_id WHERE cu.meeting_id = ?', [host.meeting_id]);
    expect(chunkFiles.every((c) => !fs.existsSync(absolutePath(c.rel_path)))).toBe(true);
    expect(db().get("SELECT 1 FROM lineage_edges WHERE from_kind = 'meeting' AND from_id = ? AND to_kind = 'media_asset' AND to_id = ?", [m.id, hostAsset.id])).toBeTruthy();
  });

  it('waits for missing chunks (Waiting for Connection) and continues when they arrive', async () => {
    const u = makeUser();
    const s = startHost(u.id);
    put(s, 0, tone(16000), 0);
    save(s, 2, 32000);
    await drainForTests();
    let job = finalizeJob(s.meeting_id);
    expect(job.status).toBe('waiting');
    expect(job.wait_reason).toBe(`waiting_for_upload:${s.meeting_id}`);
    expect(jobView(job).displayState).toBe('waiting_for_connection');
    expect(jobView(job).eta.state).toBe('none');
    put(getSession(s.id)!, 1, tone(16000), 16000);
    expect(getJob(job.id)!.status).toBe('pending');
    await drainForTests();
    job = finalizeJob(s.meeting_id);
    expect(job.status).toBe('completed');
    expect(getMeeting(s.meeting_id)!.duration_ms).toBe(2000);
  });

  it('re-assembles after a resume, with lineage to the earlier canonical audio (APP07-F023)', async () => {
    const u = makeUser();
    const s = startHost(u.id);
    put(s, 0, tone(8000), 0);
    save(s, 1, 8000);
    await drainForTests();
    const first = listAssets(s.meeting_id, ['canonical'])[0];
    const r = createRecordingSession({ userId: u.id, mode: 'resume', resumeMeetingId: s.meeting_id, clientRequestId: rid(), consent, deviceKind: 'computer' });
    changeSessionState(u.id, r.id, { to: 'recording', tMs: 500 });
    put(getSession(r.id)!, 0, tone(8000, 1500), 8000);
    save(getSession(r.id)!, 1, 8000);
    await drainForTests();
    const all = listAssets(s.meeting_id, ['canonical']);
    expect(all).toHaveLength(2);
    const second = all.find((x) => x.id !== first.id)!;
    expect(second.parent_asset_id).toBe(first.id);
    expect(readWavInfo(absolutePath(second.path)).dataBytes).toBe(16000 * 2);
    expect(JSON.parse(second.data_json!).sessionIds).toEqual([s.id, r.id]);
    expect(getMeeting(s.meeting_id)!.duration_ms).toBe(1000);
  });
});

describe('[APP01-F007.5] final "too short / no meaningful audio" states have no Retry', () => {
  it('marks a too-short recording as final and refuses Retry', async () => {
    const u = makeUser();
    const s = startHost(u.id);
    put(s, 0, tone(800), 0);
    save(s, 1, 800);
    await drainForTests();
    const job = finalizeJob(s.meeting_id);
    expect(job.status).toBe('failed');
    expect(job.last_error_code).toBe('too_short');
    const view = jobView(job);
    expect(view.final).toBe(true);
    expect(view.controls.retry).toBe(false);
    expect(() => controlJob(u.id, job.id, 'retry')).toThrow(/too short/i);
    // The audio is kept.
    expect(listAssets(s.meeting_id, ['canonical'])).toHaveLength(1);
    expect(getMeeting(s.meeting_id)!.status).toBe('failed');
  });

  it('detects digital silence as no meaningful audio', async () => {
    const u = makeUser();
    const s = startHost(u.id);
    put(s, 0, Buffer.alloc(32000 * 2), 0);
    save(s, 1, 32000);
    await drainForTests();
    const job = finalizeJob(s.meeting_id);
    expect(job.last_error_code).toBe('no_meaningful_audio');
    expect(jobView(job).controls.retry).toBe(false);
  });
});

describe('[APP01-F007.1][APP01-F007.2] job controls and honest progress', () => {
  function fakeJob(userId: string, kind: string, patch: Partial<JobRow>) {
    const j = enqueue({ kind, userId, payload: {}, runAfter: Date.now() + 3_600_000 });
    const keys = Object.keys(patch);
    if (keys.length) db().run(`UPDATE jobs SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, [...keys.map((k) => (patch as Record<string, string | number | null>)[k]), j.id]);
    return getJob(j.id)!;
  }

  it('distinguishes Transcript Ready from AI Notes Ready and only shows 100% when complete', () => {
    const u = makeUser();
    expect(jobView(fakeJob(u.id, 'transcription.run', { status: 'completed' })).displayState).toBe('transcript_ready');
    expect(jobView(fakeJob(u.id, 'notes.generate', { status: 'completed' })).displayState).toBe('notes_ready');
    const running = jobView(fakeJob(u.id, 'transcription.run', { status: 'running', progress: 1, eta_ms: 30_000 }));
    expect(running.progress).toBeLessThan(1);
    expect(running.eta).toEqual({ state: 'available', ms: 30_000 });
    expect(jobView(fakeJob(u.id, 'transcription.run', { status: 'running', progress: 0.4, eta_ms: null, updated_at: Date.now() - 60_000 })).eta.state).toBe('unavailable');
    expect(jobView(fakeJob(u.id, 'transcription.run', { status: 'paused', eta_ms: 5000 })).eta.state).toBe('none');
    expect(jobView(fakeJob(u.id, 'notes.generate', { status: 'waiting', wait_reason: 'budget_approval' })).displayState).toBe('needs_approval');
  });

  it('pauses, resumes, prioritises and cancels; finalize can be paused but never cancelled', () => {
    const u = makeUser();
    const j = fakeJob(u.id, 'notes.generate', {});
    expect(controlJob(u.id, j.id, 'pause').status).toBe('paused');
    const before = getJob(j.id)!.priority;
    expect(controlJob(u.id, j.id, 'prioritise').priority).toBe(before + 25);
    expect(controlJob(u.id, j.id, 'resume').status).toBe('pending');
    expect(controlJob(u.id, j.id, 'cancel').status).toBe('cancelled');
    expect(controlJob(u.id, j.id, 'retry').status).toBe('pending');
    const f = fakeJob(u.id, 'capture.finalize', {});
    expect(() => controlJob(u.id, f.id, 'cancel')).toThrow(/cannot be cancelled/);
    expect(controlJob(u.id, f.id, 'pause').status).toBe('paused');
    const other = makeUser();
    expect(() => controlJob(other.id, f.id, 'resume')).toThrow(/not found/i);
  });
});

describe('[APP01-F007] WAV assembler', () => {
  it('writes a valid header, fills holes with silence and trims overlaps', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wav-'));
    const c = (name: string, buf: Buffer) => {
      const p = path.join(dir, name);
      fs.writeFileSync(p, buf);
      return p;
    };
    const one = tone(1000);
    const res = assembleChannelWav(path.join(dir, 'out.wav'), {
      chunks: [
        { absPath: c('b', tone(1000, 500)), startSample: 1500, samples: 1000 },
        { absPath: c('a', one), startSample: 0, samples: 1000 },
        { absPath: c('c', tone(1000, 700)), startSample: 2000, samples: 1000 }, // overlaps 500
      ],
    });
    expect(res).toMatchObject({ startSample: 0, endSample: 3000, holes: [{ startSample: 1000, endSample: 1500 }], overlapSamples: 500 });
    const { info, buf } = wavSamples(path.join(dir, 'out.wav'));
    expect(info.dataBytes).toBe(6000);
    expect(buf.subarray(0, 2000).equals(one)).toBe(true);
    expect(buf.subarray(2000, 3000).every((b) => b === 0)).toBe(true);
    expect(wavHeader(10).toString('ascii', 0, 4)).toBe('RIFF');
  });
});
