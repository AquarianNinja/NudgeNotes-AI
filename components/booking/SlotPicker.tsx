'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { Banner, Button, Field, IconButton, Select, Skeleton } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useNow } from './useNow';

/** Free/busy-only slot picker (APP10-F003). Times are shown in the viewer's chosen time zone. */
export function timeZones(): string[] {
  try {
    return (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? ['UTC'];
  } catch {
    return ['UTC'];
  }
}

const noopSubscribe = () => () => {};
const browserZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
};

/** The viewer's time zone (UTC during server render — hydration-safe), overridable by the viewer. */
export function useViewerTimeZone() {
  const detected = React.useSyncExternalStore(noopSubscribe, browserZone, () => 'UTC');
  const [chosen, setChosen] = React.useState<string | null>(null);
  return [chosen ?? detected, setChosen as (tz: string) => void] as const;
}

const DAY = 24 * 3600_000;

export function SlotPicker({
  slotsUrl,
  timezone,
  onTimezone,
  onPick,
  selected,
}: {
  /** Builds the slots endpoint URL for a [from, to) window. */
  slotsUrl: (from: number, to: number) => string;
  timezone: string;
  onTimezone: (tz: string) => void;
  onPick: (start: number) => void;
  selected: number | null;
}) {
  const [weekStart, setWeekStart] = React.useState(() => Date.now());
  const now = useNow();
  const from = weekStart;
  const to = weekStart + 7 * DAY;
  const q = useQuery({ queryKey: ['booking-slots', slotsUrl(from, to)], queryFn: () => api<{ slots: { start: number; end: number }[] }>(slotsUrl(from, to)) });
  const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', timeZone: timezone });
  const timeFmt = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', timeZone: timezone });
  const groups = React.useMemo(() => {
    const m = new Map<string, { start: number; end: number }[]>();
    for (const s of q.data?.slots ?? []) {
      const k = dayFmt.format(new Date(s.start));
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return [...m.entries()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data, timezone]);
  const zones = React.useMemo(() => timeZones(), []);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <Field label="Time zone" htmlFor="slot-tz">
          <Select id="slot-tz" className="sm:w-72" value={timezone} onChange={(e) => onTimezone(e.target.value)}>
            {(zones.includes(timezone) ? zones : [timezone, ...zones]).map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, ' ')}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex items-center gap-2">
          <IconButton label="Previous week" size="md" disabled={weekStart <= now + DAY / 24} onClick={() => setWeekStart(Math.max(Date.now(), weekStart - 7 * DAY))}>
            <ChevronLeft className="size-4" />
          </IconButton>
          <span className="text-[13px] text-fg-2" aria-live="polite">
            {new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: timezone }).format(new Date(from))} –{' '}
            {new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: timezone }).format(new Date(to - 1))}
          </span>
          <IconButton label="Next week" size="md" onClick={() => setWeekStart(weekStart + 7 * DAY)}>
            <ChevronRight className="size-4" />
          </IconButton>
        </div>
      </div>
      {q.isLoading ? (
        <Skeleton className="h-40" />
      ) : q.isError ? (
        <Banner tone="danger">Available times could not load. Try again.</Banner>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-start gap-2 rounded-2xl border border-dashed border-divider-strong px-4 py-6 text-[14px] text-fg-2">
          No available times this week.
          <Button size="sm" onClick={() => setWeekStart(weekStart + 7 * DAY)}>
            Show next week
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map(([day, slots]) => (
            <fieldset key={day}>
              <legend className="label-caps mb-2">{day}</legend>
              <div className="flex flex-wrap gap-2">
                {slots.map((s) => (
                  <button
                    key={s.start}
                    type="button"
                    aria-pressed={selected === s.start}
                    onClick={() => onPick(s.start)}
                    className={cn(
                      'tabular h-11 min-w-24 rounded-full border px-4 text-[14px] font-medium transition-colors',
                      selected === s.start ? 'border-action bg-action text-on-action' : 'border-divider bg-surface text-fg hover:bg-surface-2',
                    )}
                  >
                    {timeFmt.format(new Date(s.start))}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </div>
  );
}
