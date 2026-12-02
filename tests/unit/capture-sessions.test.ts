import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/server/db';
import { makeUser } from '../helpers/factories';
import { createSession } from '@/server/services/cs01-identity/auth';
import { updateSettings } from '@/server/services/cs01-identity/settings';
import { CONSENT_WORDING, standingConsentAvailable } from '@/server/services/cs14-consent-privacy/consent-gate';
import {
  activeHostSession,
  changeSessionState,
  createRecordingSession,
  getMeta,
  getSession,
  heartbeat,
  sessionChannel,
  sessionView,
  sweepStaleSessions,
  type SessionRow,
} from '@/server/services/cs04-capture/sessions';
import { issueJoinCode, resolveJoinCode } from '@/server/services/cs04-capture/join-codes';
import { putChunk, sessionUploadStatus, sha256Hex, seqRanges } from '@/server/services/cs04-capture/chunks';
import { saveUploadedAudio, serverRecoveryItems } from '@/server/services/cs05-processing/recovery';
import { latestState } from '@/server/services/cs04-capture/machine-path';
import { CAPTURE } from '@/server/services/cs04-capture/config';
import { PUT as putChunkRoute } from '@/app/api/recordings/[sessionId]/chunks/[channelId]/[seq]/route';

const consent = { wordingVersion: CONSENT_WORDING.version };
let n = 0;
const rid = () => `req${Date.now().toString(36)}x${++n}`;

function tone(samples: number, amp = 3000, phase = 0) {
  const b = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++) b.writeInt16LE(Math.round(amp * Math.sin((2 * Math.PI * 440 * (i + phase)) / 16000)), i * 2);
  return b;
}

function start(userId: string, extra: Partial<Parameters<typeof createRecordingSession>[0]> = {}) {
  return createRecordingSession({ userId, mode: 'new', clientRequestId: rid(), consent, deviceKind: 'computer', deviceLabel: 'Chrome on Mac', ...extra });
}

function record(s: SessionRow) {
  return changeSessionState(s.owner_id, s.id, { to: 'recording', tMs: 0, clientAtMs: Date.now() });
}

function put(s: SessionRow, seq: number, body: Buffer, startSample = seq * 4000) {
  const ch = sessionChannel(s.id)!;
  return putChunk({ userId: s.owner_id, sessionId: s.id, channelId: ch.id, seq, startSample, sha256: sha256Hex(body), body });
}

const meetingCount = (userId: string) => db().get<{ n: number }>('SELECT COUNT(*) AS n FROM meetings WHERE owner_id = ?', [userId])!.n;

describe('[APP07-F016] consent before capture (Rule A)', () => {
  it('creates nothing when the confirmed consent wording is out of date', () => {
    const u = makeUser();
    expect(() => start(u.id, { consent: { wordingVersion: 'old-wording' } })).toThrow(/consent wording changed/i);
    expect(meetingCount(u.id)).toBe(0);
  });

  it('stores the consent grant on the session before it becomes ready', () => {
    const u = makeUser();
    const s = start(u.id);
    expect(s.state).toBe('ready');
    expect(s.consent_record_id).toBeTruthy();
    const rec = db().get<{ session_id: string; kind: string; method: string }>('SELECT * FROM consent_records WHERE id = ?', [s.consent_record_id]);
    expect(rec).toMatchObject({ session_id: s.id, kind: 'recording', method: 'confirm_dialog' });
    const steps = db().all<{ to_state: string }>("SELECT to_state FROM state_transitions WHERE machine = 'recording' AND entity_id = ? ORDER BY at, rowid", [s.id]);
    expect(steps.map((x) => x.to_state)).toEqual(['consent_pending', 'ready']);
    expect(standingConsentAvailable()).toBe(false);
  });

  it('rejects audio before recording starts and blocks start without a valid grant', () => {
    const u = makeUser();
    const s = start(u.id);
    expect(() => put(s, 0, tone(4000))).toThrow(/not started/i);
    db().run('UPDATE recording_sessions SET consent_record_id = NULL WHERE id = ?', [s.id]);
    expect(() => record(s)).toThrow(/consent/i);
    expect(() => put({ ...s, state: 'recording' }, 0, tone(4000))).toThrow(/consent/i);
  });
});

