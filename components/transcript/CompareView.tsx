'use client';

import * as React from 'react';
import { diffWords } from 'diff';
import type { Segment } from '@/lib/contracts';
import { formatClock } from '@/lib/format';
import { cn } from '@/lib/cn';

/**
 * Compare two transcript versions (APP01-F008, APP01-F021). Lines pair by segKey (edits keep keys) and
 * otherwise by time overlap; word differences are marked with text decoration as well as colour, so the
 * comparison does not rely on colour alone (WCAG 1.4.1).
 */
interface Row {
  a: Segment | null;
  b: Segment | null;
}

export function pairSegments(a: Segment[], b: Segment[]): Row[] {
  const bByKey = new Map(b.map((s) => [s.segKey, s]));
  const usedB = new Set<string>();
  const rows: Row[] = [];
  const sharedKeys = a.filter((s) => bByKey.has(s.segKey)).length > Math.min(a.length, b.length) * 0.5;
  for (const s of a) {
    let match: Segment | undefined;
    if (sharedKeys) match = bByKey.get(s.segKey);
    if (!match) {
      let best = 0;
      for (const t of b) {
        if (usedB.has(t.id) || t.startMs > s.endMs) continue;
        const ov = Math.min(s.endMs, t.endMs) - Math.max(s.startMs, t.startMs);
        if (ov > best) {
          best = ov;
          match = t;
        }
      }
    }
    if (match && !usedB.has(match.id)) {
      usedB.add(match.id);
      rows.push({ a: s, b: match });
    } else rows.push({ a: s, b: null });
  }
  for (const t of b) if (!usedB.has(t.id)) rows.push({ a: null, b: t });
  return rows.sort((x, y) => (x.a ?? x.b)!.startMs - (y.a ?? y.b)!.startMs);
}

export function CompareView({ a, b, aLabel, bLabel }: { a: Segment[]; b: Segment[]; aLabel: string; bLabel: string }) {
  const [onlyChanges, setOnlyChanges] = React.useState(true);
  const rows = React.useMemo(() => pairSegments(a, b), [a, b]);
  const changed = rows.filter((r) => (r.a?.text ?? '') !== (r.b?.text ?? ''));
  const visible = onlyChanges ? changed : rows;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-fg-2">
        <p aria-live="polite">
          {changed.length === 0 ? 'These versions have the same text.' : `${changed.length} of ${rows.length} lines differ.`} Removed words are{' '}
          <del className="rounded bg-danger-soft px-0.5 text-fg">struck through</del>, added words are <ins className="rounded bg-success-soft px-0.5 text-fg underline decoration-2">underlined</ins>.
        </p>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2">
          <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={onlyChanges} onChange={(e) => setOnlyChanges(e.target.checked)} />
          Only show differences
        </label>
      </div>
      <div className="hidden grid-cols-[4.5rem_1fr] gap-3 px-2 text-[12px] font-medium text-fg-2 sm:grid">
        <span>Time</span>
        <span>
          {aLabel} → {bLabel}
        </span>
      </div>
      <ol className="flex flex-col divide-y divide-divider">
        {visible.map((r, i) => {
          const s = (r.a ?? r.b)!;
          const parts = diffWords(r.a?.text ?? '', r.b?.text ?? '');
          return (
            <li key={`${r.a?.id ?? ''}-${r.b?.id ?? ''}-${i}`} className="grid grid-cols-[4.5rem_1fr] gap-3 px-2 py-2.5">
              <span className="pt-0.5 font-mono text-[12px] tabular-nums text-fg-2">{formatClock(s.startMs)}</span>
              <p className={cn('text-[15px] leading-relaxed text-fg', !r.a && 'italic')}>
                {!r.a && <span className="mr-2 text-[12px] not-italic text-fg-3">Only in {bLabel}:</span>}
                {!r.b && <span className="mr-2 text-[12px] text-fg-3">Only in {aLabel}:</span>}
                {parts.map((p, j) =>
                  p.added ? (
                    <ins key={j} className="rounded bg-success-soft px-0.5 underline decoration-2">
                      {p.value}
                    </ins>
                  ) : p.removed ? (
                    <del key={j} className="rounded bg-danger-soft px-0.5">
                      {p.value}
                    </del>
                  ) : (
                    <span key={j}>{p.value}</span>
                  ),
                )}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
