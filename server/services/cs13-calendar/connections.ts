import 'server-only';
import { db } from '@/server/db';
import { newId, randomToken } from '@/server/lib/ids';
import { seal, sha256, unseal } from '@/server/lib/crypto';
import { log } from '@/server/lib/log';
import { ApiError, badRequest } from '@/server/lib/http';
import {
  accountFromIdToken,
  authorizationUrl,
  classifyOAuthError,
  exchangeCode,
  OAuthError,
  pkcePair,
  providerConfigured,
  purposeAllowed,
  refreshTokens,
  revokeToken,
  scopesFor,
  type ConnectPurpose,
  type OAuthProvider,
  type TokenSet,
} from './providers';

/**
 * Integration connections (CS-13/CS-19). OAuth tokens are sealed with AES-256-GCM bound to
 * owner + provider (never logged, never sent to the browser). Status drives the APP02-F011
 * banner: 'expired' → "Calendar disconnected", 'blocked' → "Blocked by your organisation's policy".
 */
export type ConnectionStatus = 'connected' | 'expired' | 'blocked' | 'error';

export interface ConnectionRow {
  id: string;
  user_id: string;
  provider: OAuthProvider;
  account_label: string | null;
  scopes_json: string;
  ciphertext: string;
  iv: string;
  tag: string;
  key_version: number;
  access_expires_at: number | null;
  status: ConnectionStatus;
  status_code: string | null;
  sync_token: string | null;
  last_synced_at: number | null;
  created_at: number;
  updated_at: number;
}

interface StoredTokens {
  access_token: string;
  refresh_token: string | null;
}

const aad = (userId: string, provider: string) => `nudge:oauth:${userId}:${provider}`;
const STATE_TTL_MS = 10 * 60_000;

export function getConnection(userId: string, provider: OAuthProvider) {
  return db().get<ConnectionRow>('SELECT * FROM integration_connections WHERE user_id = ? AND provider = ?', [userId, provider]);
}

export function getConnectionById(id: string) {
  return db().get<ConnectionRow>('SELECT * FROM integration_connections WHERE id = ?', [id]);
}

export function listConnections(userId: string) {
  return db().all<ConnectionRow>('SELECT * FROM integration_connections WHERE user_id = ? ORDER BY provider', [userId]);
}

export function grantedScopes(conn: Pick<ConnectionRow, 'scopes_json'>): string[] {
  try {
    return JSON.parse(conn.scopes_json) as string[];
  } catch {
    return [];
  }
}

export function hasScope(conn: Pick<ConnectionRow, 'scopes_json'> | undefined | null, scope: string) {
  return !!conn && grantedScopes(conn).includes(scope);
}

function readTokens(conn: ConnectionRow): StoredTokens {
  return JSON.parse(unseal(conn, aad(conn.user_id, conn.provider))) as StoredTokens;
}