describe('[APP07-F018][APP01-F055.1] one meeting per account, no duplicate sessions', () => {
  it('asks to join or start separately while another meeting records', () => {
    const u = makeUser();
    const a = record(start(u.id));
    const err = (() => {
      try {
        start(u.id);
        return null;
      } catch (e) {
        return e as { code?: string; details?: Record<string, unknown> };
      }
    })();
    expect(err?.code).toBe('active_meeting');
    expect(err?.details?.meetingId).toBe(a.meeting_id);
    const b = start(u.id, { allowConcurrent: true });
    expect(b.meeting_id).not.toBe(a.meeting_id);
    expect(activeHostSession(u.id)?.id).toBe(a.id);
  });

  it('retrying the same start returns the same session with its context', () => {
    const u = makeUser();
    const id = rid();
    const s1 = createRecordingSession({ userId: u.id, mode: 'new', clientRequestId: id, consent, deviceKind: 'computer', context: { templateId: 'tpl-1', processingMode: 'cloud' } });
    changeSessionState(u.id, s1.id, { to: 'failed', failure: { code: 'permission_denied' } });
    const s2 = createRecordingSession({ userId: u.id, mode: 'new', clientRequestId: id, consent, deviceKind: 'computer' });
    expect(s2.id).toBe(s1.id);
    expect(meetingCount(u.id)).toBe(1);
    const view = sessionView(getSession(s1.id)!, u.id);
    expect(view.context).toMatchObject({ templateId: 'tpl-1', processingMode: 'cloud', lastFailure: { code: 'permission_denied' } });
    // Retry after the failure walks failed → ready → recording.
    expect(record(getSession(s1.id)!).state).toBe('recording');
  });

  it('cancelling a failed start removes only the empty draft meeting it created', () => {
    const u = makeUser();
    const s = start(u.id);
    changeSessionState(u.id, s.id, { to: 'cancelled' });
    expect(db().get('SELECT 1 FROM meetings WHERE id = ?', [s.meeting_id])).toBeUndefined();
  });
});

describe('[APP01-F007] chunk upload is idempotent', () => {
  it('stores once, reports duplicates, and refuses different bytes for the same chunk', () => {
    const u = makeUser();
    const s = record(start(u.id));
    expect(put(s, 0, tone(4000)).status).toBe('stored');
    expect(put(s, 0, tone(4000)).status).toBe('duplicate');
    expect(() => put(s, 0, tone(4000, 1000))).toThrow(/different chunk/i);
    const body = tone(4000);
    const ch = sessionChannel(s.id)!;
    expect(() => putChunk({ userId: u.id, sessionId: s.id, channelId: ch.id, seq: 1, startSample: 4000, sha256: sha256Hex(tone(10)), body })).toThrow(/damaged/i);
    expect(() => putChunk({ userId: u.id, sessionId: s.id, channelId: ch.id, seq: 1, startSample: 4000, sha256: sha256Hex(Buffer.alloc(3)), body: Buffer.alloc(3) })).toThrow(/whole 16-bit/i);
    const big = Buffer.alloc(CAPTURE.maxChunkBytes + 2);
    expect(() => putChunk({ userId: u.id, sessionId: s.id, channelId: ch.id, seq: 1, startSample: 4000, sha256: sha256Hex(big), body: big })).toThrow(/8 MB/);
    const other = makeUser();
    expect(() => putChunk({ userId: other.id, sessionId: s.id, channelId: ch.id, seq: 1, startSample: 4000, sha256: sha256Hex(body), body })).toThrow(/not found/i);
    put(s, 2, tone(4000));
    const st = sessionUploadStatus(u.id, s.id);
    expect(st.channels[0].receivedRanges).toEqual([
      [0, 0],
      [2, 2],
    ]);
    changeSessionState(u.id, s.id, { to: 'saved', channels: [{ channelId: ch.id, chunkCount: 4, sampleCount: 16000 }] });
    expect(sessionUploadStatus(u.id, s.id).channels[0].missing).toEqual([1, 3]);
    expect(() => put(s, 4, tone(4000))).toThrow(/past the end/i);
    expect(seqRanges([5, 1, 2, 3, 9])).toEqual([
      [1, 3],
      [5, 5],
      [9, 9],
    ]);
  });

  it('PUT /api/recordings/[id]/chunks/[channel]/[seq] answers 201 then 200 for a retry', async () => {
    const u = makeUser();
    const s = record(start(u.id));
    const ch = sessionChannel(s.id)!;
    const token = createSession(u.id);
    const body = tone(1600);
    const call = () =>
      putChunkRoute(
        new NextRequest(`http://localhost:3002/api/recordings/${s.id}/chunks/${ch.id}/0`, {
          method: 'PUT',
          body: new Uint8Array(body),
          headers: { origin: 'http://localhost:3002', cookie: `nudge_session=${token}`, 'x-chunk-sha256': sha256Hex(body), 'x-chunk-start-sample': '0', 'x-sample-rate': '16000' },
        }),
        { params: Promise.resolve({ sessionId: s.id, channelId: ch.id, seq: '0' }) },
      );
    const first = await call();
    expect(first.status).toBe(201);
    const second = await call();
    expect(second.status).toBe(200);
    expect(((await second.json()) as { status: string }).status).toBe('duplicate');
  });
});

