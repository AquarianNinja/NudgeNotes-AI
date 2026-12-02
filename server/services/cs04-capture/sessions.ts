import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, badRequest, notFound } from '@/server/lib/http';
import { publish } from '@/server/lib/events';
import { log } from '@/server/lib/log';
import { stateLabel } from '@/lib/states';
import { createMeeting, getMeeting, getOwnedMeeting, updateMeeting, type MeetingRow } from '@/server/services/cs02-core/meetings';
import { createAnchor } from '@/server/services/cs02-core/anchors';
import { grantRecordingConsent, getGrant } from '@/server/services/cs14-consent-privacy/consent-gate';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { enqueue, wakeWaiting } from '@/server/services/cs05-processing/queue';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import { createRecordingUpload } from '@/server/services/cs05-processing/uploads';
import { advanceMachine, latestState } from './machine-path';
import { CAPTURE, samplesToMs } from './config';

/**
 * Recording sessions (CS-04, X-12): one RecordingSession model for every capture device.
 * - A host session owns the meeting's timeline (browser microphone, APP02-F039).
 * - Other devices join the running meeting as microphone channels (APP07-F018, APP01-F058).
 * - Consent is granted through the Consent Gate before any capture (APP07-F016, Rule A);
 *   standing consent is never used here (it stays disabled until legal approval).
 * - Resume appends a new session to a saved meeting with consent re-checked (APP07-F023).
 */
export type SessionState =
  | 'consent_pending'
  | 'ready'
  | 'recording'
  | 'paused'
  | 'interrupted'
  | 'saved'
  | 'recovery_available'
  | 'recovered'
  | 'failed'
  | 'cancelled';

export const LIVE_STATES: SessionState[] = ['recording', 'paused', 'interrupted'];

export interface SessionRow {
  id: string;
  meeting_id: string;
  owner_id: string;
  source_type: string;
  device_label: string | null;
  state: SessionState;
  consent_record_id: string | null;
  resumed_from: string | null;
  join_code: string | null;
  started_at: number | null;
  ended_at: number | null;
  last_heartbeat: number | null;
  context_json: string | null;
  created_at: number;
}

export interface SessionMeta {
  session_id: string;
  role: 'host' | 'channel';
  host_session_id: string | null;
  client_request_id: string | null;
  created_meeting: number;
  base_sample: number;
  join_code_expires_at: number | null;
  calendar_ends_at: number | null;
  tl_t_ms: number | null;
  tl_server_ms: number | null;
  tl_running: number;
}

export interface ChannelRow {
  id: string;
  meeting_id: string;
  session_id: string | null;
  kind: 'mic' | 'phone_mic' | 'bot_mixed' | 'participant' | 'import';
  device_label: string | null;
  owner_user_id: string | null;
  clock_offset_ms: number;
  global_start_ms: number;
  duration_ms: number;
  sample_rate: number | null;
  status: string;
  created_at: number;
}

export interface CaptureUploadRow {
  upload_id: string;
  session_id: string;
  channel_id: string;
  meeting_id: string;
  sample_rate: number;
  expected_chunks: number | null;
  expected_samples: number | null;
  declared_at: number | null;
  accept_partial: number;
  assembled_asset_id: string | null;
  verified_at: number | null;
  discarded_at: number | null;
  files_purged_at: number | null;
}

// ───────────────────────── Reads ─────────────────────────
export function getSession(id: string) {
  return db().get<SessionRow>('SELECT * FROM recording_sessions WHERE id = ?', [id]);
}

/** Owner-only: another account's session is indistinguishable from a missing one. */
export function getOwnedSession(id: string, ownerId: string): SessionRow {
  const s = getSession(id);
  if (!s || s.owner_id !== ownerId) throw notFound('Recording not found');
  return s;
}

export function getMeta(sessionId: string): SessionMeta {
  return (
    db().get<SessionMeta>('SELECT * FROM capture_session_meta WHERE session_id = ?', [sessionId]) ?? {
      session_id: sessionId,
      role: 'host',
      host_session_id: null,
      client_request_id: null,
      created_meeting: 0,
      base_sample: 0,
      join_code_expires_at: null,
      calendar_ends_at: null,
      tl_t_ms: null,
      tl_server_ms: null,
      tl_running: 0,
    }
  );
}

export function sessionUploads(sessionId: string) {
  return db().all<CaptureUploadRow>('SELECT * FROM capture_uploads WHERE session_id = ?', [sessionId]);
}

export function getChannel(id: string) {
  return db().get<ChannelRow>('SELECT * FROM channels WHERE id = ?', [id]);
}

export function sessionChannel(sessionId: string): ChannelRow | undefined {
  return db().get<ChannelRow>(
    `SELECT c.* FROM capture_uploads cu JOIN channels c ON c.id = cu.channel_id WHERE cu.session_id = ? ORDER BY c.created_at LIMIT 1`,
    [sessionId],
  );
}

export function isFresh(s: Pick<SessionRow, 'last_heartbeat' | 'created_at'>, now = Date.now(), staleMs: number = CAPTURE.staleHeartbeatMs) {
  return (s.last_heartbeat ?? s.created_at) >= now - staleMs;
}

/** Meeting-timeline position (ms) of a session's anchor at server time `now` (R-05). */
export function timelineAt(meta: Pick<SessionMeta, 'tl_t_ms' | 'tl_server_ms' | 'tl_running'>, now = Date.now()): number | null {
  if (meta.tl_t_ms == null || meta.tl_server_ms == null) return null;
  return meta.tl_running ? meta.tl_t_ms + Math.max(0, now - meta.tl_server_ms) : meta.tl_t_ms;
}

