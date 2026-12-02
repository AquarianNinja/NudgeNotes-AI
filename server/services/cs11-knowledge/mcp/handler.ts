import 'server-only';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { env } from '@/server/config/env';
import { log } from '@/server/lib/log';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { authenticateBearer, type McpPrincipal } from './credentials';
import { logAccess } from './access-log';
import { DEFAULT_SCOPES, protectedResourceMetadataUrl, type McpScope } from './scopes';
import { buildMcpServer, resourceScope, TOOL_SCOPES } from './server';

/**
 * Streamable HTTP endpoint for MCP (APP01-F077), stateless: every request carries its own bearer
 * token and is authenticated, permission-checked and logged on its own.
 *  - no/invalid token      → 401 + WWW-Authenticate (resource_metadata, scope) for OAuth discovery
 *  - MCP switched off      → 403 mcp_disabled (OFF by default)
 *  - missing scope         → 403 insufficient_scope challenge listing every scope the call needs
 *  - foreign Origin header → 403 (DNS-rebinding protection)
 * Tokens are never accepted from the query string and never forwarded anywhere (no passthrough).
 */
const MAX_BODY = 1024 * 1024;

type G = { __nudgeMcpRate?: Map<string, { n: number; reset: number }> };
const g = globalThis as unknown as G;
const buckets = (g.__nudgeMcpRate ??= new Map());

function rateLimited(key: string, max = 120, windowMs = 60_000) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    return false;
  }
  b.n++;
  return b.n > max;
}

function challenge(params: Record<string, string>) {
  return `Bearer ${Object.entries(params)
    .map(([k, v]) => `${k}="${v.replace(/["\\]/g, '')}"`)
    .join(', ')}`;
}

function jsonError(status: number, code: string, message: string, headers: Record<string, string> = {}) {
  return Response.json({ error: { code, message } }, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

function unauthorized(invalid: boolean) {
  return jsonError(401, invalid ? 'invalid_token' : 'unauthenticated', invalid ? 'The access token is invalid, expired or revoked.' : 'Connect this AI tool to Nudge Notes first.', {
    'WWW-Authenticate': challenge({
      ...(invalid ? { error: 'invalid_token' } : {}),
      resource_metadata: protectedResourceMetadataUrl(),
      scope: DEFAULT_SCOPES.join(' '),
    }),
  });
}

function originAllowed(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) return true; // non-browser MCP clients send no Origin
  try {
    const o = new URL(origin).host;
    return o === new URL(env().APP_URL).host;
  } catch {
    return false;
  }
}

function requiredScopes(body: unknown, p: McpPrincipal): McpScope[] {
  const messages = Array.isArray(body) ? body : [body];
  const missing = new Set<McpScope>();
  for (const msg of messages) {
    if (!msg || typeof msg !== 'object') continue;
    const m = msg as { method?: unknown; params?: { name?: unknown; uri?: unknown } };
    let need: McpScope | null = null;
    if (m.method === 'tools/call') need = TOOL_SCOPES[String(m.params?.name ?? '')] ?? null;
    if (m.method === 'resources/read') need = resourceScope(String(m.params?.uri ?? ''));
    if (need && !p.scopes.has(need)) missing.add(need);
  }
  return [...missing];
}

/** Handle one MCP HTTP request. `principal` is only passed by the in-process connection test. */
export async function handleMcpHttp(req: Request, opts: { principal?: McpPrincipal } = {}): Promise<Response> {
  if (!originAllowed(req)) return jsonError(403, 'bad_origin', 'Requests from this web origin are not allowed.');

  let p = opts.principal ?? null;
  if (!p) {
    const auth = req.headers.get('authorization');
    if (!auth?.startsWith('Bearer ')) return unauthorized(false);
    p = authenticateBearer(auth.slice(7).trim());
    if (!p) return unauthorized(true);
  }

  const settings = getSettings(p.userId);
  // APP01-F077: OFF by default; when off, no MCP operation is possible.
  if (!settings.mcpEnabled) {
    logAccess(p, req.method.toUpperCase(), 'disabled');
    return jsonError(403, 'mcp_disabled', 'AI agent connection is turned off. Turn it on in Nudge Notes → Settings → Developer tools.');
  }
  if (rateLimited(`${p.credentialKind}:${p.credentialId}`)) {
    logAccess(p, req.method.toUpperCase(), 'rate_limited');
    return jsonError(429, 'rate_limited', 'Too many requests. Slow down and try again shortly.', { 'Retry-After': '30' });
  }

  const method = req.method.toUpperCase();
  if (method !== 'POST') {
    // Stateless server: no standalone SSE stream and no sessions to delete.
    return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  }

  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > MAX_BODY) return jsonError(413, 'too_large', 'Request body is too large.');
  const text = await req.text();
  if (text.length > MAX_BODY) return jsonError(413, 'too_large', 'Request body is too large.');
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ jsonrpc: '2.0', error: { code: -32700, message: 'Parse error' }, id: null }, { status: 400 });
  }

  const missing = requiredScopes(body, p);
  if (missing.length) {
    logAccess(p, 'tools/call', 'insufficient_scope', { target: missing.join(' ') });
    return jsonError(403, 'insufficient_scope', `This connection needs permission: ${missing.join(', ')}.`, {
      'WWW-Authenticate': challenge({
        error: 'insufficient_scope',
        scope: missing.join(' '),
        resource_metadata: protectedResourceMetadataUrl(),
        error_description: 'Additional read permission required',
      }),
    });
  }
  const msgs = Array.isArray(body) ? body : [body];
  if (msgs.some((m) => (m as { method?: string })?.method === 'initialize')) logAccess(p, 'initialize', 'ok');

  const server = buildMcpServer(p, settings);
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  try {
    await server.connect(transport);
    const res = await transport.handleRequest(req, {
      parsedBody: body,
      authInfo: { token: 'redacted', clientId: p.clientId ?? p.credentialId, scopes: [...p.scopes], expiresAt: p.expiresAt ? Math.floor(p.expiresAt / 1000) : undefined },
    });
    const headers = new Headers(res.headers);
    headers.set('Cache-Control', 'no-store');
    const payload = res.body ? await res.text() : null;
    return new Response(payload, { status: res.status, headers });
  } catch (err) {
    log.errorOf('mcp.request_failed', err, { userId: p.userId });
    return Response.json({ jsonrpc: '2.0', error: { code: -32603, message: 'Internal error' }, id: null }, { status: 500 });
  } finally {
    await transport.close().catch(() => {});
    await server.close().catch(() => {});
  }
}
