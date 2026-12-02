import 'server-only';

/**
 * IANA time-zone helpers built on Intl (no dependencies). Used by the booking scheduler
 * (APP10-F003: working hours and time zones, DST-correct) — each local wall-clock time is
 * converted with the offset in force on that day.
 */
export const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function formatter(tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'short',
    });
    fmtCache.set(tz, f);
  }
  return f;
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export interface ZonedParts {
  y: number;
  m: number;
  d: number;
  h: number;
  min: number;
  s: number;
  weekday: Weekday;
}

export function zonedParts(at: number, tz: string): ZonedParts {
  const parts = Object.fromEntries(formatter(tz).formatToParts(new Date(at)).map((p) => [p.type, p.value]));
  return {
    y: +parts.year,
    m: +parts.month,
    d: +parts.day,
    h: +parts.hour,
    min: +parts.minute,
    s: +parts.second,
    weekday: parts.weekday.toLowerCase().slice(0, 3) as Weekday,
  };
}

/** Offset (ms) of `tz` from UTC at instant `at` (wall clock − UTC). */
export function offsetAt(at: number, tz: string): number {
  const p = zonedParts(at, tz);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return asUtc - Math.floor(at / 1000) * 1000;
}

/**
 * Wall-clock time in `tz` → epoch ms. Non-existent times (spring-forward gap) resolve to the
 * later valid instant; ambiguous times (fall-back) resolve to the first occurrence.
 */
export function zonedToEpoch(y: number, m: number, d: number, h: number, min: number, tz: string): number {
  const target = Date.UTC(y, m - 1, d, h, min);
  // Real offsets lie within ±14 h, so the offsets either side of the window cover any one transition.
  const before = offsetAt(target - 14 * 3600_000, tz);
  const after = offsetAt(target + 14 * 3600_000, tz);
  const matches = [target - before, target - after].filter((t) => sameWall(t, tz, y, m, d, h, min));
  if (matches.length) return Math.min(...matches); // ambiguous (fall-back) → first occurrence
  // Gap (spring-forward): the wall time does not exist that day → move forward past the gap.
  return target - Math.min(before, after);
}

function sameWall(at: number, tz: string, y: number, m: number, d: number, h: number, min: number) {
  const p = zonedParts(at, tz);
  return p.y === y && p.m === m && p.d === d && p.h === h && p.min === min;
}

/** 'YYYY-MM-DD' of the instant in tz. */
export function dayKey(at: number, tz: string): string {
  const p = zonedParts(at, tz);
  return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
}

/** Calendar date arithmetic independent of time zone. */
export function addDays(y: number, m: number, d: number, n: number) {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), weekday: WEEKDAYS[t.getUTCDay()] };
}

export function parseHm(hm: string): { h: number; min: number } | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hm);
  if (!m) return null;
  const h = +m[1];
  const min = +m[2];
  if (h > 24 || min > 59 || (h === 24 && min !== 0)) return null;
  return { h, min };
}
