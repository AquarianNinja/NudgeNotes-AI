import 'server-only';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { newId, randomToken } from '@/server/lib/ids';
import { sha256 } from '@/server/lib/crypto';
import { log } from '@/server/lib/log';
import { ApiError, notFound } from '@/server/lib/http';
import { getSettings, updateSettings } from '@/server/services/cs01-identity/settings';
import { ACCESS_PREFIX, REFRESH_PREFIX } from './credentials';
import { ALL_SCOPES, DEFAULT_SCOPES, isOwnResource, issuer, mcpResource, parseScopes, scopeString, type McpScope } from './scopes';
import { fetchMetadataDocument, metadataDocumentUrl } from './cimd';

/**
 * Minimal OAuth 2.1 authorization server for the MCP endpoint (APP01-F077), following the MCP
 * authorization spec (2026-07-28):
 *  - authorization code + PKCE (S256 only; `plain` and missing challenges are rejected)
 *  - client registration: Client ID Metadata Documents (preferred) and Dynamic Client Registration
 *    (RFC 7591, kept for compatibility); exact redirect-URI matching (loopback: any port)
 *  - consent screen for the signed-in user with per-scope choice; `iss` in every authorization response
 *  - audience-bound (RFC 8707 `resource`), hashed, short-lived access tokens; rotating refresh tokens with
 *    reuse detection (whole family revoked); RFC 7009 revocation; one grant per user+client (disconnect)
 */
const CODE_TTL = 5 * 60_000;
const REQUEST_TTL = 10 * 60_000;
export const ACCESS_TTL = 60 * 60_000;
const REFRESH_TTL = 30 * 86_400_000;
const CIMD_CACHE_MS = 60 * 60_000;

export interface ClientRow {
  client_id: string;
  client_secret_hash: string | null;
  client_name: string;
  redirect_uris_json: string;
  token_endpoint_auth_method: 'none' | 'client_secret_post' | 'client_secret_basic';
  grant_types_json: string;
  client_uri: string | null;
  logo_uri: string | null;
  registration_type: 'dynamic' | 'metadata_document';
  metadata_fetched_at: number | null;
  created_at: number;
}

export class OAuthError extends Error {
  constructor(
    public error: string,
    public description: string,
    public status = 400,
  ) {
    super(error);
  }
}

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);

/** MCP spec: redirect URIs MUST be localhost or HTTPS. No fragments. */
export function validRedirectUri(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.length > 500) return false;
  try {
    const u = new URL(raw);
    if (u.hash || u.username || u.password) return false;
    if (u.protocol === 'https:') return true;
    return u.protocol === 'http:' && LOOPBACK.has(u.hostname);
  } catch {
    return false;
  }
}

/** Exact match; for loopback redirect URIs any port is allowed (RFC 8252 §7.3 / OAuth 2.1). */
export function redirectMatches(registered: string[], requested: string): boolean {
  if (registered.includes(requested)) return true;
  try {
    const r = new URL(requested);
    if (r.protocol !== 'http:' || !LOOPBACK.has(r.hostname)) return false;
    return registered.some((x) => {
      const u = new URL(x);
      return u.protocol === 'http:' && u.hostname === r.hostname && u.pathname === r.pathname && u.search === r.search;
    });
  } catch {
    return false;
  }
}

function redirectUris(c: ClientRow): string[] {
  try {
    return JSON.parse(c.redirect_uris_json) as string[];
  } catch {
    return [];
  }
}

// ───────────── Client registration ─────────────

export interface RegistrationInput {
  redirect_uris?: unknown;
  client_name?: unknown;
  token_endpoint_auth_method?: unknown;
  grant_types?: unknown;
  response_types?: unknown;
  client_uri?: unknown;
  logo_uri?: unknown;
  scope?: unknown;
}

const AUTH_METHODS = ['none', 'client_secret_post', 'client_secret_basic'] as const;

function cleanName(v: unknown) {
  const s = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80) : '';
  return s || 'Unnamed AI tool';
}

function cleanUrl(v: unknown) {
  if (typeof v !== 'string') return null;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' ? u.href.slice(0, 300) : null;
  } catch {
    return null;
  }
}

