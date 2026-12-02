'use client';

import { createLiveTranscriber, type LiveSegment, type LiveTranscriber } from '@/client/transcription/live';
import { enqueueOutbox, putChunk, storageStatus, updateRecording } from '@/client/offline/db';
import { uploadAgent } from '@/client/offline/uploader';
import { api } from '@/lib/api';
import { captureWorkletUrl, type WorkletFrame } from './worklet';
import { micFailure, type MicFailure } from './devices';
import { playFeedback, type FeedbackEvent, type FeedbackProfile } from './feedback';
import {
  CHUNK_SAMPLES,
  DRIFT_REANCHOR_SAMPLES,
  LEVELS,
  SAMPLE_RATE,
  classifyInput,
  idleDecision,
  interruptionDecision,
  meetingMsAt,
  meterLevel,
  msToSamples,
  samplesToMs,
  silenceAlertDue,
  type IdleReason,
  type InputHealth,
  type TimelineAnchor,
} from './policy';

/**
 * Recorder engine (CS-04 client). One instance per recording session, kept in a module registry
 * so the recording survives client-side navigation. Capture path:
 *   getUserMedia → AudioWorklet (16 kHz mono PCM16, 100 ms frames) → ~4 s chunks → IndexedDB → uploader
 * plus live transcription frames, a sound meter, mic-failure vs silence detection (APP01-F061.1),
 * forgot-to-stop (APP01-F062), short-interruption auto-resume (APP01-F007.6), wake lock and
 * "Leave page?" protection. Feedback fires only after a confirmed state change (APP01-F061).
 */
export type EngineState = 'idle' | 'acquiring' | 'recording' | 'paused' | 'interrupted' | 'stopping' | 'stopped' | 'failed';

export interface EngineSnapshot {
  key: string;
  role: 'host' | 'channel';
  state: EngineState;
  timelineMs: number;
  recordedMs: number;
  level: number;
  levels: number[];
  health: InputHealth;
  deviceId: string | null;
  deviceLabel: string | null;
  failure: MicFailure | null;
  silenceAlert: boolean;
  idlePrompt: { reason: IdleReason; openedAt: number; deadline: number } | null;
  interruption: { since: number; reason: 'mic_disconnected' | 'audio_interrupted'; long: boolean; autoResuming: boolean } | null;
  hostHold: boolean;
  wakeLock: 'active' | 'unsupported' | 'released' | 'error' | 'off';
  live: { status: 'off' | 'loading' | 'ready' | 'unavailable' | 'error'; message?: string; progress?: number; segments: LiveSegment[] };
  warnings: { batteryLow: boolean; storageLow: boolean; storageError: boolean };
  limitSoon: boolean;
  stopReason: string | null;
  sessionId: string | null;
  meetingId: string | null;
}

export interface EnginePrefs {
  feedbackProfile: FeedbackProfile;
  autoResumeShortInterruptions: boolean;
  autoResumeThresholdSeconds: number;
  silencePromptMinutes: number;
  stillRecordingTimeoutSeconds: number;
  maxRecordingMinutes: number;
}

export interface EngineOptions {
  key: string;
  role: 'host' | 'channel';
  meetingId: string | null;
  sessionId: string | null;
  baseSample: number;
  prefs: EnginePrefs;
  calendarEndsAt: number | null;
  liveEngine: string | null;
  clockOffsetMs: number;
  hostTimeline?: TimelineAnchor | null;
}

const LEVEL_BARS = 56;
const ACTIVE: EngineState[] = ['acquiring', 'recording', 'paused', 'interrupted', 'stopping'];

async function sha256Hex(buf: ArrayBuffer) {
  const d = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('');
}

export class RecorderEngine {
  readonly key: string;
  readonly role: 'host' | 'channel';
  private opts: EngineOptions;
  private listeners = new Set<() => void>();
  private snap: EngineSnapshot;

  private ctx: AudioContext | null = null;
  private node: AudioWorkletNode | null = null;
  private sink: GainNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private track: MediaStreamTrack | null = null;
  private ackWaiters = new Map<string, () => void>();

  private chunkBuf = new Int16Array(CHUNK_SAMPLES);
  private chunkFill = 0;
  private chunkStart = 0;
  private cursorSample: number;
  private recordedSamples = 0;
  private seq = 0;
  private writeChain: Promise<void> = Promise.resolve();
  private anchored: boolean;

  private live: LiveTranscriber | null = null;
  private liveSegments = new Map<string, LiveSegment>();

  private captureStartedAt = 0;
  private maxRmsSinceStart = 0;
  private zeroRunMs = 0;
  private recentMax: number[] = [];
  private silenceHandled = false;
  private lastActivityAt = Date.now();
  private calendarPromptDone = false;
  private limitMs: number | null;
  private muteStartedMs: number | null = null;

