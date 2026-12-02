import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest, notFound } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { createSchedule, deleteSchedule } from '@/server/services/cs20-notify/scheduler';
import { notify } from '@/server/services/cs20-notify/notifications';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { getOwnedNote } from './notes';

/**
 * Personal reminders and follow-ups converted from a diary note (APP07-F024 "convert to personal
 * reminders, follow-ups"). Firing uses the one scheduler (X-03): rule `once:<ms>` → job
 * `reminder.fire` → in-app/push notification. Notifications never carry note content — only the
 * short label the owner typed for the reminder itself (X-17 privacy-safe previews).
 */
export const REMINDER_JOB = 'reminder.fire';
export type ReminderKind = 'reminder' | 'follow_up';
export type ReminderStatus = 'scheduled' | 'fired' | 'done' | 'cancelled';

export interface ReminderRow {
  id: string;
  owner_id: string;
  note_id: string;
  kind: ReminderKind;
  label: string | null;
  remind_at: number;
  schedule_id: string | null;
  status: ReminderStatus;
  fired_at: number | null;
  created_at: number;
  updated_at: number;
}

const MIN_LEAD_MS = 30_000;
const MAX_AHEAD_MS = 5 * 365 * 86_400_000;

export function createReminder(input: { ownerId: string; noteId: string; kind: ReminderKind; remindAt: number; label?: string | null }): ReminderRow {
  const note = getOwnedNote(input.noteId, input.ownerId);
  const now = Date.now();
  if (!Number.isFinite(input.remindAt) || input.remindAt < now + MIN_LEAD_MS) throw badRequest('Pick a time at least a minute from now.');
  if (input.remindAt > now + MAX_AHEAD_MS) throw badRequest('Pick a time within the next five years.');
  const label = input.label?.trim().slice(0, 140) || null;
  const id = newId();
  const tz = getSettings(input.ownerId).timezone;
  db().tx(() => {
    const scheduleId = createSchedule({ userId: input.ownerId, kind: REMINDER_JOB, rule: `once:${input.remindAt}`, timezone: tz, payload: { reminderId: id } });
    db().run(
      `INSERT INTO diary_reminders (id, owner_id, note_id, kind, label, remind_at, schedule_id, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?)`,
      [id, input.ownerId, note.id, input.kind, label, input.remindAt, scheduleId, now, now],
    );
  });
  return getOwnedReminder(id, input.ownerId);
}

export function getOwnedReminder(id: string, ownerId: string): ReminderRow {
  const row = db().get<ReminderRow>('SELECT * FROM diary_reminders WHERE id = ? AND owner_id = ?', [id, ownerId]);
  if (!row) throw notFound('Reminder not found');
  return row;
}

export function listReminders(ownerId: string, opts: { includeClosed?: boolean } = {}) {
  return db().all<ReminderRow & { note_title: string | null; note_body: string; meeting_id: string | null }>(
    `SELECT r.*, n.title AS note_title, n.body AS note_body, n.meeting_id AS meeting_id
       FROM diary_reminders r JOIN personal_notes n ON n.id = r.note_id AND n.deleted_at IS NULL
      WHERE r.owner_id = ? ${opts.includeClosed ? '' : "AND r.status IN ('scheduled','fired')"}
      ORDER BY CASE r.status WHEN 'fired' THEN 0 WHEN 'scheduled' THEN 1 ELSE 2 END, r.remind_at
      LIMIT 200`,
    [ownerId],
  );
}

export function cancelReminder(id: string, ownerId: string) {
  const r = getOwnedReminder(id, ownerId);
  if (r.schedule_id) deleteSchedule(r.schedule_id, ownerId);
  db().run("UPDATE diary_reminders SET status = 'cancelled', updated_at = ? WHERE id = ? AND owner_id = ?", [Date.now(), id, ownerId]);
}

/** Follow-ups (and fired reminders) can be marked done; pending schedules are removed. */
export function completeReminder(id: string, ownerId: string) {
  const r = getOwnedReminder(id, ownerId);
  if (r.status === 'cancelled') throw badRequest('This reminder was cancelled.');
  if (r.schedule_id && r.status === 'scheduled') deleteSchedule(r.schedule_id, ownerId);
  db().run("UPDATE diary_reminders SET status = 'done', updated_at = ? WHERE id = ? AND owner_id = ?", [Date.now(), id, ownerId]);
}

export function cancelRemindersForNote(noteId: string, ownerId: string) {
  const rows = db().all<ReminderRow>("SELECT * FROM diary_reminders WHERE note_id = ? AND owner_id = ? AND status = 'scheduled'", [noteId, ownerId]);
  for (const r of rows) {
    if (r.schedule_id) deleteSchedule(r.schedule_id, ownerId);
    db().run("UPDATE diary_reminders SET status = 'cancelled', updated_at = ? WHERE id = ?", [Date.now(), r.id]);
  }
}

/** Job body for `reminder.fire`. Idempotent: a reminder fires once; cancelled/deleted ones are skipped. */
export function fireReminder(reminderId: string) {
  const r = db().get<ReminderRow>('SELECT * FROM diary_reminders WHERE id = ?', [reminderId]);
  if (!r || r.status !== 'scheduled') return { skipped: true };
  const note = db().get<{ id: string; deleted_at: number | null }>('SELECT id, deleted_at FROM personal_notes WHERE id = ?', [r.note_id]);
  if (!note || note.deleted_at) {
    db().run("UPDATE diary_reminders SET status = 'cancelled', updated_at = ? WHERE id = ?", [Date.now(), r.id]);
    return { skipped: true };
  }
  const now = Date.now();
  db().run("UPDATE diary_reminders SET status = 'fired', fired_at = ?, updated_at = ? WHERE id = ? AND status = 'scheduled'", [now, now, r.id]);
  notify({
    userId: r.owner_id,
    kind: 'diary_reminder',
    title: r.kind === 'follow_up' ? 'Follow-up due' : 'Office Diary reminder',
    body: r.label ?? 'Open your Office Diary to see the note you asked to be reminded about.',
    link: `/diary?note=${r.note_id}`,
    dedupeKey: `diary_reminder:${r.id}`,
    dedupeWindowMs: 7 * 86_400_000,
  });
  log.info('diary.reminder_fired', { reminderId: r.id, kind: r.kind });
  return { fired: true };
}
