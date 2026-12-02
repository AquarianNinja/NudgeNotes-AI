import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { publish } from '@/server/lib/events';
import { queueEmail } from './outbox';
import { sendPush } from './push';

/**
 * One Notification service (X-17): dedupe, user preferences, privacy-safe previews.
 * Previews never include transcript/notes content or contact-only names — only titles the
 * user already sees in their library and generic status text.
 */
export interface NotifyInput {
  userId: string;
  kind: string;
  title: string;
  body?: string;
  link?: string;
  /** Same dedupe key within `dedupeWindowMs` → suppressed (e.g. bot alerts: one per meeting per cause per 30 min, APP07-F017.4). */
  dedupeKey?: string;
  dedupeWindowMs?: number;
  /** Also email the user (respecting prefs) — e.g. optional email for bot failures. */
  allowEmail?: boolean;
}

function prefs(userId: string, kind: string) {
  return (
    db().get<{ in_app: number; push: number; email: number }>('SELECT in_app, push, email FROM notification_prefs WHERE user_id = ? AND kind = ?', [
      userId,
      kind,
    ]) ?? { in_app: 1, push: 1, email: 0 }
  );
}

export function notify(input: NotifyInput): string | null {
  if (input.dedupeKey) {
    const window = input.dedupeWindowMs ?? 30 * 60_000;
    const dup = db().get('SELECT id FROM notifications WHERE user_id = ? AND dedupe_key = ? AND created_at > ?', [
      input.userId,
      input.dedupeKey,
      Date.now() - window,
    ]);
    if (dup) return null;
  }
  const p = prefs(input.userId, input.kind);
  const id = newId();
  if (p.in_app) {
    db().run(
      'INSERT INTO notifications (id, user_id, kind, title, body, link, dedupe_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, input.userId, input.kind, input.title, input.body ?? null, input.link ?? null, input.dedupeKey ?? null, Date.now()],
    );
    publish(input.userId, 'notification.created', { id, kind: input.kind, title: input.title, link: input.link ?? null });
  }
  if (p.push) void sendPush(input.userId, { title: input.title, body: input.body ?? '', link: input.link ?? '/' });
  if (input.allowEmail && p.email) {
    const user = db().get<{ email: string }>('SELECT email FROM users WHERE id = ?', [input.userId]);
    if (user) queueEmail({ to: user.email, subject: input.title, text: `${input.body ?? ''}\n\n${input.link ?? ''}`, kind: `notify:${input.kind}`, userId: input.userId });
  }
  return id;
}

export function listNotifications(userId: string, limit = 50) {
  return db().all<{ id: string; kind: string; title: string; body: string | null; link: string | null; read_at: number | null; created_at: number }>(
    'SELECT id, kind, title, body, link, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?',
    [userId, limit],
  );
}

export function markRead(userId: string, ids: string[] | 'all') {
  if (ids === 'all') db().run('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL', [Date.now(), userId]);
  else for (const id of ids) db().run('UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ?', [Date.now(), id, userId]);
}

export function unreadCount(userId: string) {
  return db().get<{ n: number }>('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL', [userId])?.n ?? 0;
}
