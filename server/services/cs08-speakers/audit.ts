import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';

/**
 * Privacy-safe audit records for speaker and text corrections (APP01-F017.2 correction history +
 * audit). audit_log holds ids and short codes only — never labels, names or transcript content.
 */
type AuditValue = string | number | boolean | null;

const SAFE_VALUE = /^[A-Za-z0-9_.:,\-]{0,120}$/;

export function audit(input: { userId: string; actorId?: string | null; action: string; targetKind: string; targetId: string; data?: Record<string, AuditValue> }) {
  const data: Record<string, AuditValue> = {};
  for (const [k, v] of Object.entries(input.data ?? {})) {
    // Defence in depth: drop anything that is not an id/code/number/boolean.
    if (typeof v === 'string' && !SAFE_VALUE.test(v)) continue;
    data[k] = v;
  }
  db().run('INSERT INTO audit_log (id, user_id, actor_id, action, target_kind, target_id, data_json, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
    newId(),
    input.userId,
    input.actorId ?? input.userId,
    input.action,
    input.targetKind,
    input.targetId,
    JSON.stringify(data),
    Date.now(),
  ]);
}

export function auditFor(targetKind: string, targetId: string) {
  return db().all<{ id: string; action: string; data_json: string; at: number; actor_id: string | null }>(
    'SELECT id, action, data_json, at, actor_id FROM audit_log WHERE target_kind = ? AND target_id = ? ORDER BY at DESC',
    [targetKind, targetId],
  );
}
