import 'server-only';
import crypto from 'node:crypto';
import { env } from '@/server/config/env';

/**
 * OAuth providers for calendars (APP07-F017), calendar write (APP07-F052, APP10-F003 — requested
 * only when first enabled: incremental consent, OQ-27), Google Docs export (C-11, `drive.file`
 * = only files this app creates) and Zoom meeting links (APP10-F003).
 * Operator client ids come from the environment; without them the UI says "Not configured by operator".
 */
export type OAuthProvider = 'google' | 'microsoft' | 'zoom';
export type ConnectPurpose = 'calendar' | 'calendar_write' | 'docs' | 'zoom';

export const PROVIDER_LABEL: Record<OAuthProvider, string> = { google: 'Google', microsoft: 'Microsoft 365 / Outlook', zoom: 'Zoom' };

export const GOOGLE_SCOPES = {
  identity: ['openid', 'email'],
  calendarRead: 'https://www.googleapis.com/auth/calendar.events.readonly',
  calendarWrite: 'https://www.googleapis.com/auth/calendar.events',
  docs: 'https://www.googleapis.com/auth/drive.file',
} as const;

export const MICROSOFT_SCOPES = {
  identity: ['openid', 'email', 'offline_access', 'User.Read'],
  calendarRead: 'Calendars.Read',
  calendarWrite: 'Calendars.ReadWrite',
} as const;

/** What each purpose asks for, and the plain-language "what it can access" copy. */
export function scopesFor(provider: OAuthProvider, purpose: ConnectPurpose): string[] {
  if (provider === 'google') {
    const base = [...GOOGLE_SCOPES.identity];
    if (purpose === 'calendar') return [...base, GOOGLE_SCOPES.calendarRead];
    if (purpose === 'calendar_write') return [...base, GOOGLE_SCOPES.calendarRead, GOOGLE_SCOPES.calendarWrite];
    if (purpose === 'docs') return [...base, GOOGLE_SCOPES.docs];
    return base;
  }
  if (provider === 'microsoft') {
    const base = [...MICROSOFT_SCOPES.identity];
    if (purpose === 'calendar_write') return [...base, MICROSOFT_SCOPES.calendarWrite];
    return [...base, MICROSOFT_SCOPES.calendarRead];
  }
  // Zoom uses the scopes configured on the operator's Zoom app (meeting:write:meeting).
  return [];
}

export function purposeAllowed(provider: OAuthProvider, purpose: ConnectPurpose) {
  if (provider === 'zoom') return purpose === 'zoom';
  if (provider === 'microsoft') return purpose === 'calendar' || purpose === 'calendar_write';
  return purpose !== 'zoom';
}

export function providerConfigured(provider: OAuthProvider): boolean {
  const e = env();
  if (provider === 'google') return !!(e.GOOGLE_OAUTH_CLIENT_ID && e.GOOGLE_OAUTH_CLIENT_SECRET);
  if (provider === 'microsoft') return !!(e.MICROSOFT_OAUTH_CLIENT_ID && e.MICROSOFT_OAUTH_CLIENT_SECRET);
  return !!(e.ZOOM_OAUTH_CLIENT_ID && e.ZOOM_OAUTH_CLIENT_SECRET);
}

export function redirectUri(provider: OAuthProvider) {
  return `${env().APP_URL.replace(/\/$/, '')}/api/integrations/oauth/${provider}/callback`;
}

function creds(provider: OAuthProvider) {
  const e = env();
  if (provider === 'google') return { id: e.GOOGLE_OAUTH_CLIENT_ID!, secret: e.GOOGLE_OAUTH_CLIENT_SECRET! };
  if (provider === 'microsoft') return { id: e.MICROSOFT_OAUTH_CLIENT_ID!, secret: e.MICROSOFT_OAUTH_CLIENT_SECRET! };
  return { id: e.ZOOM_OAUTH_CLIENT_ID!, secret: e.ZOOM_OAUTH_CLIENT_SECRET! };
}

