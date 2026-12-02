'use client';

import * as React from 'react';
import { PencilLine, TriangleAlert } from 'lucide-react';
import type { Segment } from '@/lib/contracts';
import { formatClock } from '@/lib/format';
import { cn } from '@/lib/cn';
import { speakerClass } from './speakerColors';

/**
 * Transcript lines (APP01-F021): speaker label + colour from the meeting's speaker map (stable ids,
 * APP01-F017.2), timestamp buttons that jump the audio player, edited/gap markers, and — in edit mode —
 * an inline textarea per line. Long transcripts render in pages to stay responsive.
 */
const PAGE = 400;

export function activeIndex(segments: Segment[], ms: number) {
  let lo = 0;
  let hi = segments.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (segments[mid].startMs <= ms) {
      ans = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return ans >= 0 && ms <= segments[ans].endMs + 1500 ? ans : -1;
}

export function SegmentList({
  segments,
  speakers,
  channels,
  currentMs,
  playing,
  editing,
  drafts,
  onDraft,
  onSeek,
  canSeek,
  focusMs,
  onFocused,
}: {
  segments: Segment[];
  speakers: Record<string, { label: string; color: number }>;
  channels: Map<string, string>;
  currentMs: number;
  playing: boolean;
  editing: boolean;
  drafts: Map<string, string>;
  onDraft: (segKey: string, text: string) => void;
  onSeek: (ms: number) => void;
  canSeek: boolean;
  /** Deep-link target (?t=<ms>): scroll that line into view once, then call onFocused. */
  focusMs?: number | null;
  onFocused?: () => void;
}) {
  const [shownLimit, setLimit] = React.useState(PAGE);
  const active = playing || currentMs > 0 ? activeIndex(segments, currentMs) : -1;
  // Playback past the rendered page reveals more lines so the active line is always on screen.
  const limit = Math.max(shownLimit, active >= 0 ? Math.ceil((active + 1) / PAGE) * PAGE : 0);
  const activeRef = React.useRef<HTMLLIElement>(null);
  const multiChannel = channels.size > 1;

  React.useEffect(() => {
    if (focusMs == null || !activeRef.current) return;
    activeRef.current.scrollIntoView({ block: 'center', behavior: 'auto' });
    activeRef.current.focus({ preventScroll: true });
    onFocused?.();
  }, [focusMs, onFocused, active]);

  React.useEffect(() => {
    if (playing && activeRef.current && !editing) activeRef.current.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [active, playing, editing]);

  const shown = segments.slice(0, limit);
  return (
    <div>
      <ol className="flex flex-col" aria-label="Transcript">
        {shown.map((s, i) => {
          const sp = s.speakerId ? speakers[s.speakerId] : undefined;
          const sameSpeaker = i > 0 && s.speakerId === shown[i - 1].speakerId;
          const draft = drafts.get(s.segKey);
          const edited = draft !== undefined && draft !== s.text;
          const isActive = i === active;
          const gap = !!s.flags?.gap;
          return (
            <li
              key={s.id}
              ref={isActive ? activeRef : undefined}
              tabIndex={isActive ? -1 : undefined}
              aria-current={isActive ? 'true' : undefined}
              className={cn('group grid grid-cols-[4.25rem_1fr] gap-x-3 rounded-xl px-2 py-2 sm:grid-cols-[5rem_1fr]', isActive && 'bg-accent-soft', gap && 'bg-warning-soft')}
            >
              <div className="pt-0.5">
                <button
                  type="button"
                  disabled={!canSeek}
                  onClick={() => onSeek(s.startMs)}
                  className="min-h-8 rounded-md px-1 font-mono text-[12px] tabular-nums text-fg-2 hover:text-fg disabled:cursor-default disabled:hover:text-fg-2"
                  aria-label={canSeek ? `Play from ${formatClock(s.startMs)}` : `At ${formatClock(s.startMs)}`}
                >
                  {formatClock(s.startMs)}
                </button>
              </div>
              <div className="min-w-0">
                {(!sameSpeaker || multiChannel) && (sp || (multiChannel && s.channelId)) && (
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    {sp && <span className={cn('inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold', speakerClass(sp.color))}>{sp.label}</span>}
                    {multiChannel && s.channelId && <span className="text-[11.5px] text-fg-3">{channels.get(s.channelId) ?? 'Channel'}</span>}
                  </div>
                )}
                {gap ? (
                  <p className="flex items-center gap-2 text-[14px] text-fg-2">
                    <TriangleAlert className="size-4 shrink-0 text-warning" aria-hidden />
                    {s.text}
                  </p>
                ) : editing ? (
                  <AutoTextarea
                    value={draft ?? s.text}
                    label={`Edit line at ${formatClock(s.startMs)}${sp ? ` by ${sp.label}` : ''}`}
                    onChange={(v) => onDraft(s.segKey, v)}
                    changed={edited}
                  />
                ) : (
                  <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-fg">
                    {s.text}
                    {s.flags?.edited && (
                      <span className="ml-2 inline-flex items-center gap-1 align-middle text-[11.5px] text-fg-3">
                        <PencilLine className="size-3" aria-hidden />
                        edited
                      </span>
                    )}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {segments.length > limit && (
        <div className="mt-3 flex justify-center">
          <button type="button" onClick={() => setLimit(limit + PAGE)} className="h-11 rounded-full border border-divider bg-surface px-5 text-[14px] font-medium text-fg hover:bg-surface-2">
            Show more ({segments.length - limit} lines)
          </button>
        </div>
      )}
    </div>
  );
}

function AutoTextarea({ value, onChange, label, changed }: { value: string; onChange: (v: string) => void; label: string; changed: boolean }) {
  const ref = React.useRef<HTMLTextAreaElement>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      aria-label={label}
      value={value}
      rows={1}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'w-full resize-none rounded-lg border bg-surface px-2.5 py-1.5 text-[15px] leading-relaxed text-fg focus:border-accent focus:outline-none',
        changed ? 'border-accent' : 'border-divider',
      )}
    />
  );
}
