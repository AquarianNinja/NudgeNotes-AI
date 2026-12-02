import 'server-only';
import { db } from '@/server/db';
import type { PersonDto } from './dto';

/** Connections and blocks (UF-02 R1 email-based connections; OQ-53 block basics). */
export function pair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export function areConnected(a: string, b: string): boolean {
  if (a === b) return false;
  const [x, y] = pair(a, b);
  return !!db().get('SELECT 1 AS ok FROM chat_connections WHERE user_a = ? AND user_b = ?', [x, y]);
}

export function hasBlocked(blockerId: string, blockedId: string): boolean {
  return !!db().get('SELECT 1 AS ok FROM chat_blocks WHERE blocker_id = ? AND blocked_id = ?', [blockerId, blockedId]);
}

export function blockedEitherWay(a: string, b: string): boolean {
  return hasBlocked(a, b) || hasBlocked(b, a);
}

/** Ids the viewer has blocked — their messages are hidden from the viewer in groups and rooms. */
export function blockedByViewer(viewerId: string): Set<string> {
  return new Set(db().all<{ blocked_id: string }>('SELECT blocked_id FROM chat_blocks WHERE blocker_id = ?', [viewerId]).map((r) => r.blocked_id));
}

export function connectionIds(userId: string): Set<string> {
  const rows = db().all<{ other: string }>(
    'SELECT CASE WHEN user_a = ? THEN user_b ELSE user_a END AS other FROM chat_connections WHERE user_a = ? OR user_b = ?',
    [userId, userId, userId],
  );
  return new Set(rows.map((r) => r.other));
}

/** Display names for ids; emails only for the viewer's own direct connections (APP07-F032.1 spirit). */
export function people(ids: Iterable<string | null | undefined>, viewerId: string): Map<string, PersonDto> {
  const unique = [...new Set([...ids].filter((x): x is string => !!x))];
  const out = new Map<string, PersonDto>();
  if (!unique.length) return out;
  const conns = connectionIds(viewerId);
  const rows = db().all<{ id: string; display_name: string; email: string; status: string }>(
    `SELECT id, display_name, email, status FROM users WHERE id IN (${unique.map(() => '?').join(',')})`,
    unique,
  );
  for (const r of rows) {
    const closed = r.status === 'closed';
    out.set(r.id, {
      id: r.id,
      displayName: closed ? 'Former member' : r.display_name,
      ...(!closed && (conns.has(r.id) || r.id === viewerId) ? { email: r.email } : {}),
    });
  }
  return out;
}

export function person(id: string | null | undefined, viewerId: string): PersonDto | null {
  if (!id) return null;
  return people([id], viewerId).get(id) ?? null;
}

export function maskEmail(email: string) {
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  const keep = local.slice(0, Math.min(2, Math.max(1, local.length - 1)));
  return `${keep}${'*'.repeat(Math.max(1, local.length - keep.length))}@${domain}`;
}