describe('[APP01-F058][APP07-F018] another device joins as a microphone channel', () => {
  it('joins the running meeting with a code, as its own channel with a clock offset', () => {
    const u = makeUser();
    const host = record(start(u.id));
    const { code } = issueJoinCode(u.id, host.id);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    const found = resolveJoinCode(u.id, code.toLowerCase());
    expect(found.host.id).toBe(host.id);
    const phone = createRecordingSession({ userId: u.id, mode: 'join', clientRequestId: rid(), consent, deviceKind: 'phone', deviceLabel: 'Safari on iPhone', hostSessionId: host.id, clockOffsetMs: -1234 });
    expect(phone.meeting_id).toBe(host.meeting_id);
    expect(getMeta(phone.id)).toMatchObject({ role: 'channel', host_session_id: host.id });
    const ch = sessionChannel(phone.id)!;
    expect(ch).toMatchObject({ kind: 'phone_mic', clock_offset_ms: -1234 });
    expect(ch.id).not.toBe(sessionChannel(host.id)!.id);
    // Phone consent is its own grant.
    expect(phone.consent_record_id).not.toBe(host.consent_record_id);
    changeSessionState(u.id, phone.id, { to: 'recording' });
    expect(put(getSession(phone.id)!, 0, tone(4000), 32_000).status).toBe('stored');
    const view = sessionView(getSession(host.id)!, u.id);
    expect(view.devices.map((d) => d.role)).toEqual(['host', 'channel']);
    expect(view.joinCode?.code).toBe(code);
  });

  it('never reveals codes of another account and refuses expired codes', () => {
    const u = makeUser();
    const other = makeUser();
    const host = record(start(u.id));
    const { code } = issueJoinCode(u.id, host.id);
    expect(() => resolveJoinCode(other.id, code)).toThrow(/not valid or has expired/);
    db().run('UPDATE capture_session_meta SET join_code_expires_at = ? WHERE session_id = ?', [Date.now() - 1, host.id]);
    expect(() => resolveJoinCode(u.id, code)).toThrow(/not valid or has expired/);
    expect(() => createRecordingSession({ userId: other.id, mode: 'join', clientRequestId: rid(), consent, deviceKind: 'phone', hostSessionId: host.id })).toThrow(/not found/i);
  });
});

