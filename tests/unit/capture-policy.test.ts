import { describe, expect, it } from 'vitest';
import {
  backoffMs,
  classifyInput,
  computeClockOffset,
  diagnoseUploadFailure,
  idleDecision,
  interruptionDecision,
  isShortRecording,
  meetingMsAt,
  meterLevel,
  silenceAlertDue,
  uploadGate,
  type IdleInput,
} from '@/client/audio/policy';

const base: IdleInput = {
  nowMs: 1_000_000,
  lastActivityAtMs: 1_000_000,
  silencePromptMs: 15 * 60_000,
  calendarEndsAtMs: null,
  calendarPromptDone: false,
  recordedMs: 0,
  limitMs: null,
  prompt: null,
  responseTimeoutMs: 300_000,
  paused: false,
};

describe('[APP01-F062] forgot-to-stop safeguards', () => {
  it('prompts after long silence and auto-stops (always saving) only without a response', () => {
    expect(idleDecision(base)).toEqual({ action: 'none' });
    expect(idleDecision({ ...base, nowMs: base.nowMs + 15 * 60_000 })).toEqual({ action: 'prompt', reason: 'silence' });
    const open = { ...base, prompt: { reason: 'silence' as const, openedAtMs: base.nowMs } };
    expect(idleDecision({ ...open, nowMs: base.nowMs + 299_000 })).toEqual({ action: 'none' });
    expect(idleDecision({ ...open, nowMs: base.nowMs + 300_000 })).toEqual({ action: 'auto_stop', reason: 'silence' });
  });

  it('prompts once after the linked calendar event ends, and at the per-session limit', () => {
    expect(idleDecision({ ...base, calendarEndsAtMs: base.nowMs - 1 })).toEqual({ action: 'prompt', reason: 'calendar_end' });
    expect(idleDecision({ ...base, calendarEndsAtMs: base.nowMs - 1, calendarPromptDone: true })).toEqual({ action: 'none' });
    expect(idleDecision({ ...base, limitMs: 60_000, recordedMs: 60_000 })).toEqual({ action: 'prompt', reason: 'limit' });
  });

  it('never overrides a manual pause', () => {
    expect(idleDecision({ ...base, paused: true, nowMs: base.nowMs + 60 * 60_000 })).toEqual({ action: 'none' });
  });
});

describe('[APP01-F061.1] silence vs microphone failure', () => {
  it('tells digital zeros, muted and ended tracks apart from a quiet room', () => {
    expect(classifyInput({ trackEnded: true, trackMuted: false, zeroRunMs: 0, recentMaxRms: 0.1 })).toBe('ended');
    expect(classifyInput({ trackEnded: false, trackMuted: true, zeroRunMs: 0, recentMaxRms: 0.1 })).toBe('muted');
    expect(classifyInput({ trackEnded: false, trackMuted: false, zeroRunMs: 2500, recentMaxRms: 0 })).toBe('no_signal');
    expect(classifyInput({ trackEnded: false, trackMuted: false, zeroRunMs: 0, recentMaxRms: 0.0005 })).toBe('quiet');
    expect(classifyInput({ trackEnded: false, trackMuted: false, zeroRunMs: 0, recentMaxRms: 0.05 })).toBe('ok');
  });

  it('raises the silence alert once in the first seconds', () => {
    expect(silenceAlertDue({ elapsedMs: 3000, maxRmsSinceStart: 0, zeroRunMs: 3000, alreadyHandled: false })).toBe(false);
    expect(silenceAlertDue({ elapsedMs: 5000, maxRmsSinceStart: 0.0001, zeroRunMs: 0, alreadyHandled: false })).toBe(true);
    expect(silenceAlertDue({ elapsedMs: 5000, maxRmsSinceStart: 0.0001, zeroRunMs: 0, alreadyHandled: true })).toBe(false);
    expect(silenceAlertDue({ elapsedMs: 5000, maxRmsSinceStart: 0.05, zeroRunMs: 0, alreadyHandled: false })).toBe(false);
    expect(meterLevel(1)).toBe(1);
    expect(meterLevel(0)).toBe(0);
  });
});

