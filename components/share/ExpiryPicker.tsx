'use client';

import * as React from 'react';
import { Field, Input, Select } from '@/components/ui';

const DAY = 86400_000;
const PRESETS = [
  { value: 'never', label: 'No expiry' },
  { value: '1', label: '1 day' },
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: 'custom', label: 'Choose a date…' },
] as const;

function toLocalInput(ms: number) {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Optional expiry / time-limited access (APP07-F033.1). Emits epoch ms or null. */
export function ExpiryPicker({ value, onChange, id, label = 'Access ends' }: { value: number | null; onChange: (v: number | null) => void; id: string; label?: string }) {
  const [mode, setMode] = React.useState<string>(value ? 'custom' : 'never');
  const [custom, setCustom] = React.useState(() => toLocalInput(value ?? Date.now() + 7 * DAY));
  const [minValue] = React.useState(() => toLocalInput(Date.now() + 5 * 60_000));
  return (
    <Field label={label} htmlFor={id} hint={value ? `Ends ${new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))}` : 'Access stays until you remove it.'}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select
          id={id}
          value={mode}
          onChange={(e) => {
            const v = e.target.value;
            setMode(v);
            if (v === 'never') onChange(null);
            else if (v === 'custom') onChange(new Date(custom).getTime() || null);
            else onChange(Date.now() + Number(v) * DAY);
          }}
          className="sm:w-48"
        >
          {PRESETS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </Select>
        {mode === 'custom' && (
          <Input
            type="datetime-local"
            aria-label={`${label}: date and time`}
            value={custom}
            min={minValue}
            onChange={(e) => {
              setCustom(e.target.value);
              const t = new Date(e.target.value).getTime();
              onChange(Number.isFinite(t) ? t : null);
            }}
          />
        )}
      </div>
    </Field>
  );
}
