import 'server-only';
import { db } from '@/server/db';
import { sha256 } from '@/server/lib/crypto';
import { ApiError } from '@/server/lib/http';
import { getSettings } from '@/server/services/cs01-identity/settings';
import type { SessionUser } from '@/server/services/cs01-identity/auth';
import { createHashedToken, listHashedTokens, revokeHashedToken } from './mcp/credentials';

/**
 * Command-line tool access (APP01-F076). OFF by default (`cliEnabled`): when off, no CLI operation
 * is possible — every token is rejected. Tokens are scoped, hashed (SHA-256), revocable and shown
 * once. They travel only in the Authorization header (never in arguments, URLs, history or logs).
 * The CLI-facing API routes (`app/api/cli/**`, integrations module) call `userFromCliToken(req)`
 * or `requireCliUser(req, scope)`.
 */
export const CLI_PREFIX = 'nn_cli_';

export const CLI_SCOPES = [
  { scope: 'meetings:read', label: 'Read meetings', description: 'List and search meetings, read notes and transcripts.' },
  { scope: 'actions:read', label: 'Read actions', description: 'Read Action Center items.' },
  { scope: 'actions:write', label: 'Update actions', description: 'Change action status or add actions. Consequential changes still ask for confirmation.' },
  { scope: 'import:write', label: 'Import recordings', description: 'Upload audio or files to create new meetings.' },
  { scope: 'export:read', label: 'Export', description: 'Download exports of your meetings.' },
] as const;
export type CliScope = (typeof CLI_SCOPES)[number]['scope'];
const KNOWN = new Set<string>(CLI_SCOPES.map((s) => s.scope));

export interface CliAuth {
  user: SessionUser;
  tokenId: string;
  scopes: CliScope[];
}

interface Row {
  id: string;
  user_id: string;
  scopes: string;
  expires_at: number | null;
  revoked_at: number | null;
  last_used_at: number | null;
  email: string;
  email_domain: string;
  display_name: string;
  plan: 'free' | 'pro';
  status: 'active' | 'closing' | 'closed';
  email_verified_at: number | null;
}

function bearer(req: Request): string | null {
  const h = req.headers.get('authorization');
  if (!h?.startsWith('Bearer ')) return null;
  const t = h.slice(7).trim();
  return t.startsWith(CLI_PREFIX) && t.length < 200 ? t : null;
}

/** Resolve the CLI user from `Authorization: Bearer nn_cli_…`. Null when missing/invalid/revoked/expired or when the CLI is turned off. */
export function userFromCliToken(req: Request): CliAuth | null {
  const token = bearer(req);
  if (!token) return null;
  const row = db().get<Row>(
    `SELECT t.id, t.user_id, t.scopes, t.expires_at, t.revoked_at, t.last_used_at, u.email, u.email_domain, u.display_name, u.plan, u.status, u.email_verified_at
       FROM cli_tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = ?`,
    [sha256(token)],
  );
  const now = Date.now();
  if (!row || row.revoked_at || (row.expires_at && row.expires_at <= now) || row.status !== 'active') return null;
  // APP01-F076: when the CLI is off, no CLI operation is possible.
  if (!getSettings(row.user_id).cliEnabled) return null;
  if (!row.last_used_at || row.last_used_at < now - 60_000) db().run('UPDATE cli_tokens SET last_used_at = ? WHERE id = ?', [now, row.id]);
  return {
    user: {
      id: row.user_id,
      email: row.email,
      emailDomain: row.email_domain,
      displayName: row.display_name,
      plan: row.plan,
      status: row.status,
      emailVerified: row.email_verified_at !== null,
      sessionId: `cli:${row.id}`,
    },
    tokenId: row.id,
    scopes: row.scopes.split(' ').filter((s): s is CliScope => KNOWN.has(s)),
  };
}

/** Throwing variant for route handlers: 401 for bad tokens, 403 when the CLI is off or the scope is missing. */
export function requireCliUser(req: Request, scope?: CliScope): CliAuth {
  const auth = userFromCliToken(req);
  if (!auth) {
    const token = bearer(req);
    if (token) {
      const owner = db().get<{ user_id: string; revoked_at: number | null }>('SELECT user_id, revoked_at FROM cli_tokens WHERE token_hash = ?', [sha256(token)]);
      if (owner && !owner.revoked_at && !getSettings(owner.user_id).cliEnabled) {
        throw new ApiError(403, 'cli_disabled', 'The command-line tool is turned off. Turn it on in Settings → Developer tools.');
      }
    }
    throw new ApiError(401, 'unauthenticated', 'Sign in to the command-line tool with a valid token.');
  }
  if (scope && !auth.scopes.includes(scope)) throw new ApiError(403, 'insufficient_scope', `This token does not allow “${scope}”.`, { scope });
  return auth;
}

export function createCliToken(userId: string, input: { name: string; scopes: string[]; expiresInDays: number | null }) {
  return createHashedToken('cli_tokens', CLI_PREFIX, userId, { ...input, scopes: input.scopes.filter((s) => KNOWN.has(s)) });
}
export const listCliTokens = (userId: string) => listHashedTokens('cli_tokens', userId);
export const revokeCliToken = (userId: string, id: string) => revokeHashedToken('cli_tokens', userId, id);