describe('[APP01-F007.6] short interruptions', () => {
  it('auto-resumes only when enabled, within the threshold, with consent and without manual pause', () => {
    const i = { interruptedMs: 5000, autoResume: true, thresholdMs: 20_000, manualPause: false, consentValid: true };
    expect(interruptionDecision(i)).toBe('keep_trying');
    expect(interruptionDecision({ ...i, interruptedMs: 25_000 })).toBe('ask');
    expect(interruptionDecision({ ...i, autoResume: false })).toBe('ask');
    expect(interruptionDecision({ ...i, manualPause: true })).toBe('ask');
    expect(interruptionDecision({ ...i, consentValid: false })).toBe('ask');
  });

  it('[APP01-F060.1] flags very short recordings for Keep/Discard', () => {
    expect(isShortRecording(4000, 15)).toBe(true);
    expect(isShortRecording(15_000, 15)).toBe(false);
    expect(isShortRecording(0, 15)).toBe(false);
  });
});

describe('[APP01-F007.3] upload preferences', () => {
  const wifi = { online: true, type: 'wifi', saveData: false, typeSupported: true };
  const cell = { online: true, type: 'cellular', saveData: false, typeSupported: true };
  const unknown = { online: true, type: null, saveData: false, typeSupported: false };
  it('enforces Wi-Fi only where the browser reports the connection type, and says so otherwise', () => {
    expect(uploadGate('wifi_only', wifi)).toEqual({ allowed: true, note: 'wifi' });
    expect(uploadGate('wifi_only', cell)).toEqual({ allowed: false, state: 'waiting_for_connection', reason: 'waiting_for_wifi' });
    expect(uploadGate('wifi_only', unknown)).toEqual({ allowed: true, note: 'wifi_unverifiable' });
    expect(uploadGate('wifi_and_mobile', cell)).toEqual({ allowed: true, note: 'any' });
    expect(uploadGate('manual', wifi)).toEqual({ allowed: false, state: 'saved_offline', reason: 'manual' });
    expect(uploadGate('manual', wifi, { manualOverride: true })).toEqual({ allowed: true, note: 'any' });
    expect(uploadGate('wifi_and_mobile', { ...wifi, online: false })).toMatchObject({ allowed: false, reason: 'offline' });
  });
});

describe('[APP01-F007.5] retries and diagnostics', () => {
  it('backs off at increasing intervals with a cap', () => {
    const mid = () => 0.5;
    expect(backoffMs(1, mid)).toBe(2000);
    expect(backoffMs(3, mid)).toBe(8000);
    expect(backoffMs(30, mid)).toBe(300_000);
  });

  it('gives specific reasons: offline, blocked network, slow, server, signed out, deleted', () => {
    expect(diagnoseUploadFailure({ online: false, kind: 'network' })).toBe('offline');
    expect(diagnoseUploadFailure({ online: true, kind: 'network', probeOk: false })).toBe('blocked_network');
    expect(diagnoseUploadFailure({ online: true, kind: 'http', status: 407 })).toBe('blocked_network');
    expect(diagnoseUploadFailure({ online: true, kind: 'http', status: 403, jsonBody: false })).toBe('blocked_network');
    expect(diagnoseUploadFailure({ online: true, kind: 'timeout' })).toBe('slow_connection');
    expect(diagnoseUploadFailure({ online: true, kind: 'http', status: 503, jsonBody: true })).toBe('server_unavailable');
    expect(diagnoseUploadFailure({ online: true, kind: 'http', status: 401, jsonBody: true })).toBe('signed_out');
    expect(diagnoseUploadFailure({ online: true, kind: 'http', status: 410, jsonBody: true })).toBe('meeting_deleted');
  });
});

describe('[R-05] clock alignment for joined microphones', () => {
  it('keeps the lowest round trip and maps server time onto the meeting timeline', () => {
    const r = computeClockOffset([
      { t0: 1000, serverMs: 6100, t3: 1400 },
      { t0: 2000, serverMs: 7020, t3: 2040 },
    ])!;
    expect(r).toEqual({ offsetMs: 5000, rttMs: 40 });
    expect(computeClockOffset([])).toBeNull();
    expect(meetingMsAt({ tMs: 60_000, serverMs: 10_000, running: true }, 12_500)).toBe(62_500);
    expect(meetingMsAt({ tMs: 60_000, serverMs: 10_000, running: false }, 12_500)).toBe(60_000);
    expect(meetingMsAt({ tMs: null, serverMs: null, running: false }, 1)).toBeNull();
  });
});
