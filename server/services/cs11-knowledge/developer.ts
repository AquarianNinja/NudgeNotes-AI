import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { env } from '@/server/config/env';
import { getSettings, updateSettings } from '@/server/services/cs01-identity/settings';
import { MCP_SCOPES, DEFAULT_SCOPES, issuer, mcpResource, type McpScope } from './mcp/scopes';
import { issueSelfTestPrincipal, listPersonalTokens } from './mcp/credentials';
import { listGrants } from './mcp/oauth';
import { accessHistory, logAccess } from './mcp/access-log';
import { handleMcpHttp } from './mcp/handler';
import { CLI_SCOPES, listCliTokens } from './cli-auth';

/**
 * Developer tools (Settings → Developer tools): MCP (APP01-F077/F077.1) and CLI (APP01-F076).
 * Both are OFF by default; every switch change is audited (ids only).
 */
export function developerState(userId: string) {
  const s = getSettings(userId);
  const url = new URL(env().APP_URL);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  return {
    mcp: {
      enabled: s.mcpEnabled,
      calendarResource: s.mcpCalendarResource,
      serverUrl: mcpResource(),
      issuer: issuer(),
      reachability: local ? 'local_only' : url.protocol === 'https:' ? 'public_https' : 'insecure',
      scopes: MCP_SCOPES.map((x) => ({ ...x })),
      defaultScopes: DEFAULT_SCOPES,
      grants: listGrants(userId),
      tokens: listPersonalTokens(userId),
    },
    cli: { enabled: s.cliEnabled, scopes: CLI_SCOPES.map((x) => ({ ...x })), tokens: listCliTokens(userId) },
  };
}

export function updateDeveloperSettings(userId: string, patch: { mcpEnabled?: boolean; mcpCalendarResource?: boolean; cliEnabled?: boolean }) {
  const before = getSettings(userId);
  const next = updateSettings(userId, patch);
  const now = Date.now();
  for (const key of ['mcpEnabled', 'mcpCalendarResource', 'cliEnabled'] as const) {
    if (patch[key] !== undefined && before[key] !== next[key]) {
      db().run('INSERT INTO audit_log (id, user_id, actor_id, action, target_kind, target_id, data_json, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
        newId(),
        userId,
        userId,
        `developer.${key}`,
        'user',
        userId,
        JSON.stringify({ value: next[key] }),
        now,
      ]);
    }
  }
  return developerState(userId);
}

export interface TestStep {
  key: string;
  label: string;
  ok: boolean;
  detail: string;
}

async function call(userId: string, scopes: McpScope[], body: unknown) {
  const req = new Request(mcpResource(), {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify(body),
  });
  const res = await handleMcpHttp(req, { principal: issueSelfTestPrincipal(userId, scopes) });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  return { status: res.status, data: data as { result?: { serverInfo?: { name?: string }; tools?: unknown[]; content?: { text?: string }[] }; error?: { code?: string } } | null };
}

/** "Test connection": exercises the real MCP endpoint in-process with a temporary internal identity. */
export async function runConnectionTest(userId: string): Promise<{ ok: boolean; steps: TestStep[] }> {
  const s = getSettings(userId);
  const steps: TestStep[] = [];
  steps.push({
    key: 'enabled',
    label: 'AI agent connection is on',
    ok: s.mcpEnabled,
    detail: s.mcpEnabled ? 'Read-only access is allowed for tools you approve.' : 'Turn on “Allow AI tools to read my meetings” first.',
  });
  if (!s.mcpEnabled) {
    logAccess({ userId, credentialKind: 'self_test', credentialId: 'self-test', clientId: null }, 'test', 'disabled');
    return { ok: false, steps };
  }
  const scopes: McpScope[] = [...DEFAULT_SCOPES, ...(s.mcpCalendarResource ? (['calendar:read'] as McpScope[]) : [])];
  const init = await call(userId, scopes, {
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'nudge-connection-test', version: '1.0.0' } },
  });
  const initOk = init.status === 200 && init.data?.result?.serverInfo?.name === 'nudge-notes';
  steps.push({ key: 'server', label: 'Server responds', ok: initOk, detail: initOk ? 'The MCP endpoint answered the handshake.' : `The endpoint answered with status ${init.status}.` });
  const tools = await call(userId, scopes, { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  const n = tools.data?.result?.tools?.length ?? 0;
  steps.push({ key: 'tools', label: 'Read-only tools available', ok: n > 0, detail: `${n} tools are available with full read permission (raw audio is never exposed).` });
  const list = await call(userId, scopes, { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_meetings', arguments: { limit: 5 } } });
  const listOk = list.status === 200 && !!list.data?.result?.content?.length;
  steps.push({ key: 'data', label: 'Your meetings can be read', ok: listOk, detail: listOk ? 'Listing meetings works.' : 'Listing meetings failed.' });
  const url = new URL(env().APP_URL);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  steps.push({
    key: 'address',
    label: 'Reachable address',
    ok: !local && url.protocol === 'https:',
    detail: local
      ? 'This server runs on localhost: cloud tools (Claude, ChatGPT) cannot reach it. Local tools (Cursor, Gemini CLI) can, with a personal token.'
      : url.protocol === 'https:'
        ? `Cloud tools connect to ${mcpResource()}.`
        : 'The app address is not HTTPS. OAuth sign-in for remote tools requires HTTPS.',
  });
  const grants = listGrants(userId);
  const tokens = listPersonalTokens(userId).filter((t) => !t.revokedAt);
  steps.push({
    key: 'connected',
    label: 'Connected AI tools',
    ok: grants.length + tokens.length > 0,
    detail: grants.length + tokens.length ? `${grants.length} connected app(s), ${tokens.length} personal token(s).` : 'No AI tool is connected yet — follow a setup guide below.',
  });
  return { ok: steps.filter((x) => x.key !== 'address' && x.key !== 'connected').every((x) => x.ok), steps };
}

export { accessHistory };
