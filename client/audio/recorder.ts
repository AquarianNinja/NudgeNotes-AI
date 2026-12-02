'use client';

import { ApiClientError, api } from '@/lib/api';
import { enqueueOutbox, getRecording, onCaptureChange, putRecording, requestPersistentStorage, updateRecording, type LocalRecording } from '@/client/offline/db';
import { ensureUploadAgent } from '@/client/offline/uploader';
import type { CapturePrefs } from '@/client/offline/network';
import { syncClock } from './clock';
import { recordingSupport, type MicFailure } from './devices';
import { getEngine, registerEngine, RecorderEngine } from './engine';
import type { TimelineAnchor } from './policy';

/**
 * Start orchestration shared by /record, resume and /join.
 * Order is fixed by APP07-F016 (Rule A): the consent dialog has already been confirmed by the user;
 * the server records the grant when the session is created; only then is the microphone opened.
 * APP01-F055.1: the same clientRequestId is reused on retry, so a failed start never creates a
 * second session and keeps its context (template, mode, preferences).
 */
export interface StartSessionView {
  id: string;
  meetingId: string;
  role: 'host' | 'channel';
  hostSessionId: string | null;
  baseSample: number;
  channel: { id: string } | null;
  calendarEndsAt: number | null;
  timeline: TimelineAnchor & { nowMs: number | null };
  meeting: { title: string } | null;
}

export interface BeginOptions {
  mode: 'new' | 'resume' | 'join';
  ownerId: string;
  clientRequestId: string;
  title: string | null;
  calendar: { id: string; title: string; endsAt: number | null } | null;
  resumeMeetingId?: string | null;
  joinCode?: string | null;
  joinMeetingId?: string | null;
  allowConcurrent?: boolean;
  deviceId: string | null;
  deviceLabel: string;
  deviceKind: 'computer' | 'phone';
  consentWordingVersion: string;
  prefs: CapturePrefs;
  context: Record<string, unknown>;
}

export type BeginResult =
  | { ok: true; engine: RecorderEngine; rec: LocalRecording; offline: boolean }
  | { ok: false; kind: 'api'; error: ApiClientError }
  | { ok: false; kind: 'mic'; failure: MicFailure; engine: RecorderEngine; rec: LocalRecording }
  | { ok: false; kind: 'unsupported'; failure: MicFailure };

let primed: AudioContext | null = null;

/** Call synchronously inside the click that confirms consent (autoplay policies need a gesture). */
export function primeAudio() {
  try {
    if (!primed || primed.state === 'closed') primed = new AudioContext({ latencyHint: 'interactive' });
    if (primed.state === 'suspended') void primed.resume().catch(() => {});
  } catch {
    primed = null;
  }
}

function takePrimed() {
  const c = primed;
  primed = null;
  return c;
}

