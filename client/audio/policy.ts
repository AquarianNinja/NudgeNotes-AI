/**
 * Pure capture policies shared by the recorder engine, uploader and tests (no DOM access here).
 * Thresholds marked "placeholder" are implementation values, listed in docs/open-questions/capture.md.
 */
export const SAMPLE_RATE = 16_000;
export const FRAME_SAMPLES = 1_600; // 100 ms frames from the worklet
export const CHUNK_SAMPLES = SAMPLE_RATE * 4; // ~4 s chunks (128 KB PCM16) persisted + uploaded
export const samplesToMs = (n: number) => Math.round(n / 16);
export const msToSamples = (ms: number) => Math.round(ms * 16);

/** Level thresholds (linear RMS 0..1). Placeholders tuned for speech capture. */
export const LEVELS = {
  /** Above this a frame counts as voice/activity for forgot-to-stop (≈ −44 dBFS). */
  voiceRms: 0.006,
  /** Below this the room is effectively silent (≈ −56 dBFS). */
  quietRms: 0.0016,
  /** Continuous exact-zero samples for this long = microphone failure, not silence. */
  zeroRunMs: 2_000,
  /** Silence alert check window after (re)start (APP01-F061.1 "first seconds"). Placeholder. */
  silenceCheckMs: 5_000,
};

export function rmsToDb(rms: number) {
  return rms <= 0 ? -100 : Math.max(-100, 20 * Math.log10(rms));
}

/** Meter position 0..1 from RMS, perceptual (−60 dBFS → 0, 0 dBFS → 1). */
export function meterLevel(rms: number) {
  return Math.min(1, Math.max(0, (rmsToDb(rms) + 60) / 60));
}

// ───────────────────────── APP01-F061.1 / APP01-F007.6: microphone failure vs silence ─────────────────────────
export type InputHealth = 'ok' | 'quiet' | 'no_signal' | 'muted' | 'ended';

export function classifyInput(i: { trackEnded: boolean; trackMuted: boolean; zeroRunMs: number; recentMaxRms: number }): InputHealth {
  if (i.trackEnded) return 'ended';
  if (i.trackMuted) return 'muted';
  if (i.zeroRunMs >= LEVELS.zeroRunMs) return 'no_signal';
  if (i.recentMaxRms < LEVELS.quietRms) return 'quiet';
  return 'ok';
}

/** Show the "we can't hear anything" alert once, in the first seconds — never stops recording. */
export function silenceAlertDue(i: { elapsedMs: number; maxRmsSinceStart: number; zeroRunMs: number; alreadyHandled: boolean }) {
  if (i.alreadyHandled || i.elapsedMs < LEVELS.silenceCheckMs) return false;
  return i.zeroRunMs >= LEVELS.zeroRunMs || i.maxRmsSinceStart < LEVELS.quietRms;
}

// ───────────────────────── APP01-F062: forgot-to-stop ─────────────────────────
export type IdleReason = 'silence' | 'calendar_end' | 'limit';
export type IdleDecision = { action: 'none' } | { action: 'prompt'; reason: IdleReason } | { action: 'auto_stop'; reason: IdleReason };

export interface IdleInput {
  nowMs: number;
  /** Wall time of the last voice activity (or of the last "keep recording" answer). */
  lastActivityAtMs: number;
  silencePromptMs: number;
  /** Linked calendar event end; prompt once after it passes. */
  calendarEndsAtMs: number | null;
  calendarPromptDone: boolean;
  /** Session duration limit (APP07-F023 per session) in recorded ms. */
  recordedMs: number;
  limitMs: number | null;
  /** When a prompt is open: its reason and when it opened. */
  prompt: { reason: IdleReason; openedAtMs: number } | null;
  responseTimeoutMs: number;
  /** Manual pause is never overridden. */
  paused: boolean;
}