/** RFC 7591 Dynamic Client Registration (deprecated in MCP 2026-07-28, kept for compatibility). */
export function registerClient(input: RegistrationInput) {
  const uris = Array.isArray(input.redirect_uris) ? input.redirect_uris : [];
  if (!uris.length || uris.length > 10 || !uris.every(validRedirectUri)) {
    throw new OAuthError('invalid_redirect_uri', 'redirect_uris must be 1–10 https or localhost URLs without fragments.');
  }
  const method = (input.token_endpoint_auth_method ?? 'none') as string;
  if (!(AUTH_METHODS as readonly string[]).includes(method)) throw new OAuthError('invalid_client_metadata', 'Unsupported token_endpoint_auth_method.');
  const grants = Array.isArray(input.grant_types) ? (input.grant_types as unknown[]).map(String) : ['authorization_code', 'refresh_token'];
  if (!grants.includes('authorization_code') || grants.some((g) => g !== 'authorization_code' && g !== 'refresh_token')) {
    throw new OAuthError('invalid_client_metadata', 'Only authorization_code and refresh_token grants are supported.');
  }
  if (Array.isArray(input.response_types) && (input.response_types as unknown[]).some((r) => r !== 'code')) {
    throw new OAuthError('invalid_client_metadata', 'Only the "code" response type is supported.');
  }
  const clientId = `nnc_${randomToken(18)}`;
  const secret = method === 'none' ? null : `nns_${randomToken(32)}`;
  const now = Date.now();
  db().run(
    `INSERT INTO oauth_clients (client_id, client_secret_hash, client_name, redirect_uris_json, token_endpoint_auth_method, grant_types_json, client_uri, logo_uri, registration_type, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'dynamic', ?)`,
    [clientId, secret ? sha256(secret) : null, cleanName(input.client_name), JSON.stringify(uris), method, JSON.stringify(grants), cleanUrl(input.client_uri), cleanUrl(input.logo_uri), now],
  );
  log.info('oauth.client_registered', { clientId, method });
  return {
    client_id: clientId,
    ...(secret ? { client_secret: secret, client_secret_expires_at: 0 } : {}),
    client_id_issued_at: Math.floor(now / 1000),
    client_name: cleanName(input.client_name),
    redirect_uris: uris,
    grant_types: grants,
    response_types: ['code'],
    token_endpoint_auth_method: method,
    scope: scopeString(parseScopes(typeof input.scope === 'string' ? input.scope : '').length ? parseScopes(String(input.scope)) : DEFAULT_SCOPES),
  };
}

function getClientRow(clientId: string) {
  return db().get<ClientRow>('SELECT * FROM oauth_clients WHERE client_id = ?', [clientId]);
}

/** Resolve a client: registered (DCR) or an https Client ID Metadata Document (fetched + cached). */
export async function resolveClient(clientId: string | null | undefined, opts: { fetchImpl?: (u: URL) => Promise<unknown> } = {}): Promise<ClientRow | null> {
  if (!clientId || clientId.length > 500) return null;
  const existing = getClientRow(clientId);
  const docUrl = metadataDocumentUrl(clientId);
  if (existing && (existing.registration_type === 'dynamic' || (existing.metadata_fetched_at ?? 0) > Date.now() - CIMD_CACHE_MS)) return existing;
  if (!docUrl) return existing ?? null;
  let doc: Record<string, unknown>;
  try {
    doc = (await (opts.fetchImpl ?? fetchMetadataDocument)(docUrl)) as Record<string, unknown>;
  } catch (err) {
    log.warn('oauth.cimd_fetch_failed', { reason: err instanceof Error ? err.message : 'error' });
    return existing ?? null;
  }
  if (!doc || typeof doc !== 'object' || doc.client_id !== clientId) return null;
  const uris = Array.isArray(doc.redirect_uris) ? doc.redirect_uris : [];
  if (!uris.length || uris.length > 10 || !uris.every(validRedirectUri)) return null;
  const method = doc.token_endpoint_auth_method ?? 'none';
  if (method !== 'none') return null; // metadata-document clients are public clients here (no private_key_jwt yet)
  const now = Date.now();
  db().run(
    `INSERT INTO oauth_clients (client_id, client_secret_hash, client_name, redirect_uris_json, token_endpoint_auth_method, grant_types_json, client_uri, logo_uri, registration_type, metadata_fetched_at, created_at)
     VALUES (?, NULL, ?, ?, 'none', '["authorization_code","refresh_token"]', ?, ?, 'metadata_document', ?, ?)
     ON CONFLICT(client_id) DO UPDATE SET client_name = excluded.client_name, redirect_uris_json = excluded.redirect_uris_json,
       client_uri = excluded.client_uri, logo_uri = excluded.logo_uri, metadata_fetched_at = excluded.metadata_fetched_at`,
    [clientId, cleanName(doc.client_name), JSON.stringify(uris), cleanUrl(doc.client_uri), cleanUrl(doc.logo_uri), now, now],
  );
  return getClientRow(clientId) ?? null;
}

