/**
 * Recurring report schedules (APP12-F001) ↔ scheduler rules (X-03, cs20-notify/scheduler):
 *   daily@HH:MM | weekdays@HH:MM | weekly:<mon..sun>@HH:MM | monthly:<1-28>@HH:MM | once:<epochMs>
 * Pure helpers shared by the report builder and list.
 */
export type ScheduleFreq = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';
export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const WEEKDAY_LABEL: Record<Weekday, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

export interface ScheduleParts {
  freq: ScheduleFreq;
  /** HH:MM, 24-hour. */
  time: string;
  weekday: Weekday;
  /** 1–28 so every month has the day. */
  monthDay: number;
}

export const DEFAULT_SCHEDULE: ScheduleParts = { freq: 'none', time: '09:00', weekday: 'mon', monthDay: 1 };

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function normaliseTime(t: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m) return '09:00';
  const h = Math.min(23, Math.max(0, Number(m[1])));
  const min = Math.min(59, Math.max(0, Number(m[2])));
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function buildRule(p: ScheduleParts): string | null {
  const time = normaliseTime(p.time);
  switch (p.freq) {
    case 'none':
      return null;
    case 'daily':
      return `daily@${time}`;
    case 'weekdays':
      return `weekdays@${time}`;
    case 'weekly':
      return `weekly:${p.weekday}@${time}`;
    case 'monthly':
      return `monthly:${Math.min(28, Math.max(1, Math.round(p.monthDay)))}@${time}`;
  }
}

export function parseRule(rule: string | null | undefined): ScheduleParts {
  if (!rule) return { ...DEFAULT_SCHEDULE };
  const m = /^(daily|weekdays|weekly:(\w{3})|monthly:(\d{1,2}))@(\d{2}:\d{2})$/.exec(rule.trim());
  if (!m || !TIME_RE.test(m[4])) return { ...DEFAULT_SCHEDULE };
  const time = m[4];
  if (m[1] === 'daily') return { ...DEFAULT_SCHEDULE, freq: 'daily', time };
  if (m[1] === 'weekdays') return { ...DEFAULT_SCHEDULE, freq: 'weekdays', time };
  if (m[2]) {
    const wd = m[2].toLowerCase() as Weekday;
    return { ...DEFAULT_SCHEDULE, freq: 'weekly', time, weekday: WEEKDAYS.includes(wd) ? wd : 'mon' };
  }
  return { ...DEFAULT_SCHEDULE, freq: 'monthly', time, monthDay: Math.min(28, Math.max(1, Number(m[3]))) };
}

function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

/** "Every Monday at 09:00", "Every weekday at 08:30", "Monthly on the 1st at 09:00". */
export function humaniseRule(rule: string | null | undefined): string {
  if (!rule) return 'Not scheduled';
  if (rule.startsWith('once:')) {
    const t = Number(rule.slice(5));
    return Number.isFinite(t) ? `Once, ${new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}` : 'Once';
  }
  const p = parseRule(rule);
  switch (p.freq) {
    case 'daily':
      return `Every day at ${p.time}`;
    case 'weekdays':
      return `Every weekday at ${p.time}`;
    case 'weekly':
      return `Every ${WEEKDAY_LABEL[p.weekday]} at ${p.time}`;
    case 'monthly':
      return `Monthly on the ${ordinal(p.monthDay)} at ${p.time}`;
    default:
      return 'Not scheduled';
  }
}