/** The account's live host session (one meeting per account, APP07-F018). */
export function activeHostSession(ownerId: string, now = Date.now()): SessionRow | undefined {
  sweepStaleSessions(ownerId, now);
  return db().get<SessionRow>(
    `SELECT s.* FROM recording_sessions s JOIN capture_session_meta m ON m.session_id = s.id
      WHERE s.owner_id = ? AND m.role = 'host' AND s.state IN ('recording','paused','interrupted')
        AND COALESCE(s.last_heartbeat, s.created_at) >= ?
      ORDER BY s.created_at DESC LIMIT 1`,
    [ownerId, now - CAPTURE.staleHeartbeatMs],
  );
}

/** Highest sample written or declared on the meeting timeline (start point for a resumed segment). */
export function meetingTimelineEndSample(meetingId: string): number {
  const chunks = db().get<{ end: number | null }>(
    `SELECT MAX(c.start_sample + c.samples) AS end FROM capture_chunks c JOIN capture_uploads cu ON cu.upload_id = c.upload_id
      WHERE cu.meeting_id = ? AND cu.discarded_at IS NULL`,
    [meetingId],
  )?.end;
  const declared = db().get<{ end: number | null }>(
    `SELECT MAX(m.base_sample + COALESCE(cu.expected_samples, 0)) AS end FROM capture_uploads cu JOIN capture_session_meta m ON m.session_id = cu.session_id
      WHERE cu.meeting_id = ? AND cu.discarded_at IS NULL AND m.role = 'host'`,
    [meetingId],
  )?.end;
  const meeting = getMeeting(meetingId);
  return Math.max(chunks ?? 0, declared ?? 0, Math.round((meeting?.duration_ms ?? 0) * 16));
}

// ───────────────────────── Gaps (APP07-F023, APP01-F007.6) ─────────────────────────
export type GapReason = 'resumed' | 'interruption' | 'long_interruption' | 'mic_muted' | 'missing_audio' | 'channel_lost';

const GAP_LABEL: Record<GapReason, string> = {
  resumed: 'Recording resumed',
  interruption: 'Recording interrupted',
  long_interruption: 'Recording interrupted',
  mic_muted: 'Microphone muted',
  missing_audio: 'Audio missing',
  channel_lost: 'Microphone channel lost',
};

/** Gaps are never shown as continuous audio: a recording_gaps row plus a timeline anchor (X-06). */
export function recordGap(input: { ownerId: string; meetingId: string; channelId: string | null; startMs: number; endMs: number; reason: GapReason; wallMs?: number | null }) {
  const startMs = Math.max(0, Math.round(input.startMs));
  const endMs = Math.max(startMs, Math.round(input.endMs));
  const id = newId();
  db().run('INSERT INTO recording_gaps (id, meeting_id, channel_id, start_ms, end_ms, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    id,
    input.meetingId,
    input.channelId,
    startMs,
    endMs,
    input.reason,
    Date.now(),
  ]);
  createAnchor({
    ownerId: input.ownerId,
    meetingId: input.meetingId,
    type: 'gap',
    tMs: startMs,
    endMs,
    targetKind: 'recording_gap',
    targetId: id,
    label: GAP_LABEL[input.reason],
    data: { reason: input.reason, wallMs: input.wallMs ?? null, channelId: input.channelId },
  });
  return id;
}

// ───────────────────────── Create (APP07-F016, APP02-F039, APP07-F018, APP07-F023) ─────────────────────────
export interface CreateSessionInput {
  userId: string;
  mode: 'new' | 'resume' | 'join';
  clientRequestId: string;
  consent: { wordingVersion: string; confirmedAtClient?: number | null };
  title?: string | null;
  calendarEventId?: string | null;
  calendarTitle?: string | null;
  calendarEndsAt?: number | null;
  templateId?: string | null;
  processingMode?: 'on_device' | 'cloud';
  resumeMeetingId?: string | null;
  hostSessionId?: string | null;
  allowConcurrent?: boolean;
  deviceLabel?: string | null;
  deviceKind: 'computer' | 'phone';
  clockOffsetMs?: number | null;
  context?: Record<string, unknown>;
}

function createChannel(input: { meetingId: string; sessionId: string; kind: ChannelRow['kind']; deviceLabel: string | null; ownerUserId: string; clockOffsetMs: number }) {
  const id = newId();
  db().run(
    `INSERT INTO channels (id, meeting_id, session_id, kind, device_label, owner_user_id, clock_offset_ms, global_start_ms, duration_ms, sample_rate, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 'active', ?)`,
    [id, input.meetingId, input.sessionId, input.kind, input.deviceLabel, input.ownerUserId, Math.round(input.clockOffsetMs), CAPTURE.sampleRate, Date.now()],
  );
  return getChannel(id)!;
}

function attachUpload(ownerId: string, meetingId: string, sessionId: string, channelId: string) {
  const up = createRecordingUpload({ ownerId, meetingId, channelId, chunkSize: CAPTURE.maxChunkBytes });
  db().run('INSERT INTO capture_uploads (upload_id, session_id, channel_id, meeting_id, sample_rate) VALUES (?, ?, ?, ?, ?)', [
    up.id,
    sessionId,
    channelId,
    meetingId,
    CAPTURE.sampleRate,
  ]);
  return up;
}