// ───────────── Authorization endpoint ─────────────

export type AuthorizeOutcome =
  | { kind: 'consent'; requestId: string }
  | { kind: 'redirect'; url: string }
  | { kind: 'error_page'; title: string; message: string };

export function errorRedirect(redirectUri: string, error: string, description: string, state: string | null) {
  const u = new URL(redirectUri);
  u.searchParams.set('error', error);
  u.searchParams.set('error_description', description);
  if (state) u.searchParams.set('state', state);
  u.searchParams.set('iss', issuer());
  return u.toString();
}

/** Validate an authorization request and park it for the consent screen. */
export async function startAuthorization(params: URLSearchParams, opts: { fetchImpl?: (u: URL) => Promise<unknown> } = {}): Promise<AuthorizeOutcome> {
  const client = await resolveClient(params.get('client_id'), opts);
  if (!client) return { kind: 'error_page', title: 'Unknown app', message: 'This AI tool is not registered with Nudge Notes. Start the connection again from the tool.' };
  const regs = redirectUris(client);
  const requested = params.get('redirect_uri') ?? (regs.length === 1 ? regs[0] : null);
  // Never redirect to an unvalidated URI (open-redirect protection).
  if (!requested || !redirectMatches(regs, requested)) {
    return { kind: 'error_page', title: 'Redirect address not recognised', message: 'The app asked to return to an address it did not register. For your safety, the connection was stopped.' };
  }
  const state = params.get('state');
  if (state && state.length > 500) return { kind: 'redirect', url: errorRedirect(requested, 'invalid_request', 'state is too long', null) };
  if (params.get('response_type') !== 'code') return { kind: 'redirect', url: errorRedirect(requested, 'unsupported_response_type', 'Only response_type=code is supported.', state) };
  const challenge = params.get('code_challenge');
  const method = params.get('code_challenge_method');
  if (!challenge || method !== 'S256' || !/^[A-Za-z0-9_-]{43}$/.test(challenge)) {
    return { kind: 'redirect', url: errorRedirect(requested, 'invalid_request', 'PKCE with code_challenge_method=S256 is required.', state) };
  }
  const resourceParam = params.get('resource');
  if (resourceParam && !isOwnResource(resourceParam)) return { kind: 'redirect', url: errorRedirect(requested, 'invalid_target', 'This server can only issue tokens for its own MCP endpoint.', state) };
  const rawScope = params.get('scope');
  const scopes = rawScope ? parseScopes(rawScope) : DEFAULT_SCOPES;
  if (!scopes.length) return { kind: 'redirect', url: errorRedirect(requested, 'invalid_scope', `Supported scopes: ${ALL_SCOPES.join(' ')}`, state) };
  const id = randomToken(24);
  const now = Date.now();
  db().run(
    'INSERT INTO oauth_auth_requests (id, client_id, redirect_uri, scopes, state, code_challenge, resource, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, client.client_id, requested, scopes.join(' '), state, challenge, mcpResource(), now, now + REQUEST_TTL],
  );
  return { kind: 'consent', requestId: id };
}

