'use client';

/**
 * Sounds and haptics (APP01-F061): event-specific, subtle feedback in four profiles. Callers fire
 * feedback only AFTER the state change is confirmed (worklet acknowledged, chunk persisted, etc.).
 * Browser recording indicators are never hidden or suppressed. Haptics use navigator.vibrate,
 * which iOS Safari and desktop browsers do not support — the UI says so.
 */
export type FeedbackProfile = 'silent' | 'haptics_only' | 'sounds_only' | 'sounds_haptics';
export type FeedbackEvent = 'start' | 'pause' | 'resume' | 'stop' | 'bookmark' | 'photo' | 'alert' | 'join';

const TONES: Record<FeedbackEvent, { f: number; ms: number }[]> = {
  start: [
    { f: 660, ms: 70 },
    { f: 880, ms: 90 },
  ],
  resume: [{ f: 784, ms: 90 }],
  pause: [{ f: 523, ms: 110 }],
  stop: [
    { f: 784, ms: 70 },
    { f: 523, ms: 110 },
  ],
  bookmark: [{ f: 1046, ms: 45 }],
  photo: [{ f: 988, ms: 45 }],
  join: [
    { f: 698, ms: 60 },
    { f: 932, ms: 60 },
  ],
  alert: [
    { f: 880, ms: 90 },
    { f: 880, ms: 90 },
  ],
};

const VIBES: Record<FeedbackEvent, number | number[]> = {
  start: [30, 60, 30],
  resume: 30,
  pause: 50,
  stop: [50, 80, 50],
  bookmark: 20,
  photo: 20,
  join: [20, 40, 20],
  alert: [80, 120, 80],
};

export function hapticsSupported() {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

let ctx: AudioContext | null = null;

function tone(seq: { f: number; ms: number }[]) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    let t = ctx.currentTime + 0.01;
    for (const { f, ms } of seq) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      // Subtle default: low volume, soft attack and release.
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + ms / 1000 + 0.02);
      t += ms / 1000 + 0.04;
    }
  } catch {
    /* audio output unavailable — feedback is best effort */
  }
}

export function playFeedback(event: FeedbackEvent, profile: FeedbackProfile) {
  if (profile === 'silent') return;
  if ((profile === 'sounds_only' || profile === 'sounds_haptics')) tone(TONES[event]);
  if ((profile === 'haptics_only' || profile === 'sounds_haptics') && hapticsSupported()) {
    try {
      navigator.vibrate(VIBES[event]);
    } catch {
      /* ignore */
    }
  }
}

export const FEEDBACK_LABELS: Record<FeedbackProfile, string> = {
  silent: 'Silent',
  haptics_only: 'Haptics only',
  sounds_only: 'Sounds only',
  sounds_haptics: 'Sounds + haptics',
};