/** Save (or merge, for incremental consent) a connection after a successful code exchange. */
export function saveConnection(userId: string, provider: OAuthProvider, tokens: TokenSet, requestedScopes: string[]) {
  const existing = getConnection(userId, provider);
  const prev = existing ? safeTokens(existing) : null;
  const refresh = tokens.refresh_token ?? prev?.refresh_token ?? null;
  // Microsoft returns Graph scopes as full URIs (https://graph.microsoft.com/Calendars.Read) — store short names.
  const granted = (tokens.scope ? tokens.scope.split(/[\s,]+/).filter(Boolean) : requestedScopes).map((s) => s.replace(/^https:\/\/graph\.microsoft\.com\//i, ''));
  const scopes = [...new Set([...(existing ? grantedScopes(existing) : []), ...granted])];
  const sealed = seal(JSON.stringify({ access_token: tokens.access_token, refresh_token: refresh } satisfies StoredTokens), aad(userId, provider));
  const now = Date.now();
  const expires = tokens.expires_in ? now + tokens.expires_in * 1000 : null;
  const label = accountFromIdToken(tokens.id_token) ?? existing?.account_label ?? null;
  db().run(
    `INSERT INTO integration_connections (id, user_id, provider, account_label, scopes_json, ciphertext, iv, tag, key_version, access_expires_at, status, status_code, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'connected', NULL, ?, ?)
     ON CONFLICT(user_id, provider) DO UPDATE SET account_label = excluded.account_label, scopes_json = excluded.scopes_json,
       ciphertext = excluded.ciphertext, iv = excluded.iv, tag = excluded.tag, key_version = excluded.key_version,
       access_expires_at = excluded.access_expires_at, status = 'connected', status_code = NULL, updated_at = excluded.updated_at`,
    [newId(), userId, provider, label, JSON.stringify(scopes), sealed.ciphertext, sealed.iv, sealed.tag, sealed.keyVersion, expires, now, now],
  );
  log.info('integration.connected', { userId, provider, scopeCount: scopes.length });
  return getConnection(userId, provider)!;
}

function safeTokens(conn: ConnectionRow): StoredTokens | null {
  try {
    return readTokens(conn);
  } catch {
    return null;
  }
}

export function markStatus(connId: string, status: ConnectionStatus, code: string | null) {
  db().run('UPDATE integration_connections SET status = ?, status_code = ?, updated_at = ? WHERE id = ?', [status, code, Date.now(), connId]);
}

export class ConnectionError extends Error {
  constructor(
    public kind: 'expired' | 'blocked' | 'error' | 'missing_scope' | 'not_connected',
    public provider: OAuthProvider,
    message?: string,
  ) {
    super(message ?? kind);
  }
}

/** Valid access token (refreshes when within 60 s of expiry). Marks the connection expired/blocked on failure. */
export async function accessToken(conn: ConnectionRow, opts: { forceRefresh?: boolean } = {}): Promise<string> {
  if (conn.status === 'blocked') throw new ConnectionError('blocked', conn.provider);
  const tokens = safeTokens(conn);
  if (!tokens) {
    markStatus(conn.id, 'expired', 'unreadable_token');
    throw new ConnectionError('expired', conn.provider);
  }
  const fresh = conn.access_expires_at === null || conn.access_expires_at - Date.now() > 60_000;
  if (fresh && !opts.forceRefresh) return tokens.access_token;
  if (!tokens.refresh_token) {
    markStatus(conn.id, 'expired', 'no_refresh_token');
    throw new ConnectionError('expired', conn.provider);
  }
  try {
    const next = await refreshTokens(conn.provider, tokens.refresh_token, grantedScopes(conn));
    const sealed = seal(
      JSON.stringify({ access_token: next.access_token, refresh_token: next.refresh_token ?? tokens.refresh_token } satisfies StoredTokens),
      aad(conn.user_id, conn.provider),
    );
    const now = Date.now();
    db().run(
      `UPDATE integration_connections SET ciphertext = ?, iv = ?, tag = ?, access_expires_at = ?, status = 'connected', status_code = NULL, updated_at = ? WHERE id = ?`,
      [sealed.ciphertext, sealed.iv, sealed.tag, next.expires_in ? now + next.expires_in * 1000 : null, now, conn.id],
    );
    return next.access_token;
  } catch (err) {
    if (err instanceof OAuthError) {
      if (err.kind === 'expired' || err.kind === 'blocked') {
        markStatus(conn.id, err.kind, err.code.slice(0, 40));
        throw new ConnectionError(err.kind, conn.provider);
      }
    }
    log.errorOf('integration.refresh_failed', err, { connectionId: conn.id });
    throw new ConnectionError('error', conn.provider);
  }
}

/**
 * Authenticated provider call. Retries once with a refreshed token on 401; 401 again → expired,
 * 403 with an organisation-policy signal → blocked (APP02-F011).
 */
export async function providerFetch(conn: ConnectionRow, url: string, init: RequestInit = {}): Promise<Response> {
  const call = async (token: string) =>
    fetch(url, { ...init, headers: { Accept: 'application/json', ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` } });
  let res = await call(await accessToken(conn));
  if (res.status === 401) {
    const latest = getConnectionById(conn.id) ?? conn;
    res = await call(await accessToken(latest, { forceRefresh: true }));
    if (res.status === 401) {
      markStatus(conn.id, 'expired', 'unauthorized');
      throw new ConnectionError('expired', conn.provider);
    }
  }
  if (res.status === 403) {
    const text = await res.clone().text().catch(() => '');
    if (/policy|admin|conditional access|ErrorAccessDenied|accessNotConfigured|domainPolicy|forbiddenForNonOrganizer|AADSTS53003/i.test(text)) {
      markStatus(conn.id, 'blocked', 'org_policy');
      throw new ConnectionError('blocked', conn.provider);
    }
  }
  return res;
}

// ───────────── OAuth flow (state + PKCE) ─────────────
export function startOAuth(userId: string, provider: OAuthProvider, purpose: ConnectPurpose, returnTo?: string | null): string {
  if (!providerConfigured(provider)) throw new ApiError(503, 'not_configured', 'This integration is not configured by the operator.');
  if (!purposeAllowed(provider, purpose)) throw badRequest('This connection type is not available for that provider.');
  const existing = getConnection(userId, provider);
  // Incremental consent: ask for the new scope plus what was already granted (OQ-27).
  const scopes = [...new Set([...scopesFor(provider, purpose), ...(existing && provider !== 'zoom' ? grantedScopes(existing) : [])])];
  const state = randomToken(24);
  const { verifier, challenge } = pkcePair();
  const now = Date.now();
  db().run('DELETE FROM oauth_states WHERE expires_at < ?', [now]);
  db().run(
    'INSERT INTO oauth_states (state_hash, user_id, provider, purpose, scopes_json, code_verifier, return_to, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [sha256(state), userId, provider, purpose, JSON.stringify(scopes), verifier, safeReturnTo(returnTo), now + STATE_TTL_MS, now],
  );
  return authorizationUrl(provider, { scopes, state, codeChallenge: challenge, loginHint: existing?.account_label });
}

export function safeReturnTo(path: string | null | undefined): string {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return '/settings/calendar';
  return path.slice(0, 200);
}

export interface CallbackResult {
  ok: boolean;
  provider: OAuthProvider;
  purpose: string | null;
  returnTo: string;
  /** Short status code for the settings page (never content). */
  code: string;
}

export async function completeOAuth(
  userId: string,
  provider: OAuthProvider,
  q: { state: string | null; code: string | null; error: string | null; errorDescription: string | null },
): Promise<CallbackResult> {
  const row = q.state
    ? db().get<{ user_id: string; provider: string; purpose: string; scopes_json: string; code_verifier: string; return_to: string | null; expires_at: number }>(
        'SELECT * FROM oauth_states WHERE state_hash = ?',
        [sha256(q.state)],
      )
    : undefined;
  if (row) db().run('DELETE FROM oauth_states WHERE state_hash = ?', [sha256(q.state!)]);
  if (!row || row.user_id !== userId || row.provider !== provider || row.expires_at < Date.now()) {
    return { ok: false, provider, purpose: null, returnTo: '/settings/calendar', code: 'invalid_state' };
  }
  const returnTo = safeReturnTo(row.return_to);
  if (q.error) {
    const kind = classifyOAuthError(q.error, q.errorDescription);
    const existing = getConnection(userId, provider);
    if (kind === 'blocked' && existing) markStatus(existing.id, 'blocked', 'org_policy');
    return { ok: false, provider, purpose: row.purpose, returnTo, code: kind === 'blocked' ? 'blocked_by_policy' : 'access_denied' };
  }
  if (!q.code) return { ok: false, provider, purpose: row.purpose, returnTo, code: 'missing_code' };
  try {
    const scopes = JSON.parse(row.scopes_json) as string[];
    const tokens = await exchangeCode(provider, q.code, row.code_verifier, scopes);
    saveConnection(userId, provider, tokens, scopes);
    return { ok: true, provider, purpose: row.purpose, returnTo, code: 'connected' };
  } catch (err) {
    const blocked = err instanceof OAuthError && err.kind === 'blocked';
    log.errorOf('integration.exchange_failed', err, { userId, provider });
    return { ok: false, provider, purpose: row.purpose, returnTo, code: blocked ? 'blocked_by_policy' : 'exchange_failed' };
  }
}

export async function disconnect(userId: string, provider: OAuthProvider) {
  const conn = getConnection(userId, provider);
  if (!conn) return false;
  const tokens = safeTokens(conn);
  if (tokens) await revokeToken(provider, tokens.refresh_token ?? tokens.access_token);
  db().run('DELETE FROM integration_connections WHERE id = ?', [conn.id]);
  log.info('integration.disconnected', { userId, provider });
  return true;
}
