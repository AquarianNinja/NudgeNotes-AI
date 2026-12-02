import 'server-only';
import { db } from '@/server/db';

/**
 * Idempotency for operations a device may replay from its offline outbox (bookmarks, thoughts,
 * photo moments): the same client id always maps to the same created record.
 */
const CLIENT_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

export function validClientId(id: string | null | undefined): id is string {
  return !!id && CLIENT_ID_RE.test(id);
}

export function findClientOp(userId: string, clientId: string | null | undefined, kind: string): string | null {
  if (!validClientId(clientId)) return null;
  return db().get<{ result_id: string }>('SELECT result_id FROM capture_client_ops WHERE user_id = ? AND client_id = ? AND kind = ?', [userId, clientId, kind])?.result_id ?? null;
}

export function saveClientOp(userId: string, clientId: string | null | undefined, kind: string, resultId: string) {
  if (!validClientId(clientId)) return;
  db().run('INSERT OR IGNORE INTO capture_client_ops (user_id, client_id, kind, result_id, created_at) VALUES (?, ?, ?, ?, ?)', [userId, clientId, kind, resultId, Date.now()]);
}