describe('[APP07-F023] resume a saved meeting', () => {
  it('re-checks consent, continues after the earlier audio and marks the gap', () => {
    const u = makeUser();
    const s = record(start(u.id));
    put(s, 0, tone(4000));
    put(s, 1, tone(4000));
    const ch = sessionChannel(s.id)!;
    changeSessionState(u.id, s.id, { to: 'saved', channels: [{ channelId: ch.id, chunkCount: 2, sampleCount: 8000 }] });
    expect(() => createRecordingSession({ userId: u.id, mode: 'resume', resumeMeetingId: s.meeting_id, clientRequestId: rid(), consent: { wordingVersion: 'stale' }, deviceKind: 'computer' })).toThrow(/consent/i);
    const r = createRecordingSession({ userId: u.id, mode: 'resume', resumeMeetingId: s.meeting_id, clientRequestId: rid(), consent, deviceKind: 'computer' });
    expect(r.meeting_id).toBe(s.meeting_id);
    expect(r.consent_record_id).not.toBe(s.consent_record_id);
    expect(r.resumed_from).toBe(s.id);
    expect(getMeta(r.id).base_sample).toBe(8000);
    expect(sessionChannel(r.id)!.id).toBe(ch.id);
    changeSessionState(u.id, r.id, { to: 'recording', tMs: 500 });
    const gaps = db().all<{ start_ms: number; reason: string }>('SELECT * FROM recording_gaps WHERE meeting_id = ?', [s.meeting_id]);
    expect(gaps).toEqual([expect.objectContaining({ start_ms: 500, reason: 'resumed' })]);
    const anchors = db().all<{ type: string; t_ms: number }>("SELECT * FROM anchors WHERE meeting_id = ? AND type = 'gap'", [s.meeting_id]);
    expect(anchors).toHaveLength(1);
    expect(anchors[0].t_ms).toBe(500);
  });

  it('refuses to resume outside the configurable resume window (OQ-43 placeholder)', () => {
    const u = makeUser();
    updateSettings(u.id, { resumeWindowDays: 2 });
    const s = record(start(u.id));
    changeSessionState(u.id, s.id, { to: 'saved', channels: [] });
    db().run('UPDATE meetings SET ended_at = ? WHERE id = ?', [Date.now() - 3 * 86_400_000, s.meeting_id]);
    expect(() => createRecordingSession({ userId: u.id, mode: 'resume', resumeMeetingId: s.meeting_id, clientRequestId: rid(), consent, deviceKind: 'computer' })).toThrow(/2 days/);
  });
});

describe('[APP01-F007.4][APP01-F007.6] recovery states', () => {
  it('a silent device becomes Recovery Available; when it returns its live state is restored', () => {
    const u = makeUser();
    const s = record(start(u.id));
    db().run('UPDATE recording_sessions SET last_heartbeat = ? WHERE id = ?', [Date.now() - CAPTURE.staleHeartbeatMs - 1000, s.id]);
    expect(sweepStaleSessions(u.id)).toBe(1);
    expect(getSession(s.id)!.state).toBe('recovery_available');
    expect(latestState('recovery', s.id)).toBe('recovery_available');
    expect(serverRecoveryItems(u.id).map((i) => i.sessionId)).toContain(s.id);
    heartbeat(u.id, s.id, { deviceState: 'paused', tMs: 1000 });
    expect(getSession(s.id)!.state).toBe('paused');
    expect(latestState('recovery', s.id)).toBe('recovered');
  });

  it('"save what was uploaded" keeps the received audio and enqueues finalize once', () => {
    const u = makeUser();
    const s = record(start(u.id));
    put(s, 0, tone(4000));
    put(s, 2, tone(4000));
    db().run('UPDATE recording_sessions SET last_heartbeat = ? WHERE id = ?', [Date.now() - CAPTURE.staleHeartbeatMs - 1000, s.id]);
    sweepStaleSessions(u.id);
    const saved = saveUploadedAudio(u.id, s.id);
    expect(saved.state).toBe('saved');
    expect(latestState('recovery', s.id)).toBe('recovery_incomplete');
    const up = db().get<{ expected_chunks: number; accept_partial: number }>('SELECT * FROM capture_uploads WHERE session_id = ?', [s.id])!;
    expect(up).toMatchObject({ expected_chunks: 3, accept_partial: 1 });
    const jobs = db().all<{ kind: string }>('SELECT kind FROM jobs WHERE meeting_id = ?', [s.meeting_id]);
    expect(jobs.map((j) => j.kind)).toEqual(['capture.finalize']);
    expect(() => saveUploadedAudio(u.id, s.id)).toThrow(/already saved/);
  });

  it('replays out-of-order device transitions along valid machine paths', () => {
    const u = makeUser();
    const s = record(start(u.id));
    changeSessionState(u.id, s.id, { to: 'interrupted', tMs: 100 });
    // A paused replay from interrupted walks interrupted → recording → paused.
    expect(changeSessionState(u.id, s.id, { to: 'paused', tMs: 100 }).state).toBe('paused');
    expect(() => changeSessionState(u.id, s.id, { to: 'cancelled' })).toThrow(/not started/i);
  });
});
