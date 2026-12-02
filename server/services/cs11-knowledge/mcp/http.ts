import 'server-only';
import { ApiError } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { OAuthError } from './oauth';

/** HTTP helpers for the OAuth endpoints (token/register/revoke/metadata): CORS for tool backends, no-store, RFC 6749 errors. */
export const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, MCP-Protocol-Version',
  'Access-Control-Max-Age': '600',
};

export function oauthJson(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', Pragma: 'no-cache', ...CORS, ...extra } });
}

export function preflight() {
  return new Response(null, { status: 204, headers: CORS });
}

export function oauthFailure(err: unknown) {
  if (err instanceof OAuthError) {
    return oauthJson({ error: err.error, error_description: err.description }, err.status, err.status === 401 ? { 'WWW-Authenticate': 'Basic realm="nudge-notes"' } : {});
  }
  if (err instanceof ApiError) return oauthJson({ error: err.status === 429 ? 'slow_down' : 'invalid_request', error_description: err.message }, err.status);
  log.errorOf('oauth.unhandled', err);
  return oauthJson({ error: 'server_error', error_description: 'Something went wrong.' }, 500);
}

/** Token/revocation bodies are form-encoded per RFC 6749; JSON is accepted for robustness. */
export async function readForm(req: Request): Promise<URLSearchParams> {
  const type = req.headers.get('content-type') ?? '';
  const text = (await req.text()).slice(0, 16_384);
  if (type.includes('application/json')) {
    try {
      const obj = JSON.parse(text) as Record<string, unknown>;
      const sp = new URLSearchParams();
      for (const [k, v] of Object.entries(obj)) if (typeof v === 'string') sp.set(k, v);
      return sp;
    } catch {
      throw new OAuthError('invalid_request', 'Malformed request body.');
    }
  }
  return new URLSearchParams(text);
}

export function clientIp(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'local';
}
