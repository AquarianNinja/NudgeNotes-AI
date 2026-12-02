'use client';

import * as React from 'react';
import { InsetRow, Switch, Select, Input, Skeleton } from '@/components/ui';
import { useSettings } from './useSettings';

/** Small bound controls for user settings rows (defaults; per-meeting overrides happen in context). */
export function SettingSwitch({ k, label, description, disabled }: { k: string; label: string; description?: React.ReactNode; disabled?: boolean }) {
  const { settings, save } = useSettings();
  if (!settings) return <InsetRow label={label} control={<Skeleton className="h-7 w-12" />} />;
  return (
    <InsetRow
      label={label}
      description={description}
      control={<Switch label={label} checked={!!settings[k]} disabled={disabled} onChange={(v) => save({ [k]: v })} />}
    />
  );
}

export function SettingSelect({ k, label, description, options }: { k: string; label: string; description?: React.ReactNode; options: { value: string; label: string }[] }) {
  const { settings, save } = useSettings();
  const id = `setting-${k}`;
  if (!settings) return <InsetRow label={label} control={<Skeleton className="h-9 w-40" />} />;
  return (
    <InsetRow
      htmlFor={id}
      label={label}
      description={description}
      control={
        <Select id={id} className="h-10 w-auto min-w-44" value={String(settings[k] ?? '')} onChange={(e) => save({ [k]: e.target.value })}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      }
    />
  );
}

export function SettingNumber({ k, label, description, min, max, suffix }: { k: string; label: string; description?: React.ReactNode; min: number; max: number; suffix?: string }) {
  const { settings, save } = useSettings();
  // null = not editing: show the saved value (so server updates flow through without an effect).
  const [draft, setDraft] = React.useState<string | null>(null);
  const id = `setting-${k}`;
  if (!settings) return <InsetRow label={label} control={<Skeleton className="h-9 w-24" />} />;
  return (
    <InsetRow
      htmlFor={id}
      label={label}
      description={description}
      control={
        <div className="flex items-center gap-2">
          <Input
            id={id}
            type="number"
            min={min}
            max={max}
            className="h-10 w-24"
            value={draft ?? String(settings[k] ?? '')}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              if (draft === null) return;
              const n = Number(draft);
              if (Number.isFinite(n) && n >= min && n <= max && n !== settings[k]) save({ [k]: Math.round(n) });
              setDraft(null);
            }}
          />
          {suffix && <span className="text-[13px] text-fg-2">{suffix}</span>}
        </div>
      }
    />
  );
}
