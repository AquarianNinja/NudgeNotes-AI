import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';

/**
 * Privacy-safe audit entries (APP05-F003, APP01-F060.2, APP02-F036): ids, codes, counts and
 * millisecond ranges only. Callers must never pass content (text, titles, names, emails).
 */
type SafeValue = string | number | boolean | null | SafeValue[] | { [k: string]: SafeValue };

export function audit(input: { userId: string | null; actorId?: string | null; action: string; targetKind: string; targetId: string; data?: Record<string, SafeValue> }) {
  db().run('INSERT INTO audit_log (id, user_id, actor_id, action, target_kind, target_id, data_json, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
    newId(),
    input.userId,
    input.actorId ?? input.userId,
    input.action,
    input.targetKind,
    input.targetId,
    input.data ? JSON.stringify(input.data) : null,
    Date.now(),
  ]);
}