function cancelStaleStarts(meetingId: string, actor: string) {
  const rows = db().all<SessionRow>(
    "SELECT * FROM recording_sessions WHERE meeting_id = ? AND state IN ('consent_pending','ready','failed')",
    [meetingId],
  );
  for (const r of rows) setState(r, 'cancelled', actor, 'superseded_by_new_start');
}

export function createRecordingSession(input: CreateSessionInput): SessionRow {
  // APP01-F055.1: the same start request never creates a duplicate session.
  const prior = db().get<{ session_id: string }>('SELECT session_id FROM capture_session_meta WHERE client_request_id = ?', [input.clientRequestId]);
  if (prior) {
    const s = getOwnedSession(prior.session_id, input.userId);
    return s;
  }
  const now = Date.now();
  const settings = getSettings(input.userId);
  const deviceLabel = input.deviceLabel?.trim().slice(0, 80) || null;
  const clockOffsetMs = Number.isFinite(input.clockOffsetMs ?? NaN) ? Math.max(-86_400_000, Math.min(86_400_000, input.clockOffsetMs!)) : 0;

  const sessionId = db().tx(() => {
    let meeting: MeetingRow;
    let role: 'host' | 'channel' = 'host';
    let hostSessionId: string | null = null;
    let createdMeeting = 0;
    let baseSample = 0;
    let resumedFrom: string | null = null;
    let reuseChannel: ChannelRow | undefined;

    if (input.mode === 'new') {
      if (!input.allowConcurrent) {
        const active = activeHostSession(input.userId, now);
        if (active) {
          const m = getMeeting(active.meeting_id);
          throw new ApiError(409, 'active_meeting', 'A meeting is already recording on this account.', {
            meetingId: active.meeting_id,
            sessionId: active.id,
            title: m?.title ?? null,
          });
        }
      }
      const calendarTitle = input.calendarTitle?.trim();
      const userTitle = input.title?.trim();
      meeting = createMeeting({
        ownerId: input.userId,
        source: 'browser',
        sourceDetail: 'web_microphone',
        title: userTitle || calendarTitle || undefined,
        titleSource: userTitle ? 'user' : calendarTitle ? 'calendar' : undefined,
        processingMode: input.processingMode ?? settings.defaultProcessing,
        calendarEventId: input.calendarEventId ?? null,
        templateId: input.templateId ?? settings.defaultTemplateId,
        status: 'draft',
        startedAt: now,
      });
      createdMeeting = 1;
    } else if (input.mode === 'resume') {
      if (!input.resumeMeetingId) throw badRequest('Choose the meeting to resume.');
      meeting = getOwnedMeeting(input.resumeMeetingId, input.userId);
      const sessions = db().all<SessionRow>(
        `SELECT s.* FROM recording_sessions s JOIN capture_session_meta m ON m.session_id = s.id WHERE s.meeting_id = ? AND m.role = 'host' ORDER BY s.created_at DESC`,
        [meeting.id],
      );
      if (sessions.some((s) => LIVE_STATES.includes(s.state) && isFresh(s, now))) {
        throw new ApiError(409, 'already_recording', 'This meeting is already recording. Join it as a microphone instead.', { meetingId: meeting.id });
      }
      if (sessions.some((s) => s.state === 'recovery_available' || s.state === 'recovered' || LIVE_STATES.includes(s.state))) {
        throw new ApiError(409, 'previous_recording_pending', 'The previous part of this meeting has not finished saving. Recover or save it first in the Processing Center.', {
          meetingId: meeting.id,
        });
      }
      // APP07-F023: configurable resume window (OQ-43 placeholder default).
      const lastEnd = meeting.ended_at ?? sessions.find((s) => s.ended_at)?.ended_at ?? meeting.started_at ?? meeting.created_at;
      const windowMs = settings.resumeWindowDays * 86_400_000;
      if (now - lastEnd > windowMs) {
        throw new ApiError(409, 'resume_window_passed', `Meetings can be resumed for ${settings.resumeWindowDays} days after they end. This one is outside that window.`, {
          resumeWindowDays: settings.resumeWindowDays,
        });
      }
      cancelStaleStarts(meeting.id, input.userId);
      baseSample = meetingTimelineEndSample(meeting.id);
      resumedFrom = sessions.find((s) => s.state === 'saved')?.id ?? null;
      reuseChannel = db().get<ChannelRow>("SELECT * FROM channels WHERE meeting_id = ? AND kind = 'mic' ORDER BY created_at LIMIT 1", [meeting.id]);
    } else {
      // Join the running meeting as a microphone channel.
      if (!input.hostSessionId) throw badRequest('Choose the meeting to join.');
      const host = getOwnedSession(input.hostSessionId, input.userId);
      const hostMeta = getMeta(host.id);
      if (hostMeta.role !== 'host' || !LIVE_STATES.includes(host.state) || !isFresh(host, now)) {
        throw new ApiError(409, 'meeting_not_live', 'That meeting is no longer recording, so there is nothing to join.');
      }
      meeting = getOwnedMeeting(host.meeting_id, input.userId);
      role = 'channel';
      hostSessionId = host.id;
    }

    const id = newId();
    const sourceType = role === 'channel' ? (input.deviceKind === 'phone' ? 'phone_mic' : 'browser_mic') : 'browser_mic';
    const context = {
      ...(input.context ?? {}),
      consentConfirmedAtClient: input.consent.confirmedAtClient ?? null,
      deviceKind: input.deviceKind,
    };
    db().run(
      `INSERT INTO recording_sessions (id, meeting_id, owner_id, source_type, device_label, state, resumed_from, context_json, created_at, last_heartbeat)
       VALUES (?, ?, ?, ?, ?, 'consent_pending', ?, ?, ?, ?)`,
      [id, meeting.id, input.userId, sourceType, deviceLabel, resumedFrom, JSON.stringify(context).slice(0, 8000), now, now],
    );
    advanceMachine('recording', id, null, 'consent_pending', input.userId, input.mode);
    // APP07-F016 Rule A: consent is confirmed before any audio capture; the grant is stored on the session.
    const grant = grantRecordingConsent({
      userId: input.userId,
      meetingId: meeting.id,
      sessionId: id,
      method: 'confirm_dialog',
      confirmedWordingVersion: input.consent.wordingVersion,
    });
    db().run("UPDATE recording_sessions SET consent_record_id = ?, state = 'ready' WHERE id = ?", [grant.id, id]);
    advanceMachine('recording', id, 'consent_pending', 'ready', input.userId, 'consent_confirmed');

    db().run(
      `INSERT INTO capture_session_meta (session_id, role, host_session_id, client_request_id, created_meeting, base_sample, calendar_ends_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, role, hostSessionId, input.clientRequestId, createdMeeting, baseSample, input.calendarEndsAt ?? null],
    );
    const channel =
      reuseChannel ??
      createChannel({
        meetingId: meeting.id,
        sessionId: id,
        kind: role === 'channel' && input.deviceKind === 'phone' ? 'phone_mic' : 'mic',
        deviceLabel,
        ownerUserId: input.userId,
        clockOffsetMs,
      });
    if (reuseChannel) db().run('UPDATE channels SET clock_offset_ms = ? WHERE id = ?', [Math.round(clockOffsetMs), reuseChannel.id]);
    attachUpload(input.userId, meeting.id, id, channel.id);
    return id;
  });

  const s = getSession(sessionId)!;
  log.info('capture.session_created', { sessionId, meetingId: s.meeting_id, mode: input.mode });
  notifySession(s);
  return s;
}

/** Re-confirm consent on an existing session (wording changed, or a retry after a failed start — APP01-F055.1). */
export function reconfirmConsent(userId: string, sessionId: string, wordingVersion: string) {
  const s = getOwnedSession(sessionId, userId);
  if (['saved', 'cancelled'].includes(s.state)) throw new ApiError(409, 'session_closed', 'This recording has ended.');
  const grant = grantRecordingConsent({ userId, meetingId: s.meeting_id, sessionId, method: 'confirm_dialog', confirmedWordingVersion: wordingVersion });
  db().run('UPDATE recording_sessions SET consent_record_id = ? WHERE id = ?', [grant.id, sessionId]);
  return getSession(sessionId)!;
}

export function hasValidConsent(s: SessionRow) {
  return !!s.consent_record_id && !!getGrant(s.consent_record_id, s.owner_id);
}

/** Chunks recorded under a grant stay consented even if the wording later changes. */
export function hadConsent(s: SessionRow) {
  if (!s.consent_record_id) return false;
  return !!db().get("SELECT 1 FROM consent_records WHERE id = ? AND user_id = ? AND kind = 'recording'", [s.consent_record_id, s.owner_id]);
}

// ───────────────────────── State changes ─────────────────────────
function setState(s: SessionRow, to: SessionState, actor: string | null, reason?: string, opts: { trackRecovery?: boolean } = {}) {
  const path = advanceMachine('recording', s.id, s.state, to, actor, reason);
  if (path === null) {
    throw new ApiError(409, 'invalid_state', `This recording can't move from ${stateLabel('recording', s.state).label} to ${stateLabel('recording', to).label}.`, {
      from: s.state,
      to,
    });
  }
  if (!path.length) return s;
  db().run('UPDATE recording_sessions SET state = ? WHERE id = ?', [to, s.id]);
  if (opts.trackRecovery !== false) {
    if (path.includes('recovery_available')) recoveryStep(s.id, 'recovery_available', actor);
    if (path.includes('recovered')) recoveryStep(s.id, 'recovered', actor);
  }
  return { ...s, state: to };
}

