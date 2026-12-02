/**
 * Text scrubbing for the Redaction Studio (APP05-F003). Pure helpers: build one case-insensitive
 * matcher from the removal targets (whitespace-tolerant), replace in plain strings and inside JSON
 * documents (string values only, so JSON stays valid), and count what remains for verification.
 */
export const REDACTED = '[redacted]';

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface Matcher {
  re: RegExp | null;
  targets: string[];
}

export function buildMatcher(targets: string[]): Matcher {
  const clean = [...new Set(targets.map((t) => t.trim()).filter((t) => t.length >= 2))].sort((a, b) => b.length - a.length);
  if (!clean.length) return { re: null, targets: [] };
  const alts = clean.map((t) =>
    t
      .split(/\s+/)
      .map(escapeRe)
      .join('\\s+'),
  );
  return { re: new RegExp(`(?:${alts.join('|')})`, 'giu'), targets: clean };
}

export function scrubText(s: string, m: Matcher): string {
  if (!m.re || !s) return s;
  m.re.lastIndex = 0;
  return s.replace(m.re, REDACTED);
}

export function countMatches(s: string | null | undefined, m: Matcher): number {
  if (!m.re || !s) return 0;
  m.re.lastIndex = 0;
  return (s.match(m.re) ?? []).length;
}

function deep(v: unknown, f: (s: string) => string): unknown {
  if (typeof v === 'string') return f(v);
  if (Array.isArray(v)) return v.map((x) => deep(x, f));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, f)]));
  return v;
}

/** Scrub a stored value: JSON documents are parsed and only their string values are changed. */
export function scrubStored(raw: string, m: Matcher): string {
  if (!m.re || !raw) return raw;
  const t = raw.trimStart();
  if (t.startsWith('{') || t.startsWith('[')) {
    try {
      return JSON.stringify(deep(JSON.parse(raw), (s) => scrubText(s, m)));
    } catch {
      /* not JSON — plain text */
    }
  }
  return scrubText(raw, m);
}

export function countStored(raw: string | null | undefined, m: Matcher): number {
  if (!m.re || !raw) return 0;
  const t = raw.trimStart();
  if (t.startsWith('{') || t.startsWith('[')) {
    try {
      let n = 0;
      deep(JSON.parse(raw), (s) => {
        n += countMatches(s, m);
        return s;
      });
      return n;
    } catch {
      /* plain */
    }
  }
  return countMatches(raw, m);
}

export interface RangeMs {
  startMs: number;
  endMs: number;
}

/** Merge, clamp and sort audio ranges. */
export function mergeRanges(ranges: RangeMs[], maxMs?: number | null): RangeMs[] {
  const sorted = ranges
    .map((r) => ({ startMs: Math.max(0, Math.round(Math.min(r.startMs, r.endMs))), endMs: Math.round(Math.max(r.startMs, r.endMs)) }))
    .map((r) => (maxMs ? { startMs: Math.min(r.startMs, maxMs), endMs: Math.min(r.endMs, maxMs) } : r))
    .filter((r) => r.endMs - r.startMs >= 20)
    .sort((a, b) => a.startMs - b.startMs);
  const out: RangeMs[] = [];
  for (const r of sorted) {
    const last = out.at(-1);
    if (last && r.startMs <= last.endMs + 10) last.endMs = Math.max(last.endMs, r.endMs);
    else out.push({ ...r });
  }
  return out;
}

/** Word timings inside a silenced range are dropped and replaced by one "[redacted]" word per run. */
export function scrubWords(words: { w: string; s: number; e: number; c?: number }[] | undefined, ranges: RangeMs[], m: Matcher) {
  if (!words?.length) return words;
  const out: { w: string; s: number; e: number; c?: number }[] = [];
  for (const w of words) {
    const inRange = ranges.some((r) => w.s < r.endMs && w.e > r.startMs);
    const hit = !inRange && countMatches(w.w, m) > 0;
    if (inRange || hit) {
      const last = out.at(-1);
      if (last && last.w === REDACTED) last.e = Math.max(last.e, w.e);
      else out.push({ w: REDACTED, s: w.s, e: w.e });
    } else {
      out.push(w);
    }
  }
  return out;
}

/** Locate a phrase in word timings → [start, end] ms (padded), or null when words are missing. */
export function wordRangeFor(words: { w: string; s: number; e: number }[] | undefined, phrase: string, padMs = 120): RangeMs | null {
  if (!words?.length) return null;
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}@.+-]/gu, '')
      .replace(/^[.+-]+|[.+-]+$/g, '');
  const tokens = phrase.split(/\s+/).map(norm).filter(Boolean);
  if (!tokens.length) return null;
  const ws = words.map((w) => norm(w.w));
  for (let i = 0; i < ws.length; i++) {
    let j = 0;
    let k = i;
    // Allow tokens to be split across several words (e.g. "4111" "1111" for "4111-1111").
    let acc = '';
    while (k < ws.length && j < tokens.length) {
      acc += ws[k];
      if (acc === tokens[j]) {
        j++;
        acc = '';
      } else if (!tokens[j].startsWith(acc)) break;
      k++;
    }
    if (j === tokens.length) return { startMs: Math.max(0, words[i].s - padMs), endMs: words[k - 1].e + padMs };
  }
  return null;
}
