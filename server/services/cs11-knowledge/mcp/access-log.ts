import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import type { McpPrincipal } from './credentials';

/**
 * MCP access history (APP01-F077). Stores who (credential), what (operation + tool/resource name),
 * which meeting and the outcome — never queries, arguments or returned content.
 */
export type AccessOutcome = 'ok' | 'denied' | 'insufficient_scope' | 'disabled' | 'not_found' | 'error' | 'rate_limited';

export function logAccess(p: Pick<McpPrincipal, 'userId' | 'credentialKind' | 'credentialId' | 'clientId'>, operation: string, outcome: AccessOutcome, opts: { target?: string | null; meetingId?: string | null } = {}) {
  db().run(
    'INSERT INTO mcp_access_log (id, user_id, credential_kind, credential_id, client_id, operation, target, meeting_id, outcome, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [newId(), p.userId, p.credentialKind, p.credentialId, p.clientId, operation.slice(0, 40), opts.target?.slice(0, 80) ?? null, opts.meetingId ?? null, outcome, Date.now()],
  );
}

export interface AccessLogView {
  id: string;
  at: number;
  tool: string;
  credentialKind: string;
  operation: string;
  target: string | null;
  meetingId: string | null;
  meetingTitle: string | null;
  outcome: string;
}

export function accessHistory(userId: string, limit = 100): AccessLogView[] {
  return db()
    .all<{ id: string; at: number; credential_kind: string; credential_id: string | null; client_id: string | null; operation: string; target: string | null; meeting_id: string | null; outcome: string; client_name: string | null; pat_name: string | null; meeting_title: string | null }>(
      `SELECT l.*, c.client_name, p.name AS pat_name, m.title AS meeting_title
         FROM mcp_access_log l
         LEFT JOIN oauth_clients c ON c.client_id = l.client_id
         LEFT JOIN mcp_personal_tokens p ON p.id = l.credential_id AND l.credential_kind = 'personal_token'
         LEFT JOIN meetings m ON m.id = l.meeting_id AND m.owner_id = l.user_id
        WHERE l.user_id = ? ORDER BY l.at DESC, l.id DESC LIMIT ?`,
      [userId, limit],
    )
    .map((r) => ({
      id: r.id,
      at: r.at,
      tool: r.credential_kind === 'self_test' ? 'Connection test' : (r.client_name ?? (r.pat_name ? `Token: ${r.pat_name}` : 'AI tool')),
      credentialKind: r.credential_kind,
      operation: r.operation,
      target: r.target,
      meetingId: r.meeting_id,
      meetingTitle: r.meeting_title,
      outcome: r.outcome,
    }));
}