export interface ConsentView {
  requestId: string;
  clientName: string;
  clientUri: string | null;
  registration: 'dynamic' | 'metadata_document';
  clientIdHost: string | null;
  redirectHost: string;
  redirectIsLocalhost: boolean;
  scopes: McpScope[];
  mcpEnabled: boolean;
  calendarEnabled: boolean;
  existingScopes: McpScope[] | null;
}

function authRequest(id: string) {
  const r = db().get<{ id: string; client_id: string; redirect_uri: string; scopes: string; state: string | null; code_challenge: string; resource: string; expires_at: number; decided_at: number | null }>(
    'SELECT * FROM oauth_auth_requests WHERE id = ?',
    [id],
  );
  if (!r || r.decided_at || r.expires_at < Date.now()) return null;
  return r;
}

export function consentView(userId: string, requestId: string): ConsentView | null {
  const r = authRequest(requestId);
  if (!r) return null;
  const c = getClientRow(r.client_id);
  if (!c) return null;
  const s = getSettings(userId);
  const redirect = new URL(r.redirect_uri);
  const grant = db().get<{ scopes: string }>('SELECT scopes FROM oauth_grants WHERE user_id = ? AND client_id = ? AND revoked_at IS NULL', [userId, r.client_id]);
  return {
    requestId,
    clientName: c.client_name,
    clientUri: c.client_uri,
    registration: c.registration_type,
    clientIdHost: c.registration_type === 'metadata_document' ? new URL(c.client_id).host : null,
    redirectHost: redirect.host,
    redirectIsLocalhost: LOOPBACK.has(redirect.hostname),
    scopes: parseScopes(r.scopes),
    mcpEnabled: s.mcpEnabled,
    calendarEnabled: s.mcpCalendarResource,
    existingScopes: grant ? parseScopes(grant.scopes) : null,
  };
}

