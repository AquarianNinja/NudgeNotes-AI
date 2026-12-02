'use client';

import * as React from 'react';
import { Check, Clock } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { SharePart } from '@/server/services/cs15-access/policy';
import type { PartReadiness } from '@/server/services/cs15-access/types';
import { PART_HINT, PART_LABEL, PART_ORDER } from './parts';

/**
 * Per-part selection (APP07-F032). Not-ready parts can be chosen while the meeting is still processing
 * (preferences prepared ahead — APP07-F033.2) but are clearly marked: they are held back, never shared as complete.
 */
export function PartPicker({
  value,
  onChange,
  readiness,
  label = 'What to share',
  compact,
  idPrefix = 'parts',
}: {
  value: SharePart[];
  onChange: (parts: SharePart[]) => void;
  readiness?: Record<SharePart, PartReadiness>;
  label?: string;
  compact?: boolean;
  idPrefix?: string;
}) {
  const toggle = (p: SharePart) => onChange(value.includes(p) ? value.filter((x) => x !== p) : PART_ORDER.filter((x) => x === p || value.includes(x)));
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-[13px] font-medium text-fg">{label}</legend>
      <div className={cn('flex flex-wrap gap-2', !compact && 'sm:gap-2.5')}>
        {PART_ORDER.map((p) => {
          const selected = value.includes(p);
          const r = readiness?.[p];
          const notReady = r && !r.ready;
          const hintId = `${idPrefix}-${p}-hint`;
          return (
            <button
              key={p}
              type="button"
              aria-pressed={selected}
              aria-describedby={hintId}
              onClick={() => toggle(p)}
              className={cn(
                'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-medium transition-colors',
                selected ? 'border-action bg-action text-on-action' : 'border-divider bg-surface text-fg hover:bg-surface-2',
              )}
            >
              {selected ? <Check className="size-3.5" aria-hidden /> : notReady ? <Clock className="size-3.5 text-fg-3" aria-hidden /> : null}
              {PART_LABEL[p]}
              <span id={hintId} className="sr-only">
                {PART_HINT[p]} {notReady ? `Not ready yet: ${r.message}` : ''}
              </span>
            </button>
          );
        })}
      </div>
      {!compact && readiness && value.some((p) => !readiness[p]?.ready) && (
        <p className="text-[12.5px] text-fg-2">
          <Clock className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />
          {value
            .filter((p) => !readiness[p]?.ready)
            .map((p) => PART_LABEL[p])
            .join(', ')}{' '}
          {value.filter((p) => !readiness[p]?.ready).length === 1 ? 'is' : 'are'} not ready yet. Only finished parts are shared; we keep your choice so you can share the rest
          when it is ready.
        </p>
      )}
    </fieldset>
  );
}
