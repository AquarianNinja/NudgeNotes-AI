'use client';

import * as React from 'react';
import { Pause, Play, RotateCcw, RotateCw } from 'lucide-react';
import { IconButton, Select } from '@/components/ui';
import { formatClock } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Waveform } from './Waveform';

/**
 * Meeting audio player (Audio + Transcript tabs). Streams `/api/media/[assetId]` (HTTP Range, owner-only),
 * so seeking jumps without downloading the whole file. Transcript timestamps call `seek()` through the ref.
 * `focusedListening` applies the playback-only Focused Listening filter (APP09-F001) in Web Audio — nothing
 * is saved and the stored audio is untouched.
 */
export interface AudioPlayerHandle {
  seek(ms: number, play?: boolean): void;
  play(): void;
  pause(): void;
  currentMs(): number;
}

interface Props {
  assetId: string;
  durationMs?: number | null;
  label: string;
  onTime?: (ms: number) => void;
  onPlayingChange?: (playing: boolean) => void;
  /** Position to start at once this source's metadata has loaded (A/B switching keeps the position). */
  startAtMs?: number | null;
  /** Resume playback after the source changes (A/B switching while playing). */
  autoPlay?: boolean;
  onReady?: (durationMs: number) => void;
  focusedListening?: boolean;
  showWaveform?: boolean;
  compact?: boolean;
  className?: string;
}

const RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];

type Graph = { ctx: AudioContext; src: MediaElementAudioSourceNode; chainIn: AudioNode; chainOut: AudioNode };

export const AudioPlayer = React.forwardRef<AudioPlayerHandle, Props>(function AudioPlayer(
  { assetId, durationMs, label, onTime, onPlayingChange, startAtMs, autoPlay, onReady, focusedListening = false, showWaveform = true, compact = false, className },
  ref,
) {
  const audio = React.useRef<HTMLAudioElement>(null);
  const graph = React.useRef<Graph | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const [ms, setMs] = React.useState(0);
  const [dur, setDur] = React.useState(durationMs ?? 0);
  const [rate, setRate] = React.useState(1);
  const [error, setError] = React.useState<string | null>(null);
  const rateId = React.useId();

  React.useImperativeHandle(ref, () => ({
    seek(t: number, play = true) {
      const a = audio.current;
      if (!a) return;
      a.currentTime = Math.max(0, t / 1000);
      setMs(t);
      if (play) void a.play().catch(() => undefined);
    },
    play: () => void audio.current?.play().catch(() => undefined),
    pause: () => audio.current?.pause(),
    currentMs: () => Math.round((audio.current?.currentTime ?? 0) * 1000),
  }));

  React.useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate;
  }, [rate]);

  // Focused Listening: voice-band emphasis + gentle compression, playback only.
  React.useEffect(() => {
    const a = audio.current;
    if (!a || (!focusedListening && !graph.current)) return;
    if (!graph.current) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const src = ctx.createMediaElementSource(a);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 120;
      const presence = ctx.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.value = 2500;
      presence.Q.value = 0.9;
      presence.gain.value = 4;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 7500;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -28;
      comp.ratio.value = 3;
      hp.connect(presence).connect(lp).connect(comp);
      graph.current = { ctx, src, chainIn: hp, chainOut: comp };
    }
    const g = graph.current;
    g.src.disconnect();
    g.chainOut.disconnect();
    if (focusedListening) {
      g.src.connect(g.chainIn);
      g.chainOut.connect(g.ctx.destination);
    } else {
      g.src.connect(g.ctx.destination);
    }
    if (g.ctx.state === 'suspended') void g.ctx.resume();
  }, [focusedListening]);

  React.useEffect(
    () => () => {
      void graph.current?.ctx.close();
      graph.current = null;
    },
    [],
  );

  const src = `/api/media/${assetId}`;
  const total = dur || durationMs || 0;
  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) void a.play().catch(() => setError('Playback could not start. Check your audio output.'));
    else a.pause();
  };
  const seekBy = (delta: number) => {
    const a = audio.current;
    if (!a) return;
    a.currentTime = Math.max(0, Math.min((total || Infinity) / 1000, a.currentTime + delta / 1000));
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onTimeUpdate={(e) => {
          const t = Math.round(e.currentTarget.currentTime * 1000);
          setMs(t);
          onTime?.(t);
        }}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          const d = Number.isFinite(el.duration) ? Math.round(el.duration * 1000) : 0;
          if (d) setDur(d);
          if (startAtMs && startAtMs > 0) {
            el.currentTime = startAtMs / 1000;
            setMs(startAtMs);
          }
          if (autoPlay) void el.play().catch(() => undefined);
          onReady?.(d);
        }}
        onPlay={() => {
          setPlaying(true);
          onPlayingChange?.(true);
        }}
        onPause={() => {
          setPlaying(false);
          onPlayingChange?.(false);
        }}
        onError={() => setError('This audio could not be loaded.')}
      />
      <div className="flex items-center gap-2">
        <IconButton label={playing ? `Pause ${label}` : `Play ${label}`} variant="solid" onClick={toggle} className="size-11">
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </IconButton>
        {!compact && (
          <>
            <IconButton label="Back 10 seconds" size="sm" variant="plain" onClick={() => seekBy(-10_000)}>
              <RotateCcw className="size-4" />
            </IconButton>
            <IconButton label="Forward 10 seconds" size="sm" variant="plain" onClick={() => seekBy(10_000)}>
              <RotateCw className="size-4" />
            </IconButton>
          </>
        )}
        <div className="min-w-0 flex-1">
          {showWaveform ? (
            <Waveform assetId={assetId} durationMs={total} currentMs={ms} label={`Seek in ${label}`} height={compact ? 36 : 56} onSeek={(t) => {
              const a = audio.current;
              if (a) a.currentTime = t / 1000;
              setMs(t);
            }} />
          ) : (
            <input
              type="range"
              aria-label={`Seek in ${label}`}
              min={0}
              max={Math.max(1, Math.round(total / 1000))}
              value={Math.round(ms / 1000)}
              onChange={(e) => {
                const a = audio.current;
                if (a) a.currentTime = Number(e.target.value);
              }}
              className="w-full accent-[var(--accent)]"
            />
          )}
        </div>
        <span className="shrink-0 font-mono text-[12px] tabular-nums text-fg-2" aria-live="off">
          {formatClock(ms)} / {formatClock(total)}
        </span>
        {!compact && (
          <>
            <label htmlFor={rateId} className="sr-only">
              Playback speed
            </label>
            <Select id={rateId} value={String(rate)} onChange={(e) => setRate(Number(e.target.value))} className="h-9 w-[76px] shrink-0 px-2 text-[13px]">
              {RATES.map((r) => (
                <option key={r} value={r}>
                  {r}×
                </option>
              ))}
            </Select>
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="text-[12.5px] text-danger-fg">
          {error}
        </p>
      )}
    </div>
  );
});