/** The signed-in user's decision on the consent screen. Returns where to send the browser. */
export function decideAuthorization(userId: string, input: { requestId: string; approve: boolean; scopes?: string[]; enableMcp?: boolean }): { redirectTo: string } {
  const r = authRequest(input.requestId);
  if (!r) throw new ApiError(410, 'request_expired', 'This connection request has expired. Start again from your AI tool.');
  db().run('UPDATE oauth_auth_requests SET decided_at = ? WHERE id = ?', [Date.now(), r.id]);
  if (!input.approve) return { redirectTo: errorRedirect(r.redirect_uri, 'access_denied', 'The user declined access.', r.state) };

  const s = getSettings(userId);
  const requested = parseScopes(r.scopes);
  let chosen = (input.scopes ? parseScopes(input.scopes.join(' ')) : requested).filter((x) => requested.includes(x));
  if (!s.mcpCalendarResource) chosen = chosen.filter((x) => x !== 'calendar:read');
  if (!chosen.length) throw new ApiError(400, 'no_scopes', 'Choose at least one thing this tool may read.');
  if (!s.mcpEnabled) {
    if (input.enableMcp !== true) throw new ApiError(400, 'mcp_disabled', 'Turn on AI agent connection to approve this tool.');
    updateSettings(userId, { mcpEnabled: true });
    db().run("INSERT INTO audit_log (id, user_id, actor_id, action, target_kind, target_id, data_json, at) VALUES (?, ?, ?, 'developer.mcp_enabled', 'user', ?, ?, ?)", [
      newId(),
      userId,
      userId,
      userId,
      JSON.stringify({ via: 'consent' }),
      Date.now(),
    ]);
  }
  const now = Date.now();
  const code = randomToken(32);
  db().tx(() => {
    let grant = db().get<{ id: string }>('SELECT id FROM oauth_grants WHERE user_id = ? AND client_id = ? AND revoked_at IS NULL', [userId, r.client_id]);
    if (grant) {
      db().run('UPDATE oauth_grants SET scopes = ?, resource = ?, updated_at = ? WHERE id = ?', [chosen.join(' '), r.resource, now, grant.id]);
    } else {
      grant = { id: newId() };
      db().run('INSERT INTO oauth_grants (id, user_id, client_id, scopes, resource, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [grant.id, userId, r.client_id, chosen.join(' '), r.resource, now, now]);
    }
    db().run(
      'INSERT INTO oauth_codes (code_hash, grant_id, client_id, user_id, redirect_uri, code_challenge, scopes, resource, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [sha256(code), grant.id, r.client_id, userId, r.redirect_uri, r.code_challenge, chosen.join(' '), r.resource, now + CODE_TTL, now],
    );
    db().run("INSERT INTO audit_log (id, user_id, actor_id, action, target_kind, target_id, data_json, at) VALUES (?, ?, ?, 'mcp.client_authorised', 'oauth_grant', ?, ?, ?)", [
      newId(),
      userId,
      userId,
      grant.id,
      JSON.stringify({ scopes: chosen }),
      now,
    ]);
  });
  const u = new URL(r.redirect_uri);
  u.searchParams.set('code', code);
  if (r.state) u.searchParams.set('state', r.state);
  u.searchParams.set('iss', issuer());
  return { redirectTo: u.toString() };
}

// ───────────── Token endpoint ─────────────

export function pkceS256(verifier: string) {
  return crypto.createHash('sha256').update(verifier).digest('base64url');
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/** Authenticate the client at the token / revocation endpoint per its registered method. */
async function authenticateClient(form: URLSearchParams, authorization: string | null): Promise<ClientRow> {
  let clientId = form.get('client_id');
  let secret = form.get('client_secret');
  let usedBasic = false;
  if (authorization?.startsWith('Basic ')) {
    try {
      const decoded = Buffer.from(authorization.slice(6), 'base64').toString('utf8');
      const i = decoded.indexOf(':');
      clientId = decodeURIComponent(decoded.slice(0, i));
      secret = decodeURIComponent(decoded.slice(i + 1));
      usedBasic = true;
    } catch {
      throw new OAuthError('invalid_client', 'Malformed client credentials.', 401);
    }
  }
  const client = await resolveClient(clientId);
  if (!client) throw new OAuthError('invalid_client', 'Unknown client.', 401);
  if (client.token_endpoint_auth_method === 'none') {
    if (secret) throw new OAuthError('invalid_client', 'This client is registered as a public client.', 401);
    return client;
  }
  if (client.token_endpoint_auth_method === 'client_secret_basic' && !usedBasic) throw new OAuthError('invalid_client', 'Use HTTP Basic client authentication.', 401);
  if (!secret || !client.client_secret_hash || !safeEqual(sha256(secret), client.client_secret_hash)) throw new OAuthError('invalid_client', 'Client authentication failed.', 401);
  return client;
}

function issueTokens(input: { grantId: string; userId: string; clientId: string; scopes: string; resource: string; familyId?: string; codeHash?: string | null }) {
  const now = Date.now();
  const access = `${ACCESS_PREFIX}${randomToken(32)}`;
  const refresh = `${REFRESH_PREFIX}${randomToken(32)}`;
  const family = input.familyId ?? newId();
  const insert = (token: string, kind: 'access' | 'refresh', ttl: number) =>
    db().run(
      'INSERT INTO oauth_tokens (id, token_hash, kind, grant_id, user_id, client_id, scopes, resource, family_id, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [newId(), sha256(token), kind, input.grantId, input.userId, input.clientId, input.scopes, input.resource, family, input.codeHash ?? null, now + ttl, now],
    );
  insert(access, 'access', ACCESS_TTL);
  insert(refresh, 'refresh', REFRESH_TTL);
  return { access_token: access, token_type: 'Bearer', expires_in: Math.floor(ACCESS_TTL / 1000), refresh_token: refresh, scope: input.scopes };
}

function revokeFamily(familyId: string) {
  db().run('UPDATE oauth_tokens SET revoked_at = ? WHERE family_id = ? AND revoked_at IS NULL', [Date.now(), familyId]);
}

function grantActive(grantId: string) {
  return !!db().get('SELECT 1 FROM oauth_grants WHERE id = ? AND revoked_at IS NULL', [grantId]);
}

export async function tokenRequest(form: URLSearchParams, authorization: string | null) {
  const client = await authenticateClient(form, authorization);
  const grantType = form.get('grant_type');
  const resourceParam = form.get('resource');
  if (resourceParam && !isOwnResource(resourceParam)) throw new OAuthError('invalid_target', 'This server can only issue tokens for its own MCP endpoint.');

  if (grantType === 'authorization_code') {
    const code = form.get('code') ?? '';
    const verifier = form.get('code_verifier') ?? '';
    const redirectUri = form.get('redirect_uri');
    const row = db().get<{ code_hash: string; grant_id: string; client_id: string; user_id: string; redirect_uri: string; code_challenge: string; scopes: string; resource: string; expires_at: number; used_at: number | null }>(
      'SELECT * FROM oauth_codes WHERE code_hash = ?',
      [sha256(code)],
    );
    if (!row || row.client_id !== client.client_id) throw new OAuthError('invalid_grant', 'The authorization code is invalid.');
    if (row.used_at) {
      // Code replay: revoke anything issued from it (OAuth 2.1 §4.1.3).
      db().run('UPDATE oauth_tokens SET revoked_at = ? WHERE code_hash = ? AND revoked_at IS NULL', [Date.now(), row.code_hash]);
      log.warn('oauth.code_reuse', { clientId: client.client_id });
      throw new OAuthError('invalid_grant', 'The authorization code was already used.');
    }
    db().run('UPDATE oauth_codes SET used_at = ? WHERE code_hash = ?', [Date.now(), row.code_hash]);
    if (row.expires_at < Date.now()) throw new OAuthError('invalid_grant', 'The authorization code has expired.');
    if (!redirectUri || redirectUri !== row.redirect_uri) throw new OAuthError('invalid_grant', 'redirect_uri does not match the authorization request.');
    if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier) || !safeEqual(pkceS256(verifier), row.code_challenge)) {
      throw new OAuthError('invalid_grant', 'PKCE verification failed.');
    }
    if (!grantActive(row.grant_id)) throw new OAuthError('invalid_grant', 'Access was disconnected.');
    return issueTokens({ grantId: row.grant_id, userId: row.user_id, clientId: client.client_id, scopes: row.scopes, resource: row.resource, codeHash: row.code_hash });
  }

  if (grantType === 'refresh_token') {
    const token = form.get('refresh_token') ?? '';
    const row = db().get<{ id: string; grant_id: string; user_id: string; client_id: string; scopes: string; resource: string; family_id: string; expires_at: number; used_at: number | null; revoked_at: number | null }>(
      "SELECT * FROM oauth_tokens WHERE token_hash = ? AND kind = 'refresh'",
      [sha256(token)],
    );
    if (!row || row.client_id !== client.client_id) throw new OAuthError('invalid_grant', 'The refresh token is invalid.');
    if (row.used_at || row.revoked_at) {
      // Rotation reuse detection: a refresh token presented twice revokes the whole family.
      revokeFamily(row.family_id);
      if (row.used_at && !row.revoked_at) log.warn('oauth.refresh_reuse', { clientId: client.client_id });
      throw new OAuthError('invalid_grant', 'The refresh token is no longer valid.');
    }
    if (row.expires_at < Date.now() || !grantActive(row.grant_id)) throw new OAuthError('invalid_grant', 'The refresh token has expired or access was disconnected.');
    const granted = parseScopes(row.scopes);
    const requested = form.get('scope') ? parseScopes(form.get('scope')) : granted;
    if (!requested.length || requested.some((s) => !granted.includes(s))) throw new OAuthError('invalid_scope', 'You can only keep or narrow the scopes you were granted.');
    db().run('UPDATE oauth_tokens SET used_at = ? WHERE id = ?', [Date.now(), row.id]);
    // Old access tokens of the family stop working once rotated.
    db().run("UPDATE oauth_tokens SET revoked_at = ? WHERE family_id = ? AND kind = 'access' AND revoked_at IS NULL", [Date.now(), row.family_id]);
    return issueTokens({ grantId: row.grant_id, userId: row.user_id, clientId: client.client_id, scopes: requested.join(' '), resource: row.resource, familyId: row.family_id });
  }

  throw new OAuthError('unsupported_grant_type', 'Supported grant types: authorization_code, refresh_token.');
}