/** Recovery machine (APP01-F007.4) tracked per session in the state registry. */
export function recoveryStep(sessionId: string, to: 'recovery_available' | 'recovering' | 'recovered' | 'recovery_incomplete' | 'recovery_unavailable', actor: string | null) {
  let cur = latestState('recovery', sessionId);
  if (cur === 'recovered' || cur === 'recovery_unavailable') {
    if (to !== 'recovery_available') return;
    cur = null; // a new interruption after an earlier recovery starts a new recovery
  }
  if (cur === to) return;
  if (cur === null && to !== 'recovery_available' && to !== 'recovery_unavailable') {
    advanceMachine('recovery', sessionId, null, 'recovery_available', actor);
    cur = 'recovery_available';
  }
  advanceMachine('recovery', sessionId, cur, to, actor);
}

function serverTimeFor(clientAtMs: number | null | undefined, offsetMs: number, now: number) {
  if (clientAtMs == null || !Number.isFinite(clientAtMs)) return now;
  const t = clientAtMs + offsetMs;
  return Math.abs(t - now) > 10 * 60_000 ? now : Math.min(t, now);
}

export interface StateChangeInput {
  to: SessionState;
  tMs?: number | null;
  clientAtMs?: number | null;
  reason?: string | null;
  channels?: { channelId: string; chunkCount: number; sampleCount: number }[];
  gap?: { startMs: number; endMs?: number | null; wallMs?: number | null; reason: GapReason } | null;
  recovery?: { incomplete: boolean; missingChunks?: number } | null;
  failure?: { code: string } | null;
}