  private timers: ReturnType<typeof setInterval>[] = [];
  private retryTimer: ReturnType<typeof setInterval> | null = null;
  private lastServerBeat = 0;
  private wakeSentinel: WakeLockSentinel | null = null;
  private releaseLock: (() => void) | null = null;
  private manualPause = false;
  private pendingSave: { reason: string; at: number; segments: LiveSegment[] } | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(opts: EngineOptions) {
    this.opts = opts;
    this.key = opts.key;
    this.role = opts.role;
    this.cursorSample = opts.baseSample;
    this.chunkStart = opts.baseSample;
    this.anchored = opts.role === 'host';
    this.limitMs = opts.prefs.maxRecordingMinutes > 0 ? opts.prefs.maxRecordingMinutes * 60_000 : null;
    this.snap = {
      key: opts.key,
      role: opts.role,
      state: 'idle',
      timelineMs: samplesToMs(opts.baseSample),
      recordedMs: 0,
      level: 0,
      levels: new Array(LEVEL_BARS).fill(0),
      health: 'ok',
      deviceId: null,
      deviceLabel: null,
      failure: null,
      silenceAlert: false,
      idlePrompt: null,
      interruption: null,
      hostHold: opts.role === 'channel' && !opts.hostTimeline?.running,
      wakeLock: 'off',
      live: { status: 'off', segments: [] },
      warnings: { batteryLow: false, storageLow: false, storageError: false },
      limitSoon: false,
      stopReason: null,
      sessionId: opts.sessionId,
      meetingId: opts.meetingId,
    };
  }

  // ───────────────────────── Subscription ─────────────────────────
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  getSnapshot = () => this.snap;
  private emit(patch: Partial<EngineSnapshot> = {}) {
    this.snap = {
      ...this.snap,
      ...patch,
      timelineMs: samplesToMs(this.cursorSample),
      recordedMs: samplesToMs(this.recordedSamples),
    };
    this.listeners.forEach((fn) => fn());
  }
  get state() {
    return this.snap.state;
  }
  isActive() {
    return ACTIVE.includes(this.snap.state);
  }
  setServerIds(ids: { sessionId: string | null; meetingId: string | null }) {
    this.opts = { ...this.opts, ...ids };
    this.emit({ sessionId: ids.sessionId, meetingId: ids.meetingId });
    if (ids.meetingId && this.role === 'host' && this.snap.live.status === 'off' && this.isActive()) void this.startLive();
  }
  updatePrefs(p: Partial<EnginePrefs>) {
    this.opts = { ...this.opts, prefs: { ...this.opts.prefs, ...p } };
  }
  private feedback(e: FeedbackEvent) {
    playFeedback(e, this.opts.prefs.feedbackProfile);
  }

  // ───────────────────────── Audio graph ─────────────────────────
  /** Use an AudioContext created inside the user's click (see primeAudio). */
  adoptContext(ctx: AudioContext) {
    if (this.ctx || ctx.state === 'closed') {
      if (ctx !== this.ctx) void ctx.close().catch(() => {});
      return;
    }
    this.ctx = ctx;
    ctx.onstatechange = () => this.onContextState();
  }

