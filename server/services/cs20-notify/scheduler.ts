import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { log } from '@/server/lib/log';

/**
 * One scheduler/digest engine (X-03). Rules (simple, explicit):
 *   once:<epochMs> | daily@HH:MM | weekdays@HH:MM | weekly:<mon..sun>@HH:MM | monthly:<1-28>@HH:MM
 * Times are interpreted in the schedule's IANA timezone. Each firing enqueues a job of `kind`
 * (handlers registered by the owning service — e.g. 'report.run', 'briefing.followup', 'reminder.fire').
 */
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function zonedParts(at: number, tz: string) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
  });
  const parts = Object.fromEntries(f.formatToParts(new Date(at)).map((p) => [p.type, p.value]));
  return { y: +parts.year, m: +parts.month, d: +parts.day, h: +parts.hour, min: +parts.minute, wd: DAYS.indexOf(parts.weekday.toLowerCase().slice(0, 3)) };
}

/** Convert a wall-clock time in tz to epoch ms (iterative offset correction). */
function zonedToEpoch(y: number, m: number, d: number, h: number, min: number, tz: string) {
  let guess = Date.UTC(y, m - 1, d, h, min);
  for (let i = 0; i < 3; i++) {
    const p = zonedParts(guess, tz);
    const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min);
    guess += Date.UTC(y, m - 1, d, h, min) - asUtc;
  }
  return guess;
}

export function nextRun(rule: string, tz: string, after: number): number | null {
  if (rule.startsWith('once:')) {
    const t = Number(rule.slice(5));
    return t > after ? t : null;
  }
  const m = /^(daily|weekdays|weekly:(\w{3})|monthly:(\d{1,2}))@(\d{2}):(\d{2})$/.exec(rule);
  if (!m) throw new Error(`Invalid schedule rule: ${rule}`);
  const hh = +m[4];
  const mm = +m[5];
  const start = zonedParts(after, tz);
  for (let i = 0; i <= 62; i++) {
    const day = new Date(Date.UTC(start.y, start.m - 1, start.d + i));
    const y = day.getUTCFullYear();
    const mo = day.getUTCMonth() + 1;
    const d = day.getUTCDate();
    const wd = day.getUTCDay();
    const kind = m[1];
    if (kind === 'weekdays' && (wd === 0 || wd === 6)) continue;
    if (kind.startsWith('weekly') && DAYS[wd] !== m[2]) continue;
    if (kind.startsWith('monthly') && d !== +m[3]) continue;
    const t = zonedToEpoch(y, mo, d, hh, mm, tz);
    if (t > after) return t;
  }
  return null;
}

export function createSchedule(input: { userId: string; kind: string; rule: string; timezone?: string; payload?: Record<string, unknown> }) {
  const tz = input.timezone ?? 'UTC';
  const next = nextRun(input.rule, tz, Date.now());
  if (next === null) throw new Error('Schedule has no future run');
  const id = newId();
  const now = Date.now();
  db().run(
    `INSERT INTO schedules (id, user_id, kind, rule, timezone, payload_json, next_run_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, input.userId, input.kind, input.rule, tz, JSON.stringify(input.payload ?? {}), next, now, now],
  );
  return id;
}

export function deleteSchedule(id: string, userId: string) {
  db().run('DELETE FROM schedules WHERE id = ? AND user_id = ?', [id, userId]);
}

export function listSchedules(userId: string, kind?: string) {
  return db().all<{ id: string; kind: string; rule: string; timezone: string; payload_json: string; enabled: number; next_run_at: number; last_run_at: number | null }>(
    `SELECT * FROM schedules WHERE user_id = ? ${kind ? 'AND kind = ?' : ''} ORDER BY next_run_at`,
    kind ? [userId, kind] : [userId],
  );
}

export function schedulerTick() {
  const now = Date.now();
  const due = db().all<{ id: string; user_id: string; kind: string; rule: string; timezone: string; payload_json: string; next_run_at: number }>(
    'SELECT * FROM schedules WHERE enabled = 1 AND next_run_at <= ? LIMIT 100',
    [now],
  );
  for (const s of due) {
    try {
      enqueue({
        kind: s.kind,
        userId: s.user_id,
        payload: { ...JSON.parse(s.payload_json), scheduleId: s.id, firedFor: s.next_run_at },
        lane: 'maintenance',
        idempotencyKey: `schedule:${s.id}:${s.next_run_at}`,
      });
      const next = nextRun(s.rule, s.timezone, now);
      db().run('UPDATE schedules SET last_run_at = ?, next_run_at = ?, enabled = ?, updated_at = ? WHERE id = ?', [
        now,
        next ?? s.next_run_at,
        next === null ? 0 : 1,
        now,
        s.id,
      ]);
    } catch (err) {
      log.errorOf('scheduler.fire_failed', err, { scheduleId: s.id });
    }
  }
}
