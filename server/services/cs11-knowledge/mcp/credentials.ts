import 'server-only';
import { db } from '@/server/db';
import { newId, randomToken } from '@/server/lib/ids';
import { sha256 } from '@/server/lib/crypto';
import { badRequest, notFound } from '@/server/lib/http';
import { expandScopes, isOwnResource, mcpResource, parseScopes, scopeString, type McpScope } from './scopes';

/**
 * MCP credentials (APP01-F077): OAuth access tokens (remote AI tools) and personal access tokens
 * (local tools). Only SHA-256 hashes are stored; plaintext is shown once at creation. Every MCP
 * request resolves its identity and scopes here (per-request identity + permission checks).
 */
export const PAT_PREFIX = 'nn_mcp_';
export const ACCESS_PREFIX = 'nna_';
export const REFRESH_PREFIX = 'nnr_';

export interface McpPrincipal {
  userId: string;
  credentialKind: 'oauth' | 'personal_token' | 'self_test';
  credentialId: string;
  clientId: string | null;
  clientName: string;
  scopes: Set<McpScope>;
  expiresAt: number | null;
}

const TOUCH_MS = 60_000;

function userActive(userId: string) {
  return db().get<{ status: string }>('SELECT status FROM users WHERE id = ?', [userId])?.status === 'active';
}

/** Validate a bearer token for THIS MCP server (audience-bound). Returns null for anything invalid. */
export function authenticateBearer(token: string | null | undefined, now = Date.now()): McpPrincipal | null {
  if (!token || token.length > 200) return null;
  if (token.startsWith(ACCESS_PREFIX)) {
    const row = db().get<{ id: string; user_id: string; client_id: string; scopes: string; resource: string; expires_at: number; revoked_at: number | null; grant_id: string; grant_revoked: number | null; client_name: string | null }>(
      `SELECT t.id, t.user_id, t.client_id, t.scopes, t.resource, t.expires_at, t.revoked_at, t.grant_id, g.revoked_at AS grant_revoked, c.client_name
         FROM oauth_tokens t JOIN oauth_grants g ON g.id = t.grant_id LEFT JOIN oauth_clients c ON c.client_id = t.client_id
        WHERE t.token_hash = ? AND t.kind = 'access'`,
      [sha256(token)],
    );
    if (!row || row.revoked_at || row.grant_revoked || row.expires_at <= now) return null;
    // RFC 8707 audience binding: only tokens issued for this MCP server are accepted (no passthrough).
    if (!isOwnResource(row.resource)) return null;
    if (!userActive(row.user_id)) return null;
    db().run('UPDATE oauth_grants SET last_used_at = ? WHERE id = ? AND (last_used_at IS NULL OR last_used_at < ?)', [now, row.grant_id, now - TOUCH_MS]);
    return {
      userId: row.user_id,
      credentialKind: 'oauth',
      credentialId: row.grant_id,
      clientId: row.client_id,
      clientName: row.client_name ?? 'AI tool',
      scopes: expandScopes(parseScopes(row.scopes)),
      expiresAt: row.expires_at,
    };
  }
  if (token.startsWith(PAT_PREFIX)) {
    const row = db().get<{ id: string; user_id: string; name: string; scopes: string; expires_at: number | null; revoked_at: number | null }>(
      'SELECT id, user_id, name, scopes, expires_at, revoked_at FROM mcp_personal_tokens WHERE token_hash = ?',
      [sha256(token)],
    );
    if (!row || row.revoked_at || (row.expires_at && row.expires_at <= now)) return null;
    if (!userActive(row.user_id)) return null;
    db().run('UPDATE mcp_personal_tokens SET last_used_at = ? WHERE id = ? AND (last_used_at IS NULL OR last_used_at < ?)', [now, row.id, now - TOUCH_MS]);
    return {
      userId: row.user_id,
      credentialKind: 'personal_token',
      credentialId: row.id,
      clientId: null,
      clientName: row.name,
      scopes: expandScopes(parseScopes(row.scopes)),
      expiresAt: row.expires_at,
    };
  }
  return null;
}

