'use client';

import * as React from 'react';
import { Minus, Pause, Play, Plus } from 'lucide-react';
import { Banner, IconButton, Input, Skeleton, Switch } from '@/components/ui';
import { cn } from '@/lib/cn';

/**
 * Stage 2 "Refine Audio Range" (APP05-F003): waveform with draggable/resizable regions
 * (wavesurfer.js 8 + Regions plugin) PLUS precise, keyboard-accessible handles — start/end fields
 * (m:ss.mmm) and ±50 ms nudges — so every range can be set exactly without a pointer.
 * Times passed in/out are MEETING-timeline ms; the audio file may start at `offsetMs`.
 */
export interface RangeItem {
  id: string;
  label: string;
  startMs: number | null;
  endMs: number | null;
}

export function msToClock(ms: number) {
  const v = Math.max(0, Math.round(ms));
  const m = Math.floor(v / 60_000);
  const s = Math.floor((v % 60_000) / 1000);
  return `${m}:${String(s).padStart(2, '0')}.${String(v % 1000).padStart(3, '0')}`;
}

export function clockToMs(v: string): number | null {
  const m = /^\s*(?:(\d+):)?(\d{1,2})(?:[.,](\d{1,3}))?\s*$/.exec(v);
  if (!m) return null;
  return (Number(m[1] ?? 0) * 60 + Number(m[2])) * 1000 + Number((m[3] ?? '0').padEnd(3, '0'));
}

function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

type WaveSurferT = import('wavesurfer.js').default;
type RegionsModule = typeof import('wavesurfer.js/dist/plugins/regions.js');
type RegionsT = ReturnType<RegionsModule['default']['create']>;
type RegionT = import('wavesurfer.js/dist/plugins/regions.js').Region;

