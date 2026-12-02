/**
 * Section planning at natural pauses (APP02-F033). Pure functions — no I/O — shared by the import
 * pipeline (default sections) and by cloud adapters with per-request limits (e.g. Chirp ≤ 55 s).
 * Sections are processing units only; they are never surfaced as separate meetings.
 */
export interface SilenceSpan {
  startMs: number;
  endMs: number;
}

export interface PlannedSection {
  idx: number;
  startMs: number;
  endMs: number;
  /** Why this section ends: at a pause, at the hard length limit (no pause found) or at the end of audio. */
  cutReason: 'pause' | 'max_length' | 'end';
}

export interface PlanOpts {
  targetMs: number;
  maxMs: number;
  minMs: number;
}

/**
 * Walk the audio and cut each section at the pause closest to `targetMs`, never exceeding `maxMs`.
 * Cuts land in the middle of a silence so no word is split. Without a usable pause the cut is forced at
 * `maxMs` (marked `max_length`). A short tail is merged into the previous section when it still fits.
 */
export function planSections(durationMs: number, silences: SilenceSpan[], opts: PlanOpts): PlannedSection[] {
  if (durationMs <= 0) return [];
  const maxMs = Math.max(1000, opts.maxMs);
  const minMs = Math.min(opts.minMs, maxMs);
  const targetMs = Math.min(Math.max(opts.targetMs, minMs), maxMs);
  const cuts = silences
    .filter((s) => s.endMs > s.startMs && s.startMs > 0 && s.endMs < durationMs)
    .map((s) => ({ at: Math.round((s.startMs + s.endMs) / 2), len: s.endMs - s.startMs }))
    .sort((a, b) => a.at - b.at);

  const out: PlannedSection[] = [];
  let cursor = 0;
  while (durationMs - cursor > maxMs) {
    const lo = cursor + minMs;
    const hi = cursor + maxMs;
    const ideal = cursor + targetMs;
    let best: { at: number; score: number } | null = null;
    for (const c of cuts) {
      if (c.at < lo) continue;
      if (c.at > hi) break;
      // Prefer cuts near the target; longer pauses are more natural boundaries.
      const score = Math.abs(c.at - ideal) - Math.min(c.len, 3000) * 2;
      if (!best || score < best.score) best = { at: c.at, score };
    }
    const end = best ? best.at : hi;
    out.push({ idx: out.length, startMs: cursor, endMs: end, cutReason: best ? 'pause' : 'max_length' });
    cursor = end;
  }
  const tail = durationMs - cursor;
  const prev = out[out.length - 1];
  if (prev && tail < minMs && prev.endMs - prev.startMs + tail <= maxMs) {
    prev.endMs = durationMs;
    prev.cutReason = 'end';
  } else {
    out.push({ idx: out.length, startMs: cursor, endMs: durationMs, cutReason: 'end' });
  }
  return out;
}

/** Plan for a provider's request limit (null = whole channel in one request). */
export function planForLimit(durationMs: number, silences: SilenceSpan[], maxRequestMs: number | null): PlannedSection[] {
  if (!maxRequestMs || durationMs <= maxRequestMs) return [{ idx: 0, startMs: 0, endMs: Math.max(0, durationMs), cutReason: 'end' }];
  return planSections(durationMs, silences, {
    targetMs: Math.round(maxRequestMs * 0.85),
    maxMs: maxRequestMs,
    minMs: Math.round(maxRequestMs * 0.4),
  });
}
