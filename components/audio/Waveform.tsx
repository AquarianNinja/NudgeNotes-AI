'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatClock } from '@/lib/format';
import { cn } from '@/lib/cn';

/**
 * Waveform drawn from precomputed peaks (GET /api/media/[assetId]/peaks). Colours come from the theme
 * tokens at draw time (no hard-coded colours) and redraw on theme change. It doubles as an accessible
 * seek slider: arrow keys ±5 s, Page keys ±30 s, Home/End.
 */
export interface PeaksJson {
  version: 1;
  sampleRate: number;
  durationMs: number;
  bucketMs: number;
  peaks: number[];
}

export function usePeaks(assetId: string | null | undefined) {
  return useQuery({
    queryKey: ['media', 'peaks', assetId],
    queryFn: () => api<PeaksJson | { peaks: null; reason: string }>(`/api/media/${assetId}/peaks`),
    enabled: !!assetId,
    staleTime: Infinity,
  });
}

function token(name: string) {
  if (typeof window === 'undefined') return '';
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function useThemeVersion() {
  const [v, setV] = React.useState(0);
  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const bump = () => setV((x) => x + 1);
    mq.addEventListener('change', bump);
    const mo = new MutationObserver(bump);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    return () => {
      mq.removeEventListener('change', bump);
      mo.disconnect();
    };
  }, []);
  return v;
}

export function Waveform({
  assetId,
  durationMs,
  currentMs,
  onSeek,
  label,
  height = 56,
  className,
  tone = 'accent',
}: {
  assetId: string | null;
  durationMs: number;
  currentMs: number;
  onSeek: (ms: number) => void;
  label: string;
  height?: number;
  className?: string;
  tone?: 'accent' | 'recording';
}) {
  const { data, isLoading } = usePeaks(assetId);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const wrap = React.useRef<HTMLDivElement>(null);
  const theme = useThemeVersion();
  const [width, setWidth] = React.useState(0);
  const peaks = data && 'peaks' in data && Array.isArray(data.peaks) ? (data as PeaksJson) : null;
  const total = durationMs || peaks?.durationMs || 0;

  React.useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    const c = canvas.current;
    if (!c || !width) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = width * dpr;
    c.height = height * dpr;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const played = token(tone === 'recording' ? '--recording' : '--accent');
    const rest = token('--divider-strong');
    const bar = 2;
    const gap = 1;
    const n = Math.max(1, Math.floor(width / (bar + gap)));
    const progressX = total ? (currentMs / total) * width : 0;
    for (let i = 0; i < n; i++) {
      let v = 0.08;
      if (peaks?.peaks.length) {
        const from = Math.floor((i / n) * peaks.peaks.length);
        const to = Math.max(from + 1, Math.floor(((i + 1) / n) * peaks.peaks.length));
        let max = 0;
        for (let j = from; j < to && j < peaks.peaks.length; j++) max = Math.max(max, peaks.peaks[j]);
        v = Math.max(0.04, Math.sqrt(max / 255));
      }
      const h = Math.max(2, v * (height - 4));
      const x = i * (bar + gap);
      ctx.fillStyle = x <= progressX ? played : rest;
      ctx.fillRect(x, (height - h) / 2, bar, h);
    }
  }, [peaks, width, height, currentMs, total, theme, tone]);

  const seekFromEvent = (clientX: number) => {
    const el = wrap.current;
    if (!el || !total) return;
    const r = el.getBoundingClientRect();
    onSeek(Math.max(0, Math.min(total, ((clientX - r.left) / r.width) * total)));
  };

  return (
    <div
      ref={wrap}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(total / 1000)}
      aria-valuenow={Math.round(currentMs / 1000)}
      aria-valuetext={`${formatClock(currentMs)} of ${formatClock(total)}`}
      className={cn('relative w-full cursor-pointer touch-none select-none rounded-lg', className)}
      style={{ height }}
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        seekFromEvent(e.clientX);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) seekFromEvent(e.clientX);
      }}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -5000, ArrowRight: 5000, ArrowDown: -5000, ArrowUp: 5000, PageDown: -30000, PageUp: 30000 } as Record<string, number>;
        if (e.key in step) onSeek(Math.max(0, Math.min(total, currentMs + step[e.key])));
        else if (e.key === 'Home') onSeek(0);
        else if (e.key === 'End') onSeek(total);
        else return;
        e.preventDefault();
      }}
    >
      <canvas ref={canvas} aria-hidden className="block h-full w-full" style={{ width: '100%', height }} />
      {isLoading && <div className="skeleton absolute inset-0 rounded-lg" aria-hidden />}
    </div>
  );
}
