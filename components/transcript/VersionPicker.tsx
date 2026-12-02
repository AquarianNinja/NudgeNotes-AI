'use client';

import * as React from 'react';
import { Select } from '@/components/ui';
import { engineLabel } from '@/client/transcription/engines';
import { formatDateTime } from '@/lib/format';
import type { VersionSummary } from './types';

/** APP01-F008: every engine run / live transcript / edit is a version; pick any of them. */
export function versionName(v: VersionSummary) {
  const origin: Record<string, string> = {
    live: 'Live',
    engine: 'Transcribed',
    edit: 'Edited',
    import: 'Imported',
    replacement: 'Replacements applied',
    cleanup: 'Clean-up',
    redaction: 'Redacted',
    restore: 'Restored',
    rename_propagation: 'Speaker change',
  };
  const what = v.label ?? (v.engine ? engineLabel(v.engine) : (origin[v.origin] ?? v.origin));
  return `v${v.versionNo} · ${what}`;
}

export function VersionPicker({
  versions,
  value,
  onChange,
  label,
  id,
  exclude,
}: {
  versions: VersionSummary[];
  value: string | null;
  onChange: (id: string) => void;
  label: string;
  id: string;
  exclude?: string | null;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-[12px] font-medium text-fg-2">
        {label}
      </label>
      <Select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className="h-10 min-w-0 text-[14px]">
        {versions
          .filter((v) => v.id !== exclude)
          .map((v) => (
            <option key={v.id} value={v.id}>
              {versionName(v)} · {formatDateTime(v.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}
              {v.isCurrent ? ' · current' : ''}
            </option>
          ))}
      </Select>
    </div>
  );
}