export const ENDPOINTS = {
  google: { auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', revoke: 'https://oauth2.googleapis.com/revoke' },
  microsoft: { auth: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize', token: 'https://login.microsoftonline.com/common/oauth2/v2.0/token', revoke: null },
  zoom: { auth: 'https://zoom.us/oauth/authorize', token: 'https://zoom.us/oauth/token', revoke: 'https://zoom.us/oauth/revoke' },
} as const;

export function pkcePair() {
  const verifier = crypto.randomBytes(48).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}

export function authorizationUrl(provider: OAuthProvider, input: { scopes: string[]; state: string; codeChallenge: string; loginHint?: string | null }) {
  const c = creds(provider);
  const u = new URL(ENDPOINTS[provider].auth);
  u.searchParams.set('client_id', c.id);
  u.searchParams.set('redirect_uri', redirectUri(provider));
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('state', input.state);
  u.searchParams.set('code_challenge', input.codeChallenge);
  u.searchParams.set('code_challenge_method', 'S256');
  if (input.scopes.length) u.searchParams.set('scope', input.scopes.join(' '));
  if (provider === 'google') {
    u.searchParams.set('access_type', 'offline');
    // Incremental authorization: previously granted scopes stay granted.
    u.searchParams.set('include_granted_scopes', 'true');
    u.searchParams.set('prompt', 'consent');
  }
  if (provider === 'microsoft') {
    u.searchParams.set('response_mode', 'query');
    u.searchParams.set('prompt', 'select_account');
  }
  if (input.loginHint && provider !== 'zoom') u.searchParams.set('login_hint', input.loginHint);
  return u.toString();
}

export interface TokenSet {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  id_token?: string;
}

export class OAuthError extends Error {
  constructor(
    public code: string,
    public kind: 'expired' | 'blocked' | 'error',
    public status?: number,
  ) {
    super(code);
  }
}

/** Organisation policy signals (APP02-F011 "Blocked by your organisation's policy"). */
export function classifyOAuthError(err: string | null | undefined, description?: string | null): 'blocked' | 'expired' | 'error' {
  const text = `${err ?? ''} ${description ?? ''}`;
  if (/admin_policy_enforced|org_internal|AADSTS65001|AADSTS90094|AADSTS90099|AADSTS53003|AADSTS50105|AADSTS65004|admin consent|need admin approval|conditional access/i.test(text)) return 'blocked';
  if (/invalid_grant|AADSTS700082|AADSTS50173|AADSTS70008|interaction_required|consent_required|token has been expired or revoked/i.test(text)) return 'expired';
  return 'error';
}

async function tokenRequest(provider: OAuthProvider, params: Record<string, string>): Promise<TokenSet> {
  const c = creds(provider);
  const body = new URLSearchParams(params);
  const headers: Record<string, string> = { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' };
  if (provider === 'zoom') {
    headers.Authorization = `Basic ${Buffer.from(`${c.id}:${c.secret}`).toString('base64')}`;
  } else {
    body.set('client_id', c.id);
    body.set('client_secret', c.secret);
  }
  let res: Response;
  try {
    res = await fetch(ENDPOINTS[provider].token, { method: 'POST', headers, body });
  } catch {
    throw new OAuthError('network_error', 'error');
  }
  const data = (await res.json().catch(() => ({}))) as TokenSet & { error?: string; error_description?: string; reason?: string };
  if (!res.ok || !data.access_token) {
    const kind = classifyOAuthError(data.error ?? data.reason, data.error_description);
    throw new OAuthError(data.error ?? `http_${res.status}`, kind, res.status);
  }
  return data;
}

export function exchangeCode(provider: OAuthProvider, code: string, codeVerifier: string, scopes: string[]) {
  const params: Record<string, string> = { grant_type: 'authorization_code', code, redirect_uri: redirectUri(provider), code_verifier: codeVerifier };
  if (provider === 'microsoft' && scopes.length) params.scope = scopes.join(' ');
  return tokenRequest(provider, params);
}

export function refreshTokens(provider: OAuthProvider, refreshToken: string, scopes: string[]) {
  const params: Record<string, string> = { grant_type: 'refresh_token', refresh_token: refreshToken };
  if (provider === 'microsoft' && scopes.length) params.scope = scopes.join(' ');
  return tokenRequest(provider, params);
}

export async function revokeToken(provider: OAuthProvider, token: string) {
  const url = ENDPOINTS[provider].revoke;
  if (!url) return;
  try {
    if (provider === 'zoom') {
      const c = creds(provider);
      await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Basic ${Buffer.from(`${c.id}:${c.secret}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ token }),
      });
    } else {
      await fetch(`${url}?token=${encodeURIComponent(token)}`, { method: 'POST' });
    }
  } catch {
    /* best effort — the local copy is deleted regardless */
  }
}

/** Account email from the id_token we just received over TLS from the token endpoint (label only). */
export function accountFromIdToken(idToken: string | undefined): string | null {
  if (!idToken) return null;
  try {
    const payload = JSON.parse(Buffer.from(idToken.split('.')[1], 'base64url').toString('utf8')) as { email?: string; preferred_username?: string };
    return payload.email ?? payload.preferred_username ?? null;
  } catch {
    return null;
  }
}