  /** Create the AudioContext inside the user's click (autoplay rules); safe to call twice. */
  prepareContext() {
    if (!this.ctx) {
      this.ctx = new AudioContext({ latencyHint: 'interactive' });
      this.ctx.onstatechange = () => this.onContextState();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private async openStream(deviceId: string | null) {
    return navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: deviceId ? { exact: deviceId } : undefined,
        channelCount: { ideal: 1 },
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
  }

  private async attach(stream: MediaStream) {
    const ctx = this.prepareContext();
    if (!this.node) {
      await ctx.audioWorklet.addModule(captureWorkletUrl());
      this.node = new AudioWorkletNode(ctx, 'nudge-capture', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [1],
        channelCount: 1,
        channelCountMode: 'explicit',
        channelInterpretation: 'speakers',
      });
      this.sink = ctx.createGain();
      this.sink.gain.value = 0;
      this.node.connect(this.sink).connect(ctx.destination);
      this.node.port.onmessage = (e: MessageEvent) => this.onWorklet(e.data);
    }
    this.source?.disconnect();
    this.stopTracks();
    this.stream = stream;
    this.track = stream.getAudioTracks()[0] ?? null;
    this.source = ctx.createMediaStreamSource(stream);
    this.source.connect(this.node);
    if (ctx.state !== 'running') await ctx.resume().catch(() => {});
    const t = this.track;
    if (t) {
      t.onended = () => this.track === t && this.onTrackEnded();
      t.onmute = () => this.track === t && this.onTrackMute(true);
      t.onunmute = () => this.track === t && this.onTrackMute(false);
    }
    this.emit({ deviceId: t?.getSettings().deviceId ?? null, deviceLabel: t?.label || 'Microphone', health: 'ok', failure: null });
  }

  private stopTracks() {
    this.stream?.getTracks().forEach((t) => {
      t.onended = null;
      t.onmute = null;
      t.onunmute = null;
      t.stop();
    });
    this.stream = null;
    this.track = null;
  }

  private ack(type: 'capturing' | 'held' | 'flushed', send: 'capture' | 'hold' | 'flush', timeoutMs = 3000) {
    return new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => {
        this.ackWaiters.delete(type);
        resolve(false);
      }, timeoutMs);
      this.ackWaiters.set(type, () => {
        clearTimeout(timer);
        resolve(true);
      });
      this.node?.port.postMessage({ type: send });
    });
  }

  private onWorklet(msg: WorkletFrame | { type: 'capturing' | 'held' | 'flushed' }) {
    if (msg.type === 'frame') return this.onFrame(msg);
    const w = this.ackWaiters.get(msg.type);
    if (w) {
      this.ackWaiters.delete(msg.type);
      w();
    }
  }

  // ───────────────────────── Start / pause / resume / stop ─────────────────────────
  /** Open the microphone and start capturing. Consent was confirmed before this is called (APP07-F016). */
  async start(deviceId: string | null): Promise<{ ok: true } | { ok: false; failure: MicFailure }> {
    if (this.snap.state === 'recording') return { ok: true };
    this.emit({ state: 'acquiring', failure: null });
    let stream: MediaStream;
    try {
      stream = await this.openStream(deviceId);
    } catch (err) {
      const failure = micFailure(err);
      this.emit({ state: 'failed', failure });
      await enqueueOutbox({ recKey: this.key, kind: 'state', payload: { to: 'failed', failure: { code: failure.code }, clientAtMs: Date.now() } });
      uploadAgent.kick();
      return { ok: false, failure };
    }
    try {
      await this.attach(stream);
      const confirmed = await this.ack('capturing', 'capture');
      if (!confirmed) throw new Error('worklet_unconfirmed');
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      const failure: MicFailure = {
        code: 'unknown',
        title: 'Audio could not start',
        message: 'The browser opened the microphone but audio processing did not start. Your meeting details are kept — try again.',
        steps: ['Close other tabs that use audio, then select Try again.'],
        retryable: true,
      };
      this.emit({ state: 'failed', failure });
      return { ok: false, failure };
    }
    // Confirmed: capture is running.
    this.captureStartedAt = Date.now();
    this.maxRmsSinceStart = 0;
    this.silenceHandled = false;
    this.lastActivityAt = Date.now();
    this.manualPause = false;
    this.emit({ state: 'recording', failure: null, silenceAlert: false });
    await updateRecording(this.key, { state: 'recording', startedAt: Date.now(), lastHeartbeat: Date.now() });
    await enqueueOutbox({ recKey: this.key, kind: 'state', payload: { to: 'recording', tMs: samplesToMs(this.cursorSample), clientAtMs: Date.now() } });
    uploadAgent.kick();
    this.feedback('start');
    this.holdLock();
    void this.acquireWakeLock();
    this.startTimers();
    if (this.role === 'host') void this.startLive();
    return { ok: true };
  }

  async pause() {
    if (this.snap.state !== 'recording' || this.role !== 'host') return;
    await this.ack('held', 'hold');
    this.persistChunk();
    this.manualPause = true;
    this.emit({ state: 'paused' });
    await updateRecording(this.key, { state: 'paused' });
    await enqueueOutbox({ recKey: this.key, kind: 'state', payload: { to: 'paused', tMs: samplesToMs(this.cursorSample), clientAtMs: Date.now(), reason: 'user_paused' } });
    uploadAgent.kick();
    this.feedback('pause');
  }

  async resume() {
    if (this.snap.state !== 'paused' || this.role !== 'host') return;
    if (!this.track || this.track.readyState === 'ended') {
      // The microphone went away while paused: reopen it (the user asked to resume).
      try {
        await this.attach(await this.openStream(this.snap.deviceId));
      } catch (err) {
        this.emit({ failure: micFailure(err) });
        return;
      }
    }
    const ok = await this.ack('capturing', 'capture');
    if (!ok) return;
    this.manualPause = false;
    this.lastActivityAt = Date.now();
    this.emit({ state: 'recording', failure: null });
    await updateRecording(this.key, { state: 'recording' });
    await enqueueOutbox({ recKey: this.key, kind: 'state', payload: { to: 'recording', tMs: samplesToMs(this.cursorSample), clientAtMs: Date.now(), reason: 'user_resumed' } });
    uploadAgent.kick();
    this.feedback('resume');
  }

  /** A start that never captured audio: cancel it (the server removes an empty draft, APP01-F055.1). */
  async cancel() {
    if (this.recordedSamples > 0 || this.seq > 0 || this.snap.state === 'recording' || this.snap.state === 'paused') return false;
    this.teardownAudio();
    await updateRecording(this.key, { state: 'discarded' });
    await enqueueOutbox({ recKey: this.key, kind: 'state', payload: { to: 'cancelled', reason: 'user_cancelled', clientAtMs: Date.now() } });
    uploadAgent.kick();
    engines.delete(this.key);
    this.emit({ state: 'stopped', stopReason: 'cancelled' });
    return true;
  }

  /** Stop always saves (APP01-F062). Resolves once every chunk is safely on this device. */
  async stop(reason = 'user_stopped', opts: { deferSave?: boolean } = {}): Promise<{ recordedMs: number; chunkCount: number }> {
    if (!this.captureStartedAt && this.seq === 0) {
      await this.cancel();
      return { recordedMs: 0, chunkCount: 0 };
    }
    if (this.snap.state === 'stopped' || this.snap.state === 'stopping') {
      await this.writeChain;
      return { recordedMs: samplesToMs(this.recordedSamples), chunkCount: this.seq };
    }
    if (this.snap.state === 'recording') await this.ack('held', 'hold', 1500);
    this.emit({ state: 'stopping', idlePrompt: null });
    this.persistChunk();
    await this.writeChain;
    this.teardownAudio();
    let segments: LiveSegment[] = [];
    if (this.live) {
      segments = await this.live.stop().catch(() => []);
      this.live = null;
    }
    const now = Date.now();
    await updateRecording(this.key, { state: 'stopped', stoppedAt: now, finalChunkCount: this.seq, totalSamples: this.recordedSamples, shortPromptPending: !!opts.deferSave });
    this.pendingSave = { reason, at: now, segments };
    if (opts.deferSave) {
      // Short resumed segment (APP01-F060.1): the Keep/Discard answer comes first; Keep is the default.
      this.saveTimer = setTimeout(() => void this.commitSave(), 60_000);
    } else {
      await this.commitSave();
    }
    this.emit({ state: 'stopped', stopReason: reason, level: 0 });
    this.feedback('stop');
    return { recordedMs: samplesToMs(this.recordedSamples), chunkCount: this.seq };
  }

  /** Declare the stopped recording as saved (chunk counts) and queue the live transcript. Idempotent. */
  async commitSave() {
    const p = this.pendingSave;
    if (!p) return;
    this.pendingSave = null;
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null;
    await updateRecording(this.key, { shortPromptPending: false });
    await enqueueOutbox({
      recKey: this.key,
      kind: 'state',
      payload: {
        to: 'saved',
        tMs: samplesToMs(this.cursorSample),
        clientAtMs: p.at,
        reason: p.reason.slice(0, 40),
        channels: [{ channelId: '$channel', chunkCount: this.seq, sampleCount: this.recordedSamples }],
      },
    });
    const finals = p.segments.filter((s) => s.final && s.text.trim());
    if (finals.length && this.role === 'host') {
      // APP01-F006: the live transcript is kept as its own version (route owned by CS-07).
      await enqueueOutbox({
        recKey: this.key,
        kind: 'live_transcript',
        payload: {
          engine: this.opts.liveEngine ? `live:${this.opts.liveEngine}` : 'live',
          kind: 'live',
          language: 'en',
          durationMs: samplesToMs(this.recordedSamples),
          segments: finals.map((s) => ({ segKey: s.segKey, startMs: Math.round(s.startMs), endMs: Math.round(s.endMs), text: s.text, speakerKey: s.speakerKey ?? undefined })),
        },
      });
    }
    uploadAgent.kick();
  }

  /** Switch microphone mid-recording without a gap in the timeline (APP01-F061.1 "switch microphone"). */
  async switchDevice(deviceId: string | null) {
    try {
      const stream = await this.openStream(deviceId);
      await this.attach(stream);
      this.captureStartedAt = Date.now();
      this.maxRmsSinceStart = 0;
      this.zeroRunMs = 0;
      this.silenceHandled = false;
      this.emit({ silenceAlert: false });
      if (this.snap.state === 'interrupted') await this.resumeAfterInterruption(false);
      return true;
    } catch (err) {
      this.emit({ failure: micFailure(err) });
      return false;
    }
  }

  dismissSilenceAlert() {
    this.silenceHandled = true;
    this.emit({ silenceAlert: false });
  }

  /** "Still recording?" → Keep recording (or Extend at the duration limit). */
  answerIdlePrompt() {
    const p = this.snap.idlePrompt;
    if (!p) return;
    if (p.reason === 'limit') this.limitMs = (this.limitMs ?? 0) + 30 * 60_000;
    if (p.reason === 'calendar_end') this.calendarPromptDone = true;
    this.lastActivityAt = Date.now();
    this.emit({ idlePrompt: null, limitSoon: false });
  }

  // ───────────────────────── Frames + chunks ─────────────────────────
  private onFrame(f: WorkletFrame) {
    if (this.snap.state !== 'recording') return;
    const pcm = new Int16Array(f.pcm);
    const n = pcm.length;
    if (!n) return;
    const now = Date.now();
    const frameMs = (n / SAMPLE_RATE) * 1000;
    if (this.role === 'channel') {
      if (this.snap.hostHold) return;
      if (!this.anchored) {
        // Place this device's audio on the host's meeting timeline (R-05).
        const serverNow = now + this.opts.clockOffsetMs - frameMs - (this.ctx?.baseLatency ?? 0) * 1000;
        const tMs = this.opts.hostTimeline ? meetingMsAt(this.opts.hostTimeline, serverNow) : null;
        if (tMs == null) return;
        this.persistChunk();
        this.cursorSample = msToSamples(tMs);
        this.chunkStart = this.cursorSample;
        this.anchored = true;
      }
    }
    let off = 0;
    while (off < n) {
      const take = Math.min(n - off, CHUNK_SAMPLES - this.chunkFill);
      this.chunkBuf.set(pcm.subarray(off, off + take), this.chunkFill);
      this.chunkFill += take;
      off += take;
      this.cursorSample += take;
      this.recordedSamples += take;
      if (this.chunkFill >= CHUNK_SAMPLES) this.persistChunk();
    }
    // Levels and input health.
    const rms = f.rms;
    this.maxRmsSinceStart = Math.max(this.maxRmsSinceStart, rms);
    this.zeroRunMs = f.allZero ? this.zeroRunMs + frameMs : 0;
    if (rms >= LEVELS.voiceRms) this.lastActivityAt = now;
    this.recentMax.push(rms);
    if (this.recentMax.length > 30) this.recentMax.shift();
    const level = meterLevel(rms);
    const levels = this.snap.levels.slice(1);
    levels.push(level);
    const health = classifyInput({
      trackEnded: this.track?.readyState === 'ended',
      trackMuted: !!this.track?.muted,
      zeroRunMs: this.zeroRunMs,
      recentMaxRms: this.recentMax.length >= 20 ? Math.max(...this.recentMax) : 1,
    });
    this.live?.pushPcm(pcm, SAMPLE_RATE, samplesToMs(this.cursorSample - n));
    this.emit({ level, levels, health });
  }

  /** Persist the current chunk to IndexedDB (ordered write chain). */
  private persistChunk() {
    const samples = this.chunkFill;
    if (!samples) return;
    const data = this.chunkBuf.slice(0, samples);
    const seq = this.seq++;
    const startSample = this.chunkStart;
    this.chunkStart = startSample + samples;
    this.chunkFill = 0;
    if (this.role === 'channel' && this.opts.hostTimeline?.running) {
      // The chunk's last sample was captured ~one output latency ago.
      const expectedMs = meetingMsAt(this.opts.hostTimeline, Date.now() + this.opts.clockOffsetMs - (this.ctx?.baseLatency ?? 0) * 1000);
      if (expectedMs != null && Math.abs(msToSamples(expectedMs) - this.chunkStart) > DRIFT_REANCHOR_SAMPLES) this.anchored = false;
    }
    const totalAfter = this.recordedSamples;
    this.writeChain = this.writeChain.then(async () => {
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          const sha = await sha256Hex(data.buffer);
          await putChunk({ key: this.key, seq, startSample, samples, sha256: sha, data: data.buffer, uploaded: 0, createdAt: Date.now() });
          await updateRecording(this.key, { nextSeq: seq + 1, totalSamples: totalAfter, lastHeartbeat: Date.now() });
          if (this.snap.warnings.storageError) this.emit({ warnings: { ...this.snap.warnings, storageError: false } });
          uploadAgent.kick();
          return;
        } catch {
          this.emit({ warnings: { ...this.snap.warnings, storageError: true } });
          await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        }
      }
    });
  }

  // ───────────────────────── Interruptions (APP01-F007.6) ─────────────────────────
  private onTrackEnded() {
    if (this.snap.state === 'recording') void this.enterInterruption('mic_disconnected');
  }

  private onTrackMute(muted: boolean) {
    if (muted) {
      this.muteStartedMs = samplesToMs(this.cursorSample);
      this.emit({ health: 'muted' });
    } else {
      const start = this.muteStartedMs;
      this.muteStartedMs = null;
      const end = samplesToMs(this.cursorSample);
      if (start != null && end - start >= 2000 && this.snap.state === 'recording') {
        void enqueueOutbox({ recKey: this.key, kind: 'state', payload: { to: 'recording', gap: { startMs: start, endMs: end, reason: 'mic_muted' }, clientAtMs: Date.now() } });
      }
      this.emit({ health: 'ok' });
    }
  }

  private onContextState() {
    const st = this.ctx?.state as string | undefined;
    if (!st) return;
    if ((st === 'interrupted' || st === 'suspended') && this.snap.state === 'recording') void this.enterInterruption('audio_interrupted');
    if (st === 'running' && this.snap.state === 'interrupted' && this.snap.interruption?.reason === 'audio_interrupted' && this.snap.interruption.autoResuming) {
      void this.resumeAfterInterruption(true);
    }
  }

  private async enterInterruption(reason: 'mic_disconnected' | 'audio_interrupted') {
    if (this.snap.state !== 'recording') return;
    this.persistChunk();
    const since = Date.now();
    const autoResume = this.opts.prefs.autoResumeShortInterruptions;
    this.emit({ state: 'interrupted', interruption: { since, reason, long: false, autoResuming: autoResume } });
    await updateRecording(this.key, { state: 'interrupted' });
    await enqueueOutbox({ recKey: this.key, kind: 'state', payload: { to: 'interrupted', tMs: samplesToMs(this.cursorSample), clientAtMs: since, reason } });
    uploadAgent.kick();
    this.feedback('alert');
    if (this.retryTimer) clearInterval(this.retryTimer);
    this.retryTimer = setInterval(() => void this.tryAutoResume(), 1500);
  }

  private async tryAutoResume() {
    const it = this.snap.interruption;
    if (!it || this.snap.state !== 'interrupted') {
      if (this.retryTimer) clearInterval(this.retryTimer);
      this.retryTimer = null;
      return;
    }
    const decision = interruptionDecision({
      interruptedMs: Date.now() - it.since,
      autoResume: this.opts.prefs.autoResumeShortInterruptions,
      thresholdMs: this.opts.prefs.autoResumeThresholdSeconds * 1000,
      manualPause: this.manualPause,
      consentValid: true, // same authorised session: the grant made at start is still on the session
    });
    if (decision === 'ask') {
      if (this.retryTimer) clearInterval(this.retryTimer);
      this.retryTimer = null;
      this.emit({ interruption: { ...it, long: true, autoResuming: false } });
      return;
    }
    try {
      if (it.reason === 'audio_interrupted') {
        await this.ctx?.resume();
        if (this.ctx?.state === 'running') await this.resumeAfterInterruption(true);
      } else {
        const stream = await this.openStream(this.snap.deviceId).catch(() => this.openStream(null));
        await this.attach(stream);
        await this.resumeAfterInterruption(true);
      }
    } catch {
      /* keep trying until the threshold */
    }
  }

  /** Continue after an interruption; the gap is always marked on the timeline. */
  async resumeAfterInterruption(auto: boolean) {
    const it = this.snap.interruption;
    if (this.snap.state !== 'interrupted' || !it) return;
    if (!auto && (!this.track || this.track.readyState === 'ended')) {
      try {
        await this.attach(await this.openStream(this.snap.deviceId).catch(() => this.openStream(null)));
      } catch (err) {
        this.emit({ failure: micFailure(err) });
        return;
      }
    }
    if (this.ctx && this.ctx.state !== 'running') await this.ctx.resume().catch(() => {});
    const ok = await this.ack('capturing', 'capture');
    if (!ok) return;
    if (this.retryTimer) clearInterval(this.retryTimer);
    this.retryTimer = null;
    const tMs = samplesToMs(this.cursorSample);
    const wallMs = Date.now() - it.since;
    this.emit({ state: 'recording', interruption: null, failure: null });
    await updateRecording(this.key, { state: 'recording' });
    await enqueueOutbox({
      recKey: this.key,
      kind: 'state',
      payload: { to: 'recording', tMs, clientAtMs: Date.now(), reason: auto ? 'auto_resumed' : 'user_resumed', gap: { startMs: tMs, endMs: tMs, wallMs, reason: it.long ? 'long_interruption' : 'interruption' } },
    });
    uploadAgent.kick();
    this.feedback('resume');
  }

  // ───────────────────────── Joined microphone follows the host (APP07-F018, APP01-F058) ─────────────────────────
  onHostUpdate(u: { hostState: string | null; timeline: TimelineAnchor | null; clockOffsetMs?: number }) {
    if (this.role !== 'channel') return;
    if (u.timeline) this.opts = { ...this.opts, hostTimeline: u.timeline };
    if (u.clockOffsetMs != null) this.opts = { ...this.opts, clockOffsetMs: u.clockOffsetMs };
    if (!this.isActive()) return;
    const hs = u.hostState;
    if (hs === 'saved' || hs === 'cancelled' || hs === 'failed') {
      void this.stop('host_stopped');
      return;
    }
    const running = hs === 'recording' && !!u.timeline?.running;
    if (running && this.snap.hostHold) {
      this.anchored = false;
      this.emit({ hostHold: false });
    } else if (!running && !this.snap.hostHold) {
      this.persistChunk();
      this.anchored = false;
      this.emit({ hostHold: true });
    }
  }

  // ───────────────────────── Timers: heartbeat, idle, health ─────────────────────────
  private startTimers() {
    if (this.timers.length) return;
    this.timers.push(setInterval(() => this.tick(), 1000));
    this.timers.push(setInterval(() => void this.slowChecks(), 60_000));
    void this.slowChecks();
  }

  private tick() {
    const st = this.snap.state;
    if (st !== 'recording' && st !== 'paused' && st !== 'interrupted') return;
    const now = Date.now();
    void updateRecording(this.key, { lastHeartbeat: now }).catch(() => {});
    if (now - this.lastServerBeat > 10_000) {
      this.lastServerBeat = now;
      void this.serverHeartbeat();
    }
    if (st === 'interrupted') return;
    const p = this.snap.idlePrompt;
    const d = idleDecision({
      nowMs: now,
      lastActivityAtMs: this.lastActivityAt,
      silencePromptMs: this.opts.prefs.silencePromptMinutes * 60_000,
      calendarEndsAtMs: this.opts.calendarEndsAt,
      calendarPromptDone: this.calendarPromptDone,
      recordedMs: samplesToMs(this.recordedSamples),
      limitMs: this.role === 'host' ? this.limitMs : null,
      prompt: p ? { reason: p.reason, openedAtMs: p.openedAt } : null,
      responseTimeoutMs: this.opts.prefs.stillRecordingTimeoutSeconds * 1000,
      paused: st === 'paused' || this.snap.hostHold,
    });
    if (d.action === 'prompt') {
      this.emit({ idlePrompt: { reason: d.reason, openedAt: now, deadline: now + this.opts.prefs.stillRecordingTimeoutSeconds * 1000 } });
      this.feedback('alert');
    } else if (d.action === 'auto_stop') {
      // No response: stop and save (never discards).
      void this.stop(`auto_stop_${d.reason}`);
      return;
    }
    if (this.limitMs != null && this.role === 'host') {
      const soon = this.limitMs - samplesToMs(this.recordedSamples) <= 5 * 60_000;
      if (soon !== this.snap.limitSoon) this.emit({ limitSoon: soon });
    }
    if (st === 'recording' && silenceAlertDue({ elapsedMs: now - this.captureStartedAt, maxRmsSinceStart: this.maxRmsSinceStart, zeroRunMs: this.zeroRunMs, alreadyHandled: this.silenceHandled })) {
      this.silenceHandled = true;
      this.emit({ silenceAlert: true });
      this.feedback('alert');
    }
  }

  private async serverHeartbeat() {
    if (!this.opts.sessionId || !navigator.onLine) return;
    const st = this.snap.state;
    try {
      const res = await api<{ state: string; hostState: string | null; timeline: TimelineAnchor & { nowMs: number | null } }>(`/api/recordings/${this.opts.sessionId}/heartbeat`, {
        method: 'POST',
        json: {
          tMs: samplesToMs(this.cursorSample),
          clientAtMs: Date.now(),
          clockOffsetMs: this.opts.clockOffsetMs,
          deviceState: st === 'recording' || st === 'paused' || st === 'interrupted' ? st : null,
        },
      });
      this.onHostUpdate({ hostState: res.hostState, timeline: res.timeline });
    } catch {
      /* offline: local heartbeat continues; the server marks the session interrupted if this lasts */
    }
  }

  private async slowChecks() {
    const st = await storageStatus();
    const storageLow = st.quota != null && st.usage != null && st.quota - st.usage < 300 * 1024 * 1024;
    let batteryLow = false;
    try {
      const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean }> };
      const b = await nav.getBattery?.();
      batteryLow = !!b && !b.charging && b.level <= 0.15;
    } catch {
      /* not supported */
    }
    this.emit({ warnings: { ...this.snap.warnings, storageLow, batteryLow } });
  }

  // ───────────────────────── Live transcription (CS-07 interface) ─────────────────────────
  private async startLive() {
    if (!this.opts.liveEngine || !this.opts.meetingId) {
      this.emit({ live: { status: this.opts.meetingId ? 'unavailable' : 'off', segments: [] } });
      return;
    }
    this.emit({ live: { status: 'loading', segments: [] } });
    try {
      const t = await createLiveTranscriber({
        engine: this.opts.liveEngine,
        meetingId: this.opts.meetingId,
        onSegment: (s) => {
          this.liveSegments.set(s.segKey, s);
          const segments = [...this.liveSegments.values()].sort((a, b) => a.startMs - b.startMs).slice(-200);
          this.emit({ live: { ...this.snap.live, segments } });
        },
        onStatus: (s) => this.emit({ live: { ...this.snap.live, status: s.state === 'error' ? 'error' : s.state, message: s.message, progress: s.progress } }),
      });
      if (!t) {
        this.emit({ live: { status: 'unavailable', segments: [] } });
        return;
      }
      this.live = t;
      if (this.snap.live.status === 'loading') this.emit({ live: { ...this.snap.live, status: 'ready' } });
    } catch {
      this.emit({ live: { status: 'error', message: 'Live transcript stopped. Recording continues.', segments: [] } });
    }
  }

  // ───────────────────────── Wake lock, locks, teardown ─────────────────────────
  private async acquireWakeLock() {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinel> } };
    if (!nav.wakeLock) {
      this.emit({ wakeLock: 'unsupported' });
      return;
    }
    try {
      this.wakeSentinel = await nav.wakeLock.request('screen');
      this.emit({ wakeLock: 'active' });
      this.wakeSentinel.addEventListener('release', () => this.emit({ wakeLock: this.isActive() ? 'released' : 'off' }));
    } catch {
      this.emit({ wakeLock: 'error' });
    }
  }

  /** Re-acquire the screen wake lock when the tab becomes visible again. */
  onVisible() {
    if (this.isActive() && this.snap.wakeLock !== 'active' && this.snap.wakeLock !== 'unsupported') void this.acquireWakeLock();
    if (this.ctx?.state === 'suspended' && this.snap.state === 'recording') void this.ctx.resume().catch(() => {});
  }

  private holdLock() {
    const locks = (navigator as Navigator & { locks?: LockManager }).locks;
    if (!locks?.request || this.releaseLock) return;
    void locks.request(`nudge-rec-${this.key}`, () => new Promise<void>((resolve) => (this.releaseLock = resolve)));
  }

  private teardownAudio() {
    this.timers.forEach(clearInterval);
    this.timers = [];
    if (this.retryTimer) clearInterval(this.retryTimer);
    this.retryTimer = null;
    this.source?.disconnect();
    this.node?.disconnect();
    this.sink?.disconnect();
    this.stopTracks();
    if (this.ctx) {
      this.ctx.onstatechange = null;
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.node = null;
    this.sink = null;
    this.source = null;
    void this.wakeSentinel?.release().catch(() => {});
    this.wakeSentinel = null;
    this.releaseLock?.();
    this.releaseLock = null;
    this.emit({ wakeLock: 'off' });
  }

  /** Release a never-started engine (failed start that the user cancelled). */
  dispose() {
    if (this.snap.state === 'recording' || this.snap.state === 'paused') return;
    this.teardownAudio();
    engines.delete(this.key);
  }
}

// ───────────────────────── Registry + page-leave protection ─────────────────────────
type G = { __nudgeEngines?: Map<string, RecorderEngine>; __nudgeUnloadBound?: boolean };
const g = globalThis as unknown as G;
const engines: Map<string, RecorderEngine> = (g.__nudgeEngines ??= new Map());

export function getEngine(key: string) {
  return engines.get(key);
}

export function findEngineBySession(sessionId: string) {
  return [...engines.values()].find((e) => e.getSnapshot().sessionId === sessionId);
}

export function activeEngines() {
  return [...engines.values()].filter((e) => e.isActive());
}

export function liveEngineKeys() {
  return new Set(activeEngines().map((e) => e.key));
}

export function registerEngine(e: RecorderEngine) {
  engines.set(e.key, e);
  bindPageProtection();
  uploadAgent.setRecorderProbe(() => activeEngines().length > 0);
  return e;
}

function bindPageProtection() {
  if (g.__nudgeUnloadBound || typeof window === 'undefined') return;
  g.__nudgeUnloadBound = true;
  // "Leave page?" (APP02-F042) is bound by the upload agent, which asks this registry via the probe.
  uploadAgent.start();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') activeEngines().forEach((e) => e.onVisible());
  });
}
