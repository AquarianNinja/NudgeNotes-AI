'use client';

import * as React from 'react';
import { cn } from '@/lib/cn';
import type { InputHealth } from '@/client/audio/policy';

/**
 * Live sound meter (APP01-F061.1): a rolling waveform of recent levels plus an accessible meter
 * value. Decorative bars are aria-hidden; the meter announces only coarse level changes.
 */
export function LevelMeter({ levels, level, active, health, className }: { levels: number[]; level: number; active: boolean; health: InputHealth; className?: string }) {
  const pct = Math.round(level * 100);
  const word = !active ? 'Not listening' : health === 'no_signal' ? 'No signal' : health === 'muted' ? 'Muted' : pct < 8 ? 'Quiet' : pct < 55 ? 'Good level' : 'Loud';
  return (
    <div className={cn('w-full', className)}>
      <div
        role="meter"
        aria-label="Microphone level"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={active ? pct : 0}
        aria-valuetext={word}
        className="flex h-20 w-full items-center justify-center gap-[3px] overflow-hidden sm:h-24"
      >
        {levels.map((v, i) => {
          const h = active ? Math.max(4, Math.round(v * 100)) : 4;
          return (
            <span
              key={i}
              aria-hidden
              className={cn(
                'w-[3px] shrink-0 rounded-full transition-[height] duration-100 motion-reduce:transition-none sm:w-1',
                !active ? 'bg-divider-strong' : health === 'no_signal' || health === 'muted' ? 'bg-warning' : 'bg-recording-fg',
              )}
              style={{ height: `${h}%`, opacity: active ? 0.35 + 0.65 * ((i + 1) / levels.length) : 0.6 }}
            />
          );
        })}
      </div>
      <p className="mt-1 text-center text-[12px] text-fg-2" aria-hidden>
        {word}
      </p>
    </div>
  );
}
