import 'server-only';
import { EventEmitter } from 'node:events';
import { db } from '@/server/db';

/**
 * Live update bus (SSE). Every event is persisted to event_log so a reconnecting client resumes
 * from Last-Event-ID; the in-process emitter only wakes open streams. Used for processing progress,
 * chat, silent note refresh (APP02-F015) and notifications.
 */
type G = { __nudgeBus?: EventEmitter };
const g = globalThis as unknown as G;
export function bus(): EventEmitter {
  if (!g.__nudgeBus) {
    g.__nudgeBus = new EventEmitter();
    g.__nudgeBus.setMaxListeners(1000);
  }
  return g.__nudgeBus;
}

export type LiveEventType =
  | 'job.updated'
  | 'meeting.updated'
  | 'artifact.updated'
  | 'notification.created'
  | 'chat.message'
  | 'chat.updated'
  | 'recording.updated'
  | 'share.updated';

export function publish(userId: string, type: LiveEventType, payload: Record<string, unknown>) {
  const res = db().run('INSERT INTO event_log (user_id, type, payload_json, at) VALUES (?, ?, ?, ?)', [
    userId,
    type,
    JSON.stringify(payload),
    Date.now(),
  ]);
  bus().emit(`user:${userId}`, Number(res.lastInsertRowid));
}

export function eventsSince(userId: string, afterId: number, limit = 200) {
  return db().all<{ id: number; type: string; payload_json: string; at: number }>(
    'SELECT id, type, payload_json, at FROM event_log WHERE user_id = ? AND id > ? ORDER BY id LIMIT ?',
    [userId, afterId, limit],
  );
}

export function latestEventId(userId: string): number {
  return db().get<{ id: number }>('SELECT COALESCE(MAX(id), 0) AS id FROM event_log WHERE user_id = ?', [userId])?.id ?? 0;
}