export function changeSessionState(userId: string, sessionId: string, input: StateChangeInput): SessionRow {
  const now = Date.now();
  let s = getOwnedSession(sessionId, userId);
  const meta = getMeta(s.id);
  const meeting = getMeeting(s.meeting_id);
  if (!meeting) throw new ApiError(410, 'meeting_deleted', 'This meeting was deleted.');
  const channel = sessionChannel(s.id);
  const offset = channel?.clock_offset_ms ?? 0;

  db().tx(() => {
    switch (input.to) {
      case 'recording': {
        if (s.state === 'saved' || s.state === 'cancelled') {
          throw new ApiError(409, 'session_closed', 'This part of the meeting is already saved. Resume the meeting to record more.');
        }
        // X-16 / APP07-F016: no capture without a valid consent grant.
        if (!hasValidConsent(s)) throw new ApiError(409, 'consent_required', 'Please confirm recording consent before starting.');
        if (meeting.lifecycle_state !== 'active') throw new ApiError(409, 'meeting_not_active', 'This meeting was discarded, so it cannot record.');
        const firstStart = !s.started_at;
        s = setState(s, 'recording', userId, input.reason ?? undefined);
        if (firstStart) {
          db().run('UPDATE recording_sessions SET started_at = ? WHERE id = ?', [now, s.id]);
          if (meta.role === 'host' && meta.base_sample > 0) {
            // APP07-F023: a resumed segment is marked as a gap on the timeline, never shown as continuous.
            const prev = s.resumed_from ? getSession(s.resumed_from) : undefined;
            const baseMs = samplesToMs(meta.base_sample);
            recordGap({ ownerId: userId, meetingId: s.meeting_id, channelId: channel?.id ?? null, startMs: baseMs, endMs: baseMs, reason: 'resumed', wallMs: prev?.ended_at ? now - prev.ended_at : null });
          }
        }
        if (input.gap) {
          recordGap({
            ownerId: userId,
            meetingId: s.meeting_id,
            channelId: channel?.id ?? null,
            startMs: input.gap.startMs,
            endMs: input.gap.endMs ?? input.gap.startMs,
            reason: input.gap.reason,
            wallMs: input.gap.wallMs ?? null,
          });
        }
        if (meta.role === 'host') {
          const tMs = input.tMs ?? samplesToMs(meta.base_sample);
          db().run('UPDATE capture_session_meta SET tl_t_ms = ?, tl_server_ms = ?, tl_running = 1 WHERE session_id = ?', [Math.round(tMs), serverTimeFor(input.clientAtMs, offset, now), s.id]);
          if (meeting.status !== 'recording') updateMeeting(meeting.id, { status: 'recording', ended_at: null });
        }
        break;
      }
      case 'paused':
      case 'interrupted': {
        s = setState(s, input.to, userId, input.reason ?? undefined);
        if (meta.role === 'host' && input.tMs != null) {
          db().run('UPDATE capture_session_meta SET tl_t_ms = ?, tl_server_ms = ?, tl_running = 0 WHERE session_id = ?', [Math.round(input.tMs), serverTimeFor(input.clientAtMs, offset, now), s.id]);
        } else if (meta.role === 'host') {
          db().run('UPDATE capture_session_meta SET tl_t_ms = ?, tl_server_ms = ?, tl_running = 0 WHERE session_id = ?', [timelineAt(meta, now) ?? 0, now, s.id]);
        }
        if (input.gap) {
          recordGap({ ownerId: userId, meetingId: s.meeting_id, channelId: channel?.id ?? null, startMs: input.gap.startMs, endMs: input.gap.endMs ?? input.gap.startMs, reason: input.gap.reason, wallMs: input.gap.wallMs ?? null });
        }
        break;
      }
      case 'recovered': {
        // APP01-F007.4: a device brings back audio after a crash; the microphone is never reopened here.
        s = setState(s, 'recovered', userId, input.reason ?? 'device_recovered', { trackRecovery: false });
        recoveryStep(s.id, 'recovering', userId);
        recoveryStep(s.id, input.recovery?.incomplete ? 'recovery_incomplete' : 'recovered', userId);
        db().run('UPDATE capture_session_meta SET tl_running = 0 WHERE session_id = ?', [s.id]);
        break;
      }
      case 'saved': {
        if (['consent_pending', 'ready', 'failed', 'cancelled'].includes(s.state)) {
          throw new ApiError(409, 'invalid_state', 'Nothing was recorded in this session, so there is nothing to save.');
        }
        s = setState(s, 'saved', userId, input.reason ?? undefined);
        declareUploads(s, input.channels ?? []);
        const endedAt = serverTimeFor(input.clientAtMs, offset, now);
        db().run('UPDATE recording_sessions SET ended_at = COALESCE(ended_at, ?) WHERE id = ?', [endedAt, s.id]);
        if (meta.role === 'host') {
          db().run('UPDATE capture_session_meta SET tl_running = 0, tl_t_ms = COALESCE(?, tl_t_ms), tl_server_ms = ? WHERE session_id = ?', [
            input.tMs != null ? Math.round(input.tMs) : null,
            endedAt,
            s.id,
          ]);
          db().run('UPDATE recording_sessions SET join_code = NULL WHERE id = ?', [s.id]);
          updateMeeting(meeting.id, { status: meeting.lifecycle_state === 'active' ? 'uploading' : meeting.status, ended_at: endedAt });
          enqueueFinalize(s);
        } else if (meta.host_session_id) {
          wakeWaiting(userId, `waiting_for_upload:${s.meeting_id}`);
        }
        break;
      }
      case 'failed': {
        s = setState(s, 'failed', userId, input.failure?.code ?? input.reason ?? undefined);
        const ctx = safeJson(s.context_json);
        ctx.lastFailure = { code: (input.failure?.code ?? 'unknown').slice(0, 40), at: now };
        db().run('UPDATE recording_sessions SET context_json = ? WHERE id = ?', [JSON.stringify(ctx), s.id]);
        break;
      }
      case 'ready': {
        s = setState(s, 'ready', userId, input.reason ?? 'retry');
        break;
      }
      case 'cancelled': {
        if (!['consent_pending', 'ready', 'failed', 'recovery_available'].includes(s.state)) {
          throw new ApiError(409, 'cannot_cancel', 'Only a recording that has not started can be cancelled. Stop it to save instead.');
        }
        const hasChunks = db().get('SELECT 1 FROM capture_chunks c JOIN capture_uploads cu ON cu.upload_id = c.upload_id WHERE cu.session_id = ? LIMIT 1', [s.id]);
        if (hasChunks) throw new ApiError(409, 'has_audio', 'This recording has saved audio. Save it, or discard the meeting instead.');
        s = setState(s, 'cancelled', userId, input.reason ?? 'user_cancelled');
        break;
      }
      default:
        throw badRequest('Unsupported state change');
    }
  });
  if (input.to === 'cancelled') removeEmptyDraft(s, userId);
  const fresh = getSession(s.id) ?? s;
  notifySession(fresh);
  return fresh;
}