/** RFC 7009 revocation. Always succeeds from the caller's point of view (no token probing). */
export async function revokeRequest(form: URLSearchParams, authorization: string | null) {
  const client = await authenticateClient(form, authorization);
  const token = form.get('token');
  if (!token) return;
  const row = db().get<{ family_id: string; client_id: string }>('SELECT family_id, client_id FROM oauth_tokens WHERE token_hash = ?', [sha256(token)]);
  if (row && row.client_id === client.client_id) revokeFamily(row.family_id);
}

// ───────────── Connected AI tools (grants) ─────────────

export function listGrants(userId: string) {
  return db()
    .all<{ id: string; client_id: string; scopes: string; created_at: number; updated_at: number; last_used_at: number | null; client_name: string | null; client_uri: string | null; registration_type: string | null }>(
      `SELECT g.id, g.client_id, g.scopes, g.created_at, g.updated_at, g.last_used_at, c.client_name, c.client_uri, c.registration_type
         FROM oauth_grants g LEFT JOIN oauth_clients c ON c.client_id = g.client_id
        WHERE g.user_id = ? AND g.revoked_at IS NULL ORDER BY COALESCE(g.last_used_at, g.created_at) DESC`,
      [userId],
    )
    .map((g) => ({
      id: g.id,
      clientName: g.client_name ?? 'AI tool',
      clientHost: g.client_uri ? new URL(g.client_uri).host : g.registration_type === 'metadata_document' ? safeHost(g.client_id) : null,
      scopes: parseScopes(g.scopes),
      connectedAt: g.created_at,
      lastUsedAt: g.last_used_at,
    }));
}

