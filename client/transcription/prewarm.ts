'use client';

import { getEngine, DEFAULT_LIVE_ENGINE } from './engines';
import { getModelState, loadModel, modelOf, onDeviceSupport } from './whisper-client';

/**
 * APP01-F012 models pre-loaded for a faster start. When the browser is idle (and the user has not turned
 * this off, and the connection is not metered/slow), the on-device model is downloaded and compiled so a
 * recording or dictation starts transcribing immediately. Called on /record via live.ts, on the
 * transcript tab, and from Settings → Transcription.
 */
type Conn = { saveData?: boolean; effectiveType?: string };

export function prewarmAllowedByNetwork(): { ok: boolean; reason?: string } {
  const c = (navigator as Navigator & { connection?: Conn }).connection;
  if (c?.saveData) return { ok: false, reason: 'Data Saver is on' };
  if (c?.effectiveType && /(^|-)2g$/.test(c.effectiveType)) return { ok: false, reason: 'The connection is slow' };
  return { ok: true };
}

/** Start loading now (explicit user action — ignores the network heuristic). */
export function prewarmNow(engineId: string) {
  const e = getEngine(engineId);
  if (!e || e.provider !== 'browser-whisper' || !onDeviceSupport().ok) return Promise.resolve(null);
  return loadModel(modelOf(engineId)).catch(() => null);
}

let scheduled = false;

/** Schedule a prewarm when idle. Safe to call repeatedly; only the first call per tab does anything. */
export function prewarmOnIdle(engineId?: string) {
  if (typeof window === 'undefined' || scheduled) return;
  scheduled = true;
  const run = async () => {
    try {
      let target = engineId;
      if (!target) {
        const res = await fetch('/api/settings', { credentials: 'same-origin' });
        if (!res.ok) return;
        const { settings } = (await res.json()) as { settings: { prewarmModels?: boolean; liveEngine?: string; defaultEngine?: string } };
        if (settings.prewarmModels === false) return;
        const live = settings.liveEngine ?? DEFAULT_LIVE_ENGINE;
        target = getEngine(live)?.provider === 'browser-whisper' ? live : getEngine(settings.defaultEngine)?.provider === 'browser-whisper' ? settings.defaultEngine : undefined;
      }
      if (!target || !prewarmAllowedByNetwork().ok) return;
      if (getModelState(modelOf(target)).status !== 'idle') return;
      await prewarmNow(target);
    } catch {
      /* prewarm is best-effort */
    }
  };
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  if (ric) ric(() => void run(), { timeout: 8000 });
  else setTimeout(() => void run(), 2500);
}