export async function beginRecording(o: BeginOptions): Promise<BeginResult> {
  const support = recordingSupport();
  if (!support.ok) return { ok: false, kind: 'unsupported', failure: support.failure };
  ensureUploadAgent();
  void requestPersistentStorage();

  // Retry of a failed start in this tab: reuse the engine and the session (F055.1).
  const existing = getEngine(o.clientRequestId);
  const existingRec = await getRecording(o.clientRequestId).catch(() => undefined);
  if (existing && existingRec && existing.state !== 'stopped') {
    const primedCtx = takePrimed();
    if (primedCtx) existing.adoptContext(primedCtx);
    const res = await existing.start(o.deviceId);
    return res.ok ? { ok: true, engine: existing, rec: existingRec, offline: !existingRec.sessionId } : { ok: false, kind: 'mic', failure: res.failure, engine: existing, rec: existingRec };
  }

  const clock = navigator.onLine ? await syncClock({ samples: o.mode === 'join' ? 5 : 3, timeoutMs: o.mode === 'join' ? 4000 : 2500 }).catch(() => null) : null;
  const body = {
    mode: o.mode,
    clientRequestId: o.clientRequestId,
    consent: { wordingVersion: o.consentWordingVersion, confirmedAtClient: Date.now() },
    title: o.title,
    calendarEventId: o.calendar?.id ?? null,
    calendarTitle: o.calendar?.title ?? null,
    calendarEndsAt: o.calendar?.endsAt ?? null,
    templateId: (o.context.templateId as string | null | undefined) ?? null,
    processingMode: (o.context.processingMode as 'on_device' | 'cloud' | undefined) ?? undefined,
    resumeMeetingId: o.resumeMeetingId ?? null,
    joinCode: o.joinCode ?? null,
    joinMeetingId: o.joinMeetingId ?? null,
    allowConcurrent: o.allowConcurrent ?? false,
    deviceLabel: o.deviceLabel,
    deviceKind: o.deviceKind,
    clockOffsetMs: clock?.offsetMs ?? null,
    context: o.context,
  };

  let session: StartSessionView | null = null;
  let offline = false;
  if (existingRec?.sessionId) {
    // Same request already created a session (e.g. page reloaded during start).
    session = (await api<{ session: StartSessionView }>(`/api/recordings/${existingRec.sessionId}`).catch(() => null))?.session ?? null;
  }
  if (!session) {
    try {
      session = (await api<{ session: StartSessionView }>('/api/recordings', { method: 'POST', json: body })).session;
    } catch (err) {
      if (err instanceof ApiClientError) return { ok: false, kind: 'api', error: err };
      // Network failure: a new meeting can start offline; resume/join need the server.
      if (o.mode !== 'new') {
        return { ok: false, kind: 'api', error: new ApiClientError(0, 'offline', 'You are offline. Resuming or joining a meeting needs a connection.') };
      }
      offline = true;
    }
  }

  const now = Date.now();
  const rec: LocalRecording = existingRec ?? {
    key: o.clientRequestId,
    ownerId: o.ownerId,
    role: session?.role ?? (o.mode === 'join' ? 'channel' : 'host'),
    meetingId: session?.meetingId ?? null,
    sessionId: session?.id ?? null,
    channelId: session?.channel?.id ?? null,
    hostSessionId: session?.hostSessionId ?? null,
    title: session?.meeting?.title ?? o.title ?? o.calendar?.title ?? 'New meeting',
    createdAt: now,
    startedAt: null,
    updatedAt: now,
    lastHeartbeat: now,
    state: 'starting',
    stoppedAt: null,
    baseSample: session?.baseSample ?? 0,
    nextSeq: 0,
    totalSamples: 0,
    finalChunkCount: null,
    serverSaved: false,
    uploadPaused: false,
    manualUploadRequested: false,
    verified: false,
    verifiedAt: null,
    serverGone: false,
    context: o.context,
    calendarEndsAt: o.calendar?.endsAt ?? session?.calendarEndsAt ?? null,
  };
  if (session && !rec.sessionId) Object.assign(rec, { sessionId: session.id, meetingId: session.meetingId, channelId: session.channel?.id ?? null, baseSample: session.baseSample });
  await putRecording(rec);
  if (offline) await enqueueOutbox({ recKey: rec.key, kind: 'create_session', payload: body });

  const engine = registerEngine(
    new RecorderEngine({
      key: rec.key,
      role: rec.role,
      meetingId: rec.meetingId,
      sessionId: rec.sessionId,
      baseSample: rec.baseSample,
      prefs: o.prefs,
      calendarEndsAt: rec.calendarEndsAt,
      liveEngine: rec.role === 'host' ? o.prefs.defaultEngine : null,
      clockOffsetMs: clock?.offsetMs ?? 0,
      hostTimeline: session?.timeline ?? null,
    }),
  );
  const ctx = takePrimed();
  if (ctx) engine.adoptContext(ctx);
  if (offline) {
    // When the queued session is created later, hand the server ids to the running engine.
    const off = onCaptureChange(async (k) => {
      if (k !== rec.key) return;
      const r = await getRecording(rec.key);
      if (r?.sessionId) {
        engine.setServerIds({ sessionId: r.sessionId, meetingId: r.meetingId });
        off();
      }
    });
  }
  const res = await engine.start(o.deviceId);
  if (!res.ok) return { ok: false, kind: 'mic', failure: res.failure, engine, rec };
  await updateRecording(rec.key, { state: 'recording' });
  return { ok: true, engine, rec, offline };
}
