import 'server-only';
import { addDays, dayKey, parseHm, WEEKDAYS, zonedParts, zonedToEpoch, type Weekday } from './tz';

/**
 * Booking slot computation (APP10-F003, ADVANCED at launch): working hours in the host's time
 * zone (DST-correct), meeting durations, slot step, buffers before/after, minimum notice,
 * daily limits and a booking horizon. Pure function — busy intervals come from the synced
 * calendar (free/busy only, never event details) plus existing bookings.
 */
export type WorkingHours = Partial<Record<Weekday, { start: string; end: string }[]>>;

export const DEFAULT_WORKING_HOURS: WorkingHours = {
  mon: [{ start: '09:00', end: '17:00' }],
  tue: [{ start: '09:00', end: '17:00' }],
  wed: [{ start: '09:00', end: '17:00' }],
  thu: [{ start: '09:00', end: '17:00' }],
  fri: [{ start: '09:00', end: '17:00' }],
};

export interface SlotRules {
  timezone: string;
  workingHours: WorkingHours;
  durationMinutes: number;
  stepMinutes: number;
  minNoticeMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  dailyLimit: number | null;
  horizonDays: number;
}

export interface Interval {
  start: number;
  end: number;
}

export interface SlotQuery {
  from: number;
  to: number;
  now: number;
  /** Calendar busy time (opaque events). */
  busy: Interval[];
  /** Existing bookings on this page (pending + confirmed) — buffers apply around them too. */
  booked: Interval[];
  /** Ignore this booking when rescheduling it. */
  ignore?: Interval | null;
}

const MIN = 60_000;
const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

export function computeSlots(rules: SlotRules, q: SlotQuery): Interval[] {
  const dur = rules.durationMinutes * MIN;
  const step = Math.max(5, rules.stepMinutes) * MIN;
  const earliest = Math.max(q.from, q.now + rules.minNoticeMinutes * MIN);
  const latest = Math.min(q.to, q.now + rules.horizonDays * 24 * 60 * MIN);
  if (latest <= earliest || dur <= 0) return [];

  const before = rules.bufferBeforeMinutes * MIN;
  const after = rules.bufferAfterMinutes * MIN;
  const booked = q.booked.filter((b) => !(q.ignore && b.start === q.ignore.start && b.end === q.ignore.end));
  const blocked: Interval[] = [...q.busy, ...booked.map((b) => ({ start: b.start - before, end: b.end + after }))];

  // Daily limit counts bookings per host-local day.
  const perDay = new Map<string, number>();
  for (const b of booked) {
    const k = dayKey(b.start, rules.timezone);
    perDay.set(k, (perDay.get(k) ?? 0) + 1);
  }

  const out: Interval[] = [];
  const startDay = zonedParts(earliest - 24 * 60 * MIN, rules.timezone);
  for (let i = 0; i < rules.horizonDays + 3; i++) {
    const day = addDays(startDay.y, startDay.m, startDay.d, i);
    const dayStart = zonedToEpoch(day.y, day.m, day.d, 0, 0, rules.timezone);
    if (dayStart > latest) break;
    const key = `${day.y}-${String(day.m).padStart(2, '0')}-${String(day.d).padStart(2, '0')}`;
    if (rules.dailyLimit != null && (perDay.get(key) ?? 0) >= rules.dailyLimit) continue;
    const windows = rules.workingHours[day.weekday] ?? [];
    for (const w of windows) {
      const s = parseHm(w.start);
      const e = parseHm(w.end);
      if (!s || !e) continue;
      const winStart = zonedToEpoch(day.y, day.m, day.d, s.h, s.min, rules.timezone);
      const next = addDays(day.y, day.m, day.d, 1);
      const winEnd = e.h === 24 ? zonedToEpoch(next.y, next.m, next.d, 0, 0, rules.timezone) : zonedToEpoch(day.y, day.m, day.d, e.h, e.min, rules.timezone);
      for (let t = winStart; t + dur <= winEnd; t += step) {
        if (t < earliest || t > latest) continue;
        const slot = { start: t, end: t + dur };
        const padded = { start: t - before, end: t + dur + after };
        if (blocked.some((b) => overlaps(padded, b))) continue;
        if (!out.some((o) => o.start === slot.start)) out.push(slot);
      }
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

/** Server-side re-check at booking time (the client's slot may be stale). */
export function isSlotAvailable(rules: SlotRules, slotStart: number, q: Omit<SlotQuery, 'from' | 'to'>): boolean {
  const slots = computeSlots(rules, { ...q, from: slotStart - MIN, to: slotStart + rules.durationMinutes * MIN + MIN });
  return slots.some((s) => s.start === slotStart);
}

export function validateWorkingHours(wh: unknown): WorkingHours | null {
  if (!wh || typeof wh !== 'object') return null;
  const out: WorkingHours = {};
  for (const [k, v] of Object.entries(wh as Record<string, unknown>)) {
    if (!(WEEKDAYS as readonly string[]).includes(k) || !Array.isArray(v)) return null;
    const windows: { start: string; end: string }[] = [];
    for (const w of v) {
      const s = parseHm((w as { start?: string })?.start ?? '');
      const e = parseHm((w as { end?: string })?.end ?? '');
      if (!s || !e || s.h * 60 + s.min >= e.h * 60 + e.min) return null;
      windows.push({ start: (w as { start: string }).start, end: (w as { end: string }).end });
    }
    out[k as Weekday] = windows;
  }
  return out;
}
