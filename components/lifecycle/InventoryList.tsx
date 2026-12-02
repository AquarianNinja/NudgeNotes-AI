'use client';

import { Pill } from '@/components/ui';
import { formatBytes } from '@/lib/format';

/** Content inventory before deletion (APP01-F060.2): counts + sizes, "Not Created" for what doesn't exist. */
export interface InventoryItem {
  key: string;
  label: string;
  count: number;
  bytes: number | null;
  status: 'present' | 'not_created';
  fate: 'deleted' | 'kept_unlinked' | 'revoked' | 'removed' | 'not_recalled';
  note?: string;
}

const FATE: Record<InventoryItem['fate'], { label: string; tone: 'danger' | 'success' | 'warning' | 'neutral' | 'info' }> = {
  deleted: { label: 'Deleted', tone: 'danger' },
  kept_unlinked: { label: 'Kept, unlinked', tone: 'success' },
  revoked: { label: 'Revoked', tone: 'warning' },
  removed: { label: 'Removed', tone: 'danger' },
  not_recalled: { label: 'Not recalled', tone: 'warning' },
};

export function InventoryList({ items, compact }: { items: InventoryItem[]; compact?: boolean }) {
  const present = items.filter((i) => i.status === 'present');
  const missing = items.filter((i) => i.status === 'not_created');
  return (
    <div className="flex flex-col gap-3">
      <ul className="divide-y divide-divider overflow-hidden rounded-2xl border border-divider" aria-label="What will happen to this content">
        {present.map((i) => (
          <li key={i.key} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <div className="text-[14px] font-medium">
                {i.label} <span className="text-fg-2">· {i.count}</span>
                {i.bytes ? <span className="text-fg-2"> · {formatBytes(i.bytes)}</span> : null}
              </div>
              {i.note && !compact && <p className="mt-0.5 text-[12.5px] text-fg-2">{i.note}</p>}
            </div>
            <Pill tone={FATE[i.fate].tone}>{FATE[i.fate].label}</Pill>
          </li>
        ))}
        {!present.length && <li className="px-4 py-3 text-[13px] text-fg-2">This meeting has no stored content.</li>}
      </ul>
      {missing.length > 0 && (
        <p className="text-[12.5px] text-fg-2">
          <span className="font-medium text-fg">Not Created:</span> {missing.map((m) => m.label).join(', ')}.
        </p>
      )}
    </div>
  );
}
