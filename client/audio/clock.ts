'use client';

import { computeClockOffset, type ClockSample } from './policy';

/**
 * NTP-style clock sync against /api/time (risk R-05). Several round trips; the lowest-latency
 * sample wins. The result (server − device) is stored as channels.clock_offset_ms.
 */
let last: { offsetMs: number; rttMs: number; at: number } | null = null;

export async function syncClock(opts: { samples?: number; timeoutMs?: number } = {}): Promise<{ offsetMs: number; rttMs: number } | null> {
  const n = opts.samples ?? 5;
  const deadline = Date.now() + (opts.timeoutMs ?? 4000);
  const samples: ClockSample[] = [];
  for (let i = 0; i < n && Date.now() < deadline; i++) {
    const t0 = Date.now();
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), Math.max(200, deadline - Date.now()));
      const res = await fetch('/api/time', { cache: 'no-store', credentials: 'same-origin', signal: ctrl.signal });
      clearTimeout(timer);
      const t3 = Date.now();
      if (!res.ok) break;
      const body = (await res.json()) as { serverMs: number };
      samples.push({ t0, serverMs: body.serverMs, t3 });
    } catch {
      break;
    }
  }
  const r = computeClockOffset(samples);
  if (r) last = { ...r, at: Date.now() };
  return r ?? (last ? { offsetMs: last.offsetMs, rttMs: last.rttMs } : null);
}

export function lastClockOffset() {
  return last?.offsetMs ?? 0;
}