function safeJson(raw: string | null): Record<string, unknown> {
  try {
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function sessionContext(s: SessionRow) {
  return safeJson(s.context_json);
}

/** The device declares how many chunks it recorded per channel (finalize waits until they all arrive). */
export function declareUploads(s: SessionRow, channels: { channelId: string; chunkCount: number; sampleCount: number }[]) {
  const ups = sessionUploads(s.id);
  for (const up of ups) {
    const decl = channels.find((c) => c.channelId === up.channel_id);
    if (!decl) {
      // A device that recorded nothing for a channel still has to declare it; default to what arrived.
      if (up.expected_chunks == null && channels.length === 0) {
        const got = db().get<{ n: number; s: number | null }>('SELECT COUNT(*) AS n, SUM(samples) AS s FROM capture_chunks WHERE upload_id = ?', [up.upload_id]);
        db().run('UPDATE capture_uploads SET expected_chunks = ?, expected_samples = ?, declared_at = ? WHERE upload_id = ?', [got?.n ?? 0, got?.s ?? 0, Date.now(), up.upload_id]);
      }
      continue;
    }
    if (!Number.isInteger(decl.chunkCount) || decl.chunkCount < 0 || decl.chunkCount > 1_000_000) throw badRequest('Invalid chunk count');
    const highest = db().get<{ m: number | null }>('SELECT MAX(seq) AS m FROM capture_chunks WHERE upload_id = ?', [up.upload_id])?.m;
    if (highest != null && highest >= decl.chunkCount) throw badRequest('The declared chunk count is lower than what was already uploaded.');
    db().run('UPDATE capture_uploads SET expected_chunks = ?, expected_samples = ?, declared_at = ? WHERE upload_id = ?', [
      decl.chunkCount,
      Math.max(0, Math.round(decl.sampleCount)),
      Date.now(),
      up.upload_id,
    ]);
  }
}

export function enqueueFinalize(s: SessionRow) {
  return enqueue({
    kind: JOB_KINDS.finalizeRecording,
    userId: s.owner_id,
    meetingId: s.meeting_id,
    lane: 'capture',
    payload: { meetingId: s.meeting_id, sessionId: s.id },
    idempotencyKey: `capture.finalize:${s.id}`,
    maxAttempts: 12,
  });
}

/** APP01-F055.1: cancelling a failed start never affects existing recordings — only an empty draft it created is removed. */
function removeEmptyDraft(s: SessionRow, actor: string) {
  const meta = getMeta(s.id);
  if (!meta.created_meeting) return;
  const hasAudio = db().get(
    `SELECT 1 FROM capture_chunks c JOIN capture_uploads cu ON cu.upload_id = c.upload_id WHERE cu.meeting_id = ? LIMIT 1`,
    [s.meeting_id],
  );
  const hasOther = db().get("SELECT 1 FROM recording_sessions WHERE meeting_id = ? AND id != ? AND state != 'cancelled' LIMIT 1", [s.meeting_id, s.id]);
  const hasNotes = db().get('SELECT 1 FROM personal_notes WHERE meeting_id = ? AND deleted_at IS NULL LIMIT 1', [s.meeting_id]);
  const hasAnchors = db().get("SELECT 1 FROM anchors WHERE meeting_id = ? AND type != 'gap' LIMIT 1", [s.meeting_id]);
  if (hasAudio || hasOther || hasNotes || hasAnchors) return;
  db().tx(() => {
    db().run("DELETE FROM upload_sessions WHERE meeting_id = ? AND purpose = 'recording'", [s.meeting_id]);
    db().run('DELETE FROM meetings WHERE id = ?', [s.meeting_id]);
  });
  log.info('capture.empty_draft_removed', { meetingId: s.meeting_id, actor });
}

// ───────────────────────── Heartbeat + stale sweep ─────────────────────────
export interface HeartbeatInput {
  tMs?: number | null;
  clientAtMs?: number | null;
  clockOffsetMs?: number | null;
  deviceState?: 'recording' | 'paused' | 'interrupted' | null;
}

export function heartbeat(userId: string, sessionId: string, input: HeartbeatInput) {
  const now = Date.now();
  let s = getOwnedSession(sessionId, userId);
  const meta = getMeta(s.id);
  const channel = sessionChannel(s.id);
  db().tx(() => {
    db().run('UPDATE recording_sessions SET last_heartbeat = ? WHERE id = ?', [now, s.id]);
    if (channel && input.clockOffsetMs != null && Number.isFinite(input.clockOffsetMs)) {
      db().run('UPDATE channels SET clock_offset_ms = ? WHERE id = ?', [Math.round(input.clockOffsetMs), channel.id]);
    }
    // A device that was marked interrupted (no heartbeat) is back: restore its live state (APP01-F007.6).
    if (s.state === 'recovery_available' && input.deviceState) {
      s = setState(s, input.deviceState, userId, 'device_reconnected');
    }
    if (meta.role === 'host' && s.state === 'recording' && input.tMs != null && Number.isFinite(input.tMs)) {
      const offset = input.clockOffsetMs ?? channel?.clock_offset_ms ?? 0;
      db().run('UPDATE capture_session_meta SET tl_t_ms = ?, tl_server_ms = ?, tl_running = 1 WHERE session_id = ?', [Math.round(input.tMs), serverTimeFor(input.clientAtMs, offset, now), s.id]);
    }
  });
  return getSession(s.id)!;
}

/** Live sessions whose device went silent become Recovery Available (APP01-F007.4); stale failed starts are tidied. */
export function sweepStaleSessions(ownerId: string, now = Date.now()) {
  const stale = db().all<SessionRow>(
    `SELECT * FROM recording_sessions WHERE owner_id = ? AND state IN ('recording','paused','interrupted') AND COALESCE(last_heartbeat, created_at) < ?`,
    [ownerId, now - CAPTURE.staleHeartbeatMs],
  );
  for (const s of stale) {
    db().tx(() => {
      setState(s, 'recovery_available', null, 'heartbeat_lost');
      db().run('UPDATE capture_session_meta SET tl_running = 0 WHERE session_id = ?', [s.id]);
    });
    notifySession({ ...s, state: 'recovery_available' });
  }
  const abandoned = db().all<SessionRow>(
    `SELECT * FROM recording_sessions WHERE owner_id = ? AND state IN ('consent_pending','ready','failed') AND created_at < ?`,
    [ownerId, now - CAPTURE.abandonedReadyMs],
  );
  for (const s of abandoned) {
    db().tx(() => setState(s, 'cancelled', null, 'abandoned_start'));
    removeEmptyDraft(s, 'system');
  }
  return stale.length;
}

// ───────────────────────── Views + events ─────────────────────────
export function notifySession(s: SessionRow) {
  const meta = getMeta(s.id);
  const hostId = meta.role === 'host' ? s.id : meta.host_session_id;
  const hostMeta = hostId ? getMeta(hostId) : meta;
  const host = hostId ? getSession(hostId) : undefined;
  publish(s.owner_id, 'recording.updated', {
    sessionId: s.id,
    meetingId: s.meeting_id,
    role: meta.role,
    state: s.state,
    hostSessionId: hostId,
    hostState: host?.state ?? null,
    timeline: { tMs: hostMeta.tl_t_ms, serverMs: hostMeta.tl_server_ms, running: !!hostMeta.tl_running },
  });
}

export interface DeviceView {
  sessionId: string;
  channelId: string | null;
  role: 'host' | 'channel';
  kind: string | null;
  deviceLabel: string | null;
  state: SessionState;
  lastHeartbeat: number | null;
  connected: boolean;
}

export function meetingDevices(meetingId: string, now = Date.now()): DeviceView[] {
  const rows = db().all<SessionRow & { role: 'host' | 'channel' }>(
    `SELECT s.*, m.role FROM recording_sessions s JOIN capture_session_meta m ON m.session_id = s.id
      WHERE s.meeting_id = ? AND s.state NOT IN ('cancelled') ORDER BY s.created_at`,
    [meetingId],
  );
  return rows.map((r) => {
    const ch = sessionChannel(r.id);
    return {
      sessionId: r.id,
      channelId: ch?.id ?? null,
      role: r.role,
      kind: ch?.kind ?? null,
      deviceLabel: r.device_label,
      state: r.state,
      lastHeartbeat: r.last_heartbeat,
      connected: LIVE_STATES.includes(r.state) && isFresh(r, now),
    };
  });
}

export function sessionView(s: SessionRow, viewerId: string) {
  const now = Date.now();
  const meta = getMeta(s.id);
  const meeting = getMeeting(s.meeting_id);
  const channel = sessionChannel(s.id);
  const hostId = meta.role === 'host' ? s.id : meta.host_session_id;
  const host = hostId && hostId !== s.id ? getSession(hostId) : s;
  const hostMeta = hostId ? getMeta(hostId) : meta;
  const ctx = safeJson(s.context_json);
  const joinCodeValid = meta.role === 'host' && s.join_code && (meta.join_code_expires_at ?? 0) > now && LIVE_STATES.includes(s.state);
  const settings = getSettings(viewerId);
  return {
    id: s.id,
    meetingId: s.meeting_id,
    role: meta.role,
    hostSessionId: hostId,
    hostState: host?.state ?? null,
    state: s.state,
    sourceType: s.source_type,
    deviceLabel: s.device_label,
    startedAt: s.started_at,
    endedAt: s.ended_at,
    lastHeartbeat: s.last_heartbeat,
    consentOk: hasValidConsent(s),
    resumedFrom: s.resumed_from,
    baseSample: meta.base_sample,
    baseMs: samplesToMs(meta.base_sample),
    calendarEndsAt: meta.calendar_ends_at,
    channel: channel ? { id: channel.id, kind: channel.kind, deviceLabel: channel.device_label, clockOffsetMs: channel.clock_offset_ms } : null,
    uploads: sessionUploads(s.id).map((u) => ({ uploadId: u.upload_id, channelId: u.channel_id, expectedChunks: u.expected_chunks, verified: !!u.verified_at, discarded: !!u.discarded_at })),
    meeting: meeting
      ? { id: meeting.id, title: meeting.title, status: meeting.status, lifecycleState: meeting.lifecycle_state, calendarEventId: meeting.calendar_event_id, startedAt: meeting.started_at }
      : null,
    timeline: { tMs: hostMeta.tl_t_ms, serverMs: hostMeta.tl_server_ms, running: !!hostMeta.tl_running, nowMs: timelineAt(hostMeta, now) },
    joinCode: joinCodeValid ? { code: s.join_code!, expiresAt: meta.join_code_expires_at! } : null,
    devices: meetingDevices(s.meeting_id, now),
    context: { templateId: ctx.templateId ?? null, processingMode: ctx.processingMode ?? null, engine: ctx.engine ?? null, lastFailure: ctx.lastFailure ?? null },
    limits: {
      maxRecordingMinutes: settings.maxRecordingMinutes,
      silencePromptMinutes: settings.silencePromptMinutes,
      stillRecordingTimeoutSeconds: settings.stillRecordingTimeoutSeconds,
      shortRecordingSeconds: settings.shortRecordingSeconds,
      autoResumeShortInterruptions: settings.autoResumeShortInterruptions,
      autoResumeThresholdSeconds: settings.autoResumeThresholdSeconds,
    },
    serverMs: now,
  };
}

export type SessionView = ReturnType<typeof sessionView>;

/** Recent sessions of the owner (Processing Center, recovery). */
export function listRecentSessions(ownerId: string, limit = 30) {
  return db().all<SessionRow>('SELECT * FROM recording_sessions WHERE owner_id = ? ORDER BY created_at DESC LIMIT ?', [ownerId, limit]);
}

// ───────────────────────── Segment discard (APP01-F060.1 with APP07-F023) ─────────────────────────
/**
 * A very short RESUMED segment can be discarded on its own (the meeting stays). The audio is kept on
 * the server, excluded from the meeting audio, and can be restored. A first recording is discarded
 * as a whole meeting through POST /api/meetings/[id]/discard (CS-16) instead.
 */
export function discardSegment(userId: string, sessionId: string) {
  const s = getOwnedSession(sessionId, userId);
  const meta = getMeta(s.id);
  if (meta.role !== 'host' || (!s.resumed_from && meta.base_sample === 0)) {
    throw new ApiError(409, 'not_a_segment', 'Only a resumed part of a meeting can be discarded on its own. Discard the meeting instead.');
  }
  const ups = sessionUploads(s.id);
  if (ups.some((u) => u.assembled_asset_id)) {
    throw new ApiError(409, 'segment_already_saved', 'This part is already part of the meeting audio and can no longer be discarded on its own.');
  }
  const now = Date.now();
  db().tx(() => {
    db().run('UPDATE capture_uploads SET discarded_at = ? WHERE session_id = ?', [now, s.id]);
    const baseMs = samplesToMs(meta.base_sample);
    const gaps = db().all<{ id: string }>("SELECT id FROM recording_gaps WHERE meeting_id = ? AND reason = 'resumed' AND start_ms = ?", [s.meeting_id, baseMs]);
    for (const g of gaps) {
      db().run("DELETE FROM anchors WHERE meeting_id = ? AND type = 'gap' AND target_id = ?", [s.meeting_id, g.id]);
      db().run('DELETE FROM recording_gaps WHERE id = ?', [g.id]);
    }
  });
  log.info('capture.segment_discarded', { sessionId: s.id, meetingId: s.meeting_id });
  return getSession(s.id)!;
}

export function restoreSegment(userId: string, sessionId: string) {
  const s = getOwnedSession(sessionId, userId);
  const meta = getMeta(s.id);
  db().tx(() => {
    db().run('UPDATE capture_uploads SET discarded_at = NULL WHERE session_id = ?', [s.id]);
    if (s.state === 'saved') {
      const baseMs = samplesToMs(meta.base_sample);
      recordGap({ ownerId: userId, meetingId: s.meeting_id, channelId: sessionChannel(s.id)?.id ?? null, startMs: baseMs, endMs: baseMs, reason: 'resumed' });
    }
  });
  if (s.state === 'saved') {
    enqueue({
      kind: JOB_KINDS.finalizeRecording,
      userId: s.owner_id,
      meetingId: s.meeting_id,
      lane: 'capture',
      payload: { meetingId: s.meeting_id, sessionId: s.id },
      idempotencyKey: `capture.finalize:${s.id}:restored:${Date.now()}`,
      maxAttempts: 12,
    });
  }
  return getSession(s.id)!;
}
