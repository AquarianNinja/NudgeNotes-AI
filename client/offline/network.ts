'use client';

import type { NetSnapshot, UploadPreference } from '@/client/audio/policy';

/**
 * Network Information API wrapper (APP01-F007.3). Only some browsers (mainly Chromium on Android)
 * report Wi-Fi vs mobile data; elsewhere the UI says the Wi-Fi-only preference cannot be enforced.
 * Roaming is never exposed to web pages, so roaming controls are not available on the web.
 */
interface NetworkInformationLike extends EventTarget {
  type?: string;
  effectiveType?: string;
  saveData?: boolean;
  downlink?: number;
}

function conn(): NetworkInformationLike | null {
  if (typeof navigator === 'undefined') return null;
  return ((navigator as unknown as { connection?: NetworkInformationLike }).connection ?? null) as NetworkInformationLike | null;
}

export function netSnapshot(): NetSnapshot {
  const c = conn();
  const type = c?.type ?? null;
  return {
    online: typeof navigator === 'undefined' ? true : navigator.onLine,
    type,
    saveData: !!c?.saveData,
    typeSupported: typeof c?.type === 'string',
  };
}

export function effectiveType(): string | null {
  return conn()?.effectiveType ?? null;
}

export function onNetworkChange(fn: () => void) {
  if (typeof window === 'undefined') return () => {};
  const c = conn();
  window.addEventListener('online', fn);
  window.addEventListener('offline', fn);
  c?.addEventListener?.('change', fn);
  return () => {
    window.removeEventListener('online', fn);
    window.removeEventListener('offline', fn);
    c?.removeEventListener?.('change', fn);
  };
}

// Capture preferences cached locally so an offline device still honours them.
const PREF_KEY = 'nudge.capturePrefs';

export interface CapturePrefs {
  feedbackProfile: 'silent' | 'haptics_only' | 'sounds_only' | 'sounds_haptics';
  uploadPreference: UploadPreference;
  autoResumeShortInterruptions: boolean;
  autoResumeThresholdSeconds: number;
  maxRecordingMinutes: number;
  silencePromptMinutes: number;
  stillRecordingTimeoutSeconds: number;
  shortRecordingSeconds: number;
  resumeWindowDays: number;
  defaultEngine: string;
  defaultProcessing: 'on_device' | 'cloud';
  defaultTemplateId: string | null;
}

export const DEFAULT_PREFS: CapturePrefs = {
  feedbackProfile: 'sounds_only',
  uploadPreference: 'wifi_only',
  autoResumeShortInterruptions: true,
  autoResumeThresholdSeconds: 20,
  maxRecordingMinutes: 180,
  silencePromptMinutes: 15,
  stillRecordingTimeoutSeconds: 300,
  shortRecordingSeconds: 15,
  resumeWindowDays: 14,
  defaultEngine: 'browser-whisper:base.en',
  defaultProcessing: 'on_device',
  defaultTemplateId: null,
};

export function cachedPrefs(): CapturePrefs {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    return raw ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<CapturePrefs>) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

export function cachePrefs(p: Partial<CapturePrefs>) {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify({ ...cachedPrefs(), ...p }));
  } catch {
    /* private mode */
  }
  if (typeof BroadcastChannel !== 'undefined') {
    const bc = new BroadcastChannel('nudge-capture');
    bc.postMessage({ type: 'prefs' });
    bc.close();
  }
}