/** "Still recording?" — automatic stop only without a response, and stopping always saves. */
export function idleDecision(i: IdleInput): IdleDecision {
  if (i.prompt) {
    return i.nowMs - i.prompt.openedAtMs >= i.responseTimeoutMs ? { action: 'auto_stop', reason: i.prompt.reason } : { action: 'none' };
  }
  if (i.paused) return { action: 'none' };
  if (i.limitMs != null && i.recordedMs >= i.limitMs) return { action: 'prompt', reason: 'limit' };
  if (i.calendarEndsAtMs != null && !i.calendarPromptDone && i.nowMs >= i.calendarEndsAtMs) return { action: 'prompt', reason: 'calendar_end' };
  if (i.nowMs - i.lastActivityAtMs >= i.silencePromptMs) return { action: 'prompt', reason: 'silence' };
  return { action: 'none' };
}

// ───────────────────────── APP01-F007.6: short interruptions ─────────────────────────
export type InterruptionDecision = 'auto_resume' | 'keep_trying' | 'ask';

/** Auto-resume only inside the same authorised session, when enabled, within the threshold (OQ-51). */
export function interruptionDecision(i: { interruptedMs: number; autoResume: boolean; thresholdMs: number; manualPause: boolean; consentValid: boolean }): InterruptionDecision {
  if (i.manualPause || !i.consentValid || !i.autoResume) return 'ask';
  return i.interruptedMs <= i.thresholdMs ? 'keep_trying' : 'ask';
}

/** APP01-F060.1: very short recordings prompt Keep (default) / Discard. */
export function isShortRecording(durationMs: number, shortSeconds: number) {
  return durationMs > 0 && durationMs < shortSeconds * 1000;
}

// ───────────────────────── APP01-F007.3: upload preferences ─────────────────────────
export type UploadPreference = 'wifi_only' | 'wifi_and_mobile' | 'manual';

export interface NetSnapshot {
  online: boolean;
  /** Network Information API connection type when the browser exposes it. */
  type: string | null;
  saveData: boolean;
  /** Whether the browser reports a connection type at all. */
  typeSupported: boolean;
}

export type UploadGate =
  | { allowed: true; note: 'any' | 'wifi' | 'wifi_unverifiable' }
  | { allowed: false; state: 'waiting_for_connection' | 'saved_offline'; reason: 'offline' | 'waiting_for_wifi' | 'manual' | 'data_saver' };

const UNMETERED = new Set(['wifi', 'ethernet', 'wimax']);

export function uploadGate(pref: UploadPreference, net: NetSnapshot, opts: { manualOverride?: boolean } = {}): UploadGate {
  if (!net.online) return { allowed: false, state: 'waiting_for_connection', reason: 'offline' };
  if (opts.manualOverride) return { allowed: true, note: 'any' };
  if (pref === 'manual') return { allowed: false, state: 'saved_offline', reason: 'manual' };
  if (pref === 'wifi_and_mobile') return { allowed: true, note: 'any' };
  // Wi-Fi only: enforced only where the browser tells us the connection type; otherwise say so.
  if (!net.typeSupported || !net.type || net.type === 'unknown') return { allowed: true, note: 'wifi_unverifiable' };
  if (UNMETERED.has(net.type)) return { allowed: true, note: 'wifi' };
  if (net.saveData) return { allowed: false, state: 'waiting_for_connection', reason: 'data_saver' };
  return { allowed: false, state: 'waiting_for_connection', reason: 'waiting_for_wifi' };
}

// ───────────────────────── APP01-F007.5: retries + diagnostics ─────────────────────────
/** Automatic retries at increasing intervals (2 s → 5 min cap) with ±20 % jitter. */
export function backoffMs(attempt: number, rand = Math.random) {
  const base = Math.min(5 * 60_000, 2_000 * 2 ** Math.max(0, attempt - 1));
  return Math.round(base * (0.8 + 0.4 * rand()));
}