export interface PersonalTokenView {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  createdAt: number;
  expiresAt: number | null;
  lastUsedAt: number | null;
  revokedAt: number | null;
  /** Computed server-side so clients never decide validity. */
  active: boolean;
}

type TokenTable = 'mcp_personal_tokens' | 'cli_tokens';

/** Shared create/list/revoke for hashed personal tokens (MCP and CLI). */
export function createHashedToken(table: TokenTable, prefix: string, userId: string, input: { name: string; scopes: string[]; expiresInDays: number | null }) {
  const name = input.name.trim().slice(0, 60);
  if (!name) throw badRequest('Give the token a name so you can recognise it later.');
  if (!input.scopes.length) throw badRequest('Choose at least one permission.');
  const count = db().get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ? AND revoked_at IS NULL`, [userId])?.n ?? 0;
  if (count >= 20) throw badRequest('You have 20 active tokens. Revoke one before creating another.');
  const token = `${prefix}${randomToken(32)}`;
  const id = newId();
  const now = Date.now();
  const expiresAt = input.expiresInDays ? now + input.expiresInDays * 86_400_000 : null;
  db().run(`INSERT INTO ${table} (id, user_id, name, token_hash, prefix, scopes, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [
    id,
    userId,
    name,
    sha256(token),
    token.slice(0, prefix.length + 4),
    input.scopes.join(' '),
    now,
    expiresAt,
  ]);
  return { token, view: listHashedTokens(table, userId).find((t) => t.id === id)! };
}

export function listHashedTokens(table: TokenTable, userId: string): PersonalTokenView[] {
  return db()
    .all<{ id: string; name: string; prefix: string; scopes: string; created_at: number; expires_at: number | null; last_used_at: number | null; revoked_at: number | null }>(
      `SELECT id, name, prefix, scopes, created_at, expires_at, last_used_at, revoked_at FROM ${table} WHERE user_id = ? ORDER BY revoked_at IS NOT NULL, created_at DESC LIMIT 100`,
      [userId],
    )
    .map((r) => ({
      id: r.id,
      name: r.name,
      prefix: r.prefix,
      scopes: r.scopes.split(' ').filter(Boolean),
      createdAt: r.created_at,
      expiresAt: r.expires_at,
      lastUsedAt: r.last_used_at,
      revokedAt: r.revoked_at,
      active: !r.revoked_at && (!r.expires_at || r.expires_at > Date.now()),
    }));
}

export function revokeHashedToken(table: TokenTable, userId: string, id: string) {
  const res = db().run(`UPDATE ${table} SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL`, [Date.now(), id, userId]);
  if (Number(res.changes) === 0) {
    const exists = db().get(`SELECT 1 FROM ${table} WHERE id = ? AND user_id = ?`, [id, userId]);
    if (!exists) throw notFound('Token not found');
  }
}

export function createPersonalToken(userId: string, input: { name: string; scopes: string[]; expiresInDays: number | null }) {
  return createHashedToken('mcp_personal_tokens', PAT_PREFIX, userId, { ...input, scopes: parseScopes(scopeString(input.scopes)) });
}

export const listPersonalTokens = (userId: string) => listHashedTokens('mcp_personal_tokens', userId);
export const revokePersonalToken = (userId: string, id: string) => revokeHashedToken('mcp_personal_tokens', userId, id);

/** Internal check (Developer tools → "Test connection"): never returned to the client. */
export function issueSelfTestPrincipal(userId: string, scopes: McpScope[]): McpPrincipal {
  return { userId, credentialKind: 'self_test', credentialId: 'self-test', clientId: null, clientName: 'Connection test', scopes: new Set(scopes), expiresAt: Date.now() + 60_000 };
}

export { mcpResource };
