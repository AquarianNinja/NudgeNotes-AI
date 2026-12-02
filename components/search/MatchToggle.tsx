'use client';

import { cn } from '@/lib/cn';
import type { MatchMode } from './model';

/** Exact vs approximate matching (APP07-F047) as an accessible radio group. */
export function MatchToggle({ value, onChange, name = 'match-mode' }: { value: MatchMode; onChange: (v: MatchMode) => void; name?: string }) {
  const opts: { value: MatchMode; label: string; hint: string }[] = [
    { value: 'approximate', label: 'Approximate', hint: 'Finds word forms and beginnings (budget → budgeting)' },
    { value: 'exact', label: 'Exact phrase', hint: 'Only these words, in this order' },
  ];
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="sr-only">Matching</legend>
      {opts.map((o) => (
        <label
          key={o.value}
          title={o.hint}
          className={cn(
            'inline-flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-[13px] font-medium transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
            value === o.value ? 'border-action bg-action text-on-action' : 'border-divider bg-surface text-fg hover:bg-surface-2',
          )}
        >
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}