export type UploadDiagnosis = 'offline' | 'blocked_network' | 'slow_connection' | 'server_unavailable' | 'signed_out' | 'meeting_deleted' | 'rejected' | 'storage_missing';

export function diagnoseUploadFailure(i: { online: boolean; kind: 'network' | 'timeout' | 'http'; status?: number; jsonBody?: boolean; probeOk?: boolean | null }): UploadDiagnosis {
  if (!i.online) return 'offline';
  if (i.kind === 'timeout') return 'slow_connection';
  if (i.kind === 'network') return i.probeOk === false ? 'blocked_network' : 'server_unavailable';
  const st = i.status ?? 0;
  if (st === 401) return 'signed_out';
  if (st === 410) return 'meeting_deleted';
  if (st === 407) return 'blocked_network';
  // A non-JSON 403/451 (or an HTML page) usually comes from a proxy, firewall or filtering VPN.
  if ((st === 403 || st === 451 || st === 0) && !i.jsonBody) return 'blocked_network';
  if (st === 408 || st === 504) return 'slow_connection';
  if (st >= 500 || st === 429) return 'server_unavailable';
  return 'rejected';
}

export const DIAGNOSIS_TEXT: Record<UploadDiagnosis, { title: string; hint: string }> = {
  offline: { title: 'You are offline', hint: 'The recording is safe on this device. Upload continues automatically when you are back online.' },
  blocked_network: {
    title: 'Your network is blocking the upload',
    hint: 'A VPN, proxy or firewall may be blocking Nudge Notes. Try another network or ask your IT team to allow this site. The recording stays on this device.',
  },
  slow_connection: { title: 'Slow connection', hint: 'Uploading is slower than recording. It will catch up — keep this page open, or switch to a faster network.' },
  server_unavailable: { title: 'Temporarily unavailable', hint: 'We could not reach the server. Retrying automatically at increasing intervals.' },
  signed_out: { title: 'Signed out', hint: 'Sign in again on this device to continue uploading. The recording is safe on this device.' },
  meeting_deleted: { title: 'Meeting deleted', hint: 'This meeting was deleted, so its remaining audio was not uploaded. You can remove the local copy.' },
  rejected: { title: 'Upload rejected', hint: 'The server could not accept part of this recording. Retry, or keep the local copy and contact support.' },
  storage_missing: { title: 'Local audio missing', hint: 'This browser cleared part of the saved recording. What reached the server is kept.' },
};

// ───────────────────────── R-05: clock alignment ─────────────────────────
export interface ClockSample {
  /** Device time when the request was sent. */
  t0: number;
  /** Server time in the response. */
  serverMs: number;
  /** Device time when the response arrived. */
  t3: number;
}

/** NTP-style estimate: keep the lowest round trip; offset = server − device midpoint. */
export function computeClockOffset(samples: ClockSample[]): { offsetMs: number; rttMs: number } | null {
  const valid = samples.filter((s) => s.t3 >= s.t0 && Number.isFinite(s.serverMs));
  if (!valid.length) return null;
  const best = valid.reduce((a, b) => (b.t3 - b.t0 < a.t3 - a.t0 ? b : a));
  return { offsetMs: Math.round(best.serverMs - (best.t0 + best.t3) / 2), rttMs: best.t3 - best.t0 };
}

export interface TimelineAnchor {
  tMs: number | null;
  serverMs: number | null;
  running: boolean;
}

/** Meeting-timeline position at a server time, from the host's anchor (joined microphones). */
export function meetingMsAt(tl: TimelineAnchor, serverNowMs: number): number | null {
  if (tl.tMs == null || tl.serverMs == null) return null;
  return tl.running ? tl.tMs + Math.max(0, serverNowMs - tl.serverMs) : tl.tMs;
}

/** Re-anchor a joined microphone when its own sample clock drifts this far from the host timeline. */
export const DRIFT_REANCHOR_SAMPLES = 4_000; // 250 ms