function safeHost(u: string) {
  try {
    return new URL(u).host;
  } catch {
    return null;
  }
}

/** One-tap disconnect: revokes the grant and every token issued under it. */
export function revokeGrant(userId: string, grantId: string) {
  const g = db().get<{ id: string }>('SELECT id FROM oauth_grants WHERE id = ? AND user_id = ? AND revoked_at IS NULL', [grantId, userId]);
  if (!g) throw notFound('Connection not found');
  const now = Date.now();
  db().tx(() => {
    db().run('UPDATE oauth_grants SET revoked_at = ? WHERE id = ?', [now, grantId]);
    db().run('UPDATE oauth_tokens SET revoked_at = ? WHERE grant_id = ? AND revoked_at IS NULL', [now, grantId]);
    db().run("INSERT INTO audit_log (id, user_id, actor_id, action, target_kind, target_id, at) VALUES (?, ?, ?, 'mcp.client_disconnected', 'oauth_grant', ?, ?)", [newId(), userId, userId, grantId, now]);
  });
}

/** Account closure / emergency: revoke every MCP and CLI credential for a user (used by CS-16 closure, APP02-F036). */
export function revokeAllDeveloperAccess(userId: string) {
  const now = Date.now();
  db().tx(() => {
    db().run('UPDATE oauth_grants SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [now, userId]);
    db().run('UPDATE oauth_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [now, userId]);
    db().run('UPDATE mcp_personal_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [now, userId]);
    db().run('UPDATE cli_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [now, userId]);
  });
}

// ───────────── Discovery metadata ─────────────

export function authorizationServerMetadata() {
  const iss = issuer();
  return {
    issuer: iss,
    authorization_endpoint: `${iss}/api/oauth/authorize`,
    token_endpoint: `${iss}/api/oauth/token`,
    registration_endpoint: `${iss}/api/oauth/register`,
    revocation_endpoint: `${iss}/api/oauth/revoke`,
    response_types_supported: ['code'],
    response_modes_supported: ['query'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: [...AUTH_METHODS],
    revocation_endpoint_auth_methods_supported: [...AUTH_METHODS],
    scopes_supported: ALL_SCOPES,
    authorization_response_iss_parameter_supported: true,
    client_id_metadata_document_supported: true,
    service_documentation: `${iss}/settings/developer`,
  };
}

export function protectedResourceMetadata() {
  return {
    resource: mcpResource(),
    authorization_servers: [issuer()],
    scopes_supported: DEFAULT_SCOPES,
    bearer_methods_supported: ['header'],
    resource_name: 'Nudge Notes (read-only)',
    resource_documentation: `${issuer()}/settings/developer`,
  };
}