export function AudioRangeEditor({
  audioUrl,
  peaks,
  durationMs,
  offsetMs,
  items,
  onChange,
}: {
  audioUrl: string;
  peaks: number[] | null;
  durationMs: number;
  offsetMs: number;
  items: RangeItem[];
  onChange: (id: string, patch: { startMs: number | null; endMs: number | null }) => void;
}) {
  const container = React.useRef<HTMLDivElement>(null);
  const ws = React.useRef<WaveSurferT | null>(null);
  const regions = React.useRef<RegionsT | null>(null);
  const [ready, setReady] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [playing, setPlaying] = React.useState<string | null>(null);
  const onChangeRef = React.useRef(onChange);
  React.useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  React.useEffect(() => {
    let cancelled = false;
    let instance: WaveSurferT | null = null;
    (async () => {
      try {
        const [{ default: WaveSurfer }, { default: Regions }] = await Promise.all([import('wavesurfer.js'), import('wavesurfer.js/dist/plugins/regions.js')]);
        if (cancelled || !container.current) return;
        const reg = Regions.create();
        instance = WaveSurfer.create({
          container: container.current,
          url: audioUrl,
          peaks: peaks ? [peaks] : undefined,
          duration: durationMs / 1000,
          height: 96,
          normalize: true,
          waveColor: cssVar('--fg-3') || 'GrayText',
          progressColor: cssVar('--accent') || 'Highlight',
          cursorColor: cssVar('--fg') || 'CanvasText',
          barWidth: 2,
          barGap: 1,
          barRadius: 2,
          plugins: [reg],
        });
        ws.current = instance;
        regions.current = reg;
        instance.on('ready', () => !cancelled && setReady(true));
        instance.on('decode', () => !cancelled && setReady(true));
        instance.on('error', () => !cancelled && setFailed(true));
        instance.on('pause', () => setPlaying(null));
        reg.on('region-updated', (r: RegionT) => onChangeRef.current(r.id, { startMs: Math.round(r.start * 1000) + offsetMs, endMs: Math.round(r.end * 1000) + offsetMs }));
        if (peaks) setReady(true);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      instance?.destroy();
      ws.current = null;
      regions.current = null;
    };
  }, [audioUrl, peaks, durationMs, offsetMs]);

  // Keep regions in sync with the items (fields, nudges, removal).
  React.useEffect(() => {
    const reg = regions.current;
    if (!reg || !ready) return;
    const existing = new Map<string, RegionT>(reg.getRegions().map((r: RegionT) => [r.id, r]));
    for (const it of items) {
      if (it.startMs == null || it.endMs == null) {
        existing.get(it.id)?.remove();
        continue;
      }
      const start = (it.startMs - offsetMs) / 1000;
      const end = (it.endMs - offsetMs) / 1000;
      const r = existing.get(it.id);
      if (r) {
        if (Math.abs(r.start - start) > 0.0005 || Math.abs(r.end - end) > 0.0005) r.setOptions({ start, end });
      } else {
        reg.addRegion({ id: it.id, start, end, drag: true, resize: true, color: 'color-mix(in srgb, var(--danger) 30%, transparent)', minLength: 0.02 });
      }
      existing.delete(it.id);
    }
    for (const r of existing.values()) r.remove();
  }, [items, ready, offsetMs]);

  function play(it: RangeItem) {
    const w = ws.current;
    if (!w || it.startMs == null || it.endMs == null) return;
    if (playing === it.id) {
      w.pause();
      return;
    }
    const r = regions.current?.getRegions().find((x: RegionT) => x.id === it.id);
    setPlaying(it.id);
    if (r) r.play(true);
    else void w.play((it.startMs - offsetMs) / 1000, (it.endMs - offsetMs) / 1000);
  }

  const maxMs = durationMs + offsetMs;
  const clamp = (v: number) => Math.min(maxMs, Math.max(offsetMs, v));

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-divider bg-canvas p-3">
        {!ready && !failed && <Skeleton className="h-24 w-full" />}
        {failed && <Banner tone="warning">The waveform could not be shown. Use the time fields below — they are exact.</Banner>}
        <div ref={container} className={cn('w-full', !ready && 'h-0 overflow-hidden')} aria-label="Audio waveform. Red areas will be replaced by silence." role="img" />
      </div>
      <ul className="flex flex-col gap-3">
        {items.map((it, i) => {
          const hasRange = it.startMs != null && it.endMs != null;
          return (
            <li key={it.id} className="rounded-2xl border border-divider bg-surface p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 text-[13.5px] font-medium">
                  <span className="text-fg-2">{i + 1}.</span> <span className="break-words">{it.label}</span>
                </div>
                <label className="inline-flex items-center gap-2 text-[13px] text-fg-2">
                  Silence audio
                  <Switch
                    label={`Silence audio for item ${i + 1}`}
                    checked={hasRange}
                    onChange={(v) => onChange(it.id, v ? { startMs: clamp(offsetMs), endMs: clamp(offsetMs + 1000) } : { startMs: null, endMs: null })}
                  />
                </label>
              </div>
              {hasRange && (
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <TimeField key={`s-${it.startMs}`} label="Start" value={it.startMs!} onChange={(v) => onChange(it.id, { startMs: clamp(Math.min(v, it.endMs! - 20)), endMs: it.endMs })} />
                  <TimeField key={`e-${it.endMs}`} label="End" value={it.endMs!} onChange={(v) => onChange(it.id, { startMs: it.startMs, endMs: clamp(Math.max(v, it.startMs! + 20)) })} />
                  <span className="pb-3 text-[12.5px] text-fg-2">{((it.endMs! - it.startMs!) / 1000).toFixed(2)} s of silence</span>
                  <IconButton label={playing === it.id ? 'Pause' : `Play range ${i + 1}`} onClick={() => play(it)} disabled={!ready}>
                    {playing === it.id ? <Pause className="size-4" /> : <Play className="size-4" />}
                  </IconButton>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TimeField({ label, value, onChange }: { label: string; value: number; onChange: (ms: number) => void }) {
  const id = React.useId();
  // Remounted (via `key`) whenever the value changes from outside, so no state sync effect is needed.
  const [text, setText] = React.useState(msToClock(value));
  const commit = () => {
    const ms = clockToMs(text);
    if (ms == null) setText(msToClock(value));
    else onChange(ms);
  };
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[12px] font-medium text-fg-2">
        {label}
      </label>
      <div className="flex items-center gap-1">
        <IconButton label={`${label} 50 milliseconds earlier`} size="sm" onClick={() => onChange(value - 50)}>
          <Minus className="size-3.5" />
        </IconButton>
        <Input
          id={id}
          className="h-11 w-28 text-center font-mono text-[14px]"
          value={text}
          inputMode="decimal"
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              onChange(value + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 1000 : 50));
            }
          }}
          aria-describedby={`${id}-hint`}
        />
        <IconButton label={`${label} 50 milliseconds later`} size="sm" onClick={() => onChange(value + 50)}>
          <Plus className="size-3.5" />
        </IconButton>
      </div>
      <span id={`${id}-hint`} className="sr-only">
        Minutes, seconds and milliseconds. Arrow keys move by 50 milliseconds, Shift plus arrow by one second.
      </span>
    </div>
  );
}
