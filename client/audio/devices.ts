'use client';

/**
 * Microphone choice + permission recovery guidance (APP02-F039) and failure reasons for a failed
 * start (APP01-F055.1: "clear reason shown when retry is unavailable").
 */
export interface MicDevice {
  deviceId: string;
  label: string;
}

export type MicPermission = 'granted' | 'denied' | 'prompt' | 'unknown';

export type MicFailureCode = 'permission_denied' | 'no_device' | 'device_busy' | 'device_lost' | 'insecure' | 'unsupported' | 'unknown';

export interface MicFailure {
  code: MicFailureCode;
  title: string;
  message: string;
  steps: string[];
  retryable: boolean;
}

type Platform = 'ios' | 'android' | 'mac' | 'windows' | 'other';
type Browser = 'chrome' | 'edge' | 'safari' | 'firefox' | 'other';

export function platform(): Platform {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Macintosh|Mac OS X/.test(ua)) return 'mac';
  if (/Windows/.test(ua)) return 'windows';
  return 'other';
}

export function browser(): Browser {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return 'edge';
  if (/Firefox\//.test(ua) || /FxiOS/.test(ua)) return 'firefox';
  if (/Chrome\//.test(ua) || /CriOS/.test(ua)) return 'chrome';
  if (/Safari\//.test(ua)) return 'safari';
  return 'other';
}

const BROWSER_NAME: Record<Browser, string> = { chrome: 'Chrome', edge: 'Edge', safari: 'Safari', firefox: 'Firefox', other: 'Browser' };
const PLATFORM_NAME: Record<Platform, string> = { ios: 'iPhone or iPad', android: 'Android', mac: 'Mac', windows: 'Windows', other: 'this device' };

/** A short, non-identifying device label shown in the device list ("Chrome on Mac"). */
export function deviceLabelGuess() {
  const p = platform();
  const short = p === 'ios' ? (/iPad/.test(navigator.userAgent) ? 'iPad' : 'iPhone') : PLATFORM_NAME[p];
  return `${BROWSER_NAME[browser()]} on ${short}`;
}

/** Phone-sized touch device → joins as a phone microphone channel. */
export function isPhoneLike() {
  if (typeof window === 'undefined') return false;
  const p = platform();
  return (p === 'ios' || p === 'android') && window.matchMedia('(max-width: 820px)').matches;
}

export async function listMicrophones(): Promise<MicDevice[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  const all = await navigator.mediaDevices.enumerateDevices();
  const mics = all.filter((d) => d.kind === 'audioinput');
  return mics.map((d, i) => ({ deviceId: d.deviceId, label: d.label || (d.deviceId === 'default' ? 'Default microphone' : `Microphone ${i + 1}`) }));
}

export function onDeviceChange(fn: () => void) {
  navigator.mediaDevices?.addEventListener?.('devicechange', fn);
  return () => navigator.mediaDevices?.removeEventListener?.('devicechange', fn);
}

export async function micPermission(): Promise<MicPermission> {
  try {
    const st = await navigator.permissions?.query({ name: 'microphone' as PermissionName });
    return (st?.state as MicPermission) ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

export function watchMicPermission(fn: (p: MicPermission) => void): () => void {
  let status: PermissionStatus | null = null;
  let cancelled = false;
  const h = () => status && fn(status.state as MicPermission);
  navigator.permissions
    ?.query({ name: 'microphone' as PermissionName })
    .then((s) => {
      if (cancelled) return;
      status = s;
      fn(s.state as MicPermission);
      s.addEventListener('change', h);
    })
    .catch(() => fn('unknown'));
  return () => {
    cancelled = true;
    status?.removeEventListener('change', h);
  };
}

/** Step-by-step permission recovery for this browser and OS. */
export function permissionSteps(): string[] {
  const b = browser();
  const p = platform();
  const steps: string[] = [];
  if (p === 'ios') {
    steps.push(b === 'safari' ? 'Tap "aA" in the address bar → Website Settings → Microphone → Allow.' : 'Open iPhone Settings → this browser → turn Microphone on.');
    steps.push('Also check iPhone Settings → Privacy & Security → Microphone.');
  } else if (b === 'safari') {
    steps.push('Safari menu → Settings for This Website… → Microphone → Allow.');
  } else if (b === 'firefox') {
    steps.push('Click the microphone or lock icon in the address bar → remove the "Blocked" permission, then try again.');
  } else {
    steps.push('Click the lock or tune icon in the address bar → Site settings → Microphone → Allow.');
  }
  if (p === 'mac') steps.push('If it is still blocked: System Settings → Privacy & Security → Microphone → turn on your browser.');
  if (p === 'windows') steps.push('If it is still blocked: Settings → Privacy & security → Microphone → allow desktop apps and your browser.');
  if (p === 'android') steps.push('If it is still blocked: Android Settings → Apps → your browser → Permissions → Microphone → Allow.');
  steps.push('Then choose Try again. Your meeting details are kept.');
  return steps;
}

export function recordingSupport(): { ok: true } | { ok: false; failure: MicFailure } {
  if (typeof window === 'undefined') return { ok: true };
  if (!window.isSecureContext) {
    return {
      ok: false,
      failure: {
        code: 'insecure',
        title: 'Recording needs a secure connection',
        message: 'Browsers only allow the microphone on https:// pages (or localhost). Open Nudge Notes over https to record.',
        steps: [],
        retryable: false,
      },
    };
  }
  const missing = !navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === 'undefined' || typeof indexedDB === 'undefined';
  if (missing) {
    return {
      ok: false,
      failure: {
        code: 'unsupported',
        title: 'This browser cannot record here',
        message: 'Recording needs microphone access, AudioWorklet and on-device storage. Use a current version of Chrome, Edge, Safari or Firefox.',
        steps: [],
        retryable: false,
      },
    };
  }
  return { ok: true };
}

export function micFailure(err: unknown): MicFailure {
  const name = (err as { name?: string } | null)?.name ?? '';
  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return {
        code: 'permission_denied',
        title: 'Microphone access is blocked',
        message: 'Nudge Notes needs permission to use your microphone.',
        steps: permissionSteps(),
        retryable: true,
      };
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return {
        code: 'no_device',
        title: 'No microphone found',
        message: 'Connect a microphone or headset, or choose another one, then try again.',
        steps: ['Check that the microphone is plugged in and switched on.', 'Choose it in the microphone list, then select Try again.'],
        retryable: true,
      };
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return {
        code: 'device_busy',
        title: 'The microphone is busy or blocked',
        message: 'Another app may be using the microphone, or your system blocked it.',
        steps: ['Close other apps that use the microphone (calls, recorders).', 'Check your system privacy settings for the microphone.', 'Then select Try again.'],
        retryable: true,
      };
    case 'OverconstrainedError':
      return {
        code: 'device_lost',
        title: 'That microphone is not available',
        message: 'The selected microphone was disconnected. Choose another microphone and try again.',
        steps: [],
        retryable: true,
      };
    default:
      return {
        code: 'unknown',
        title: 'Could not start the microphone',
        message: 'Something stopped the microphone from starting. Your meeting details are kept — try again.',
        steps: [],
        retryable: true,
      };
  }
}
