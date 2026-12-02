import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { makeMeeting, makeUser } from '../helpers/factories';
import { updateSettings, getSettings } from '@/server/services/cs01-identity/settings';
import { createVersion, ensureArtifact } from '@/server/services/cs02-core/versioning';
import { insertSegments } from '@/server/services/cs02-core/segments';
import { ensureSpeaker } from '@/server/services/cs02-core/speakers';
import { updateMeeting } from '@/server/services/cs02-core/meetings';
import { indexMeeting } from '@/server/services/cs11-knowledge/indexer';
import { handleMcpHttp } from '@/server/services/cs11-knowledge/mcp/handler';
import { createPersonalToken, revokePersonalToken } from '@/server/services/cs11-knowledge/mcp/credentials';
import {
  authorizationServerMetadata,
  decideAuthorization,
  pkceS256,
  protectedResourceMetadata,
  registerClient,
  resolveClient,
  revokeGrant,
  revokeRequest,
  startAuthorization,
  tokenRequest,
  listGrants,
} from '@/server/services/cs11-knowledge/mcp/oauth';
import { metadataDocumentUrl, isPublicAddress } from '@/server/services/cs11-knowledge/mcp/cimd';
import { accessHistory } from '@/server/services/cs11-knowledge/mcp/access-log';
import { createCliToken, requireCliUser, revokeCliToken, userFromCliToken } from '@/server/services/cs11-knowledge/cli-auth';
import { runConnectionTest } from '@/server/services/cs11-knowledge/developer';

const APP = 'http://localhost:3002';
const user = makeUser({ name: 'Mira Owner' });
const other = makeUser({ name: 'Other Person' });

const meeting = makeMeeting(user.id, { title: 'Roadmap review' });
const spk = ensureSpeaker(meeting.id, 'A');
db().run("UPDATE speakers SET display_label = 'Private Contact Name', label_visibility = 'owner_only', label_source = 'contact' WHERE id = ?", [spk.id]);
const art = ensureArtifact({ meetingId: meeting.id, ownerId: user.id, kind: 'transcript' });
const ver = createVersion({ artifactId: art.id, origin: 'engine', content: {}, createdBy: null });
insertSegments(ver.id, [{ segKey: 's1', channelId: null, speakerId: spk.id, startMs: 0, endMs: 2000, text: 'The heron launch moves to May' }]);
updateMeeting(meeting.id, { primary_transcript_version_id: ver.id });
indexMeeting(meeting.id);
const localOnly = makeMeeting(user.id, { title: 'Local only secret' });
db().run('UPDATE meetings SET local_only = 1 WHERE id = ?', [localOnly.id]);

let rpcId = 0;
function rpc(method: string, params: Record<string, unknown> = {}) {
  return { jsonrpc: '2.0', id: ++rpcId, method, params };
}

async function mcp(token: string | null, body: unknown, headers: Record<string, string> = {}) {
  const res = await handleMcpHttp(
    new Request(`${APP}/api/mcp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
      body: JSON.stringify(body),
    }),
  );
  const text = await res.text();
  let json: { result?: { tools?: { name: string }[]; resourceTemplates?: { uriTemplate: string }[]; resources?: { uri: string }[]; content?: { text: string }[]; isError?: boolean }; error?: { code: string } } | null = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, json };
}

const init = () => rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' } });

describe('[APP01-F077] MCP is OFF by default and requires a bearer token', () => {
  it('401 with resource_metadata discovery when no token is sent', async () => {
    const r = await mcp(null, init());
    expect(r.status).toBe(401);
    expect(r.headers.get('www-authenticate')).toContain(`resource_metadata="${APP}/.well-known/oauth-protected-resource/api/mcp"`);
  });

  it('403 mcp_disabled for a valid token while the setting is off (default)', async () => {
    expect(getSettings(user.id).mcpEnabled).toBe(false);
    const { token } = createPersonalToken(user.id, { name: 'Cursor', scopes: ['meetings:read'], expiresInDays: 30 });
    const r = await mcp(token, init());
    expect(r.status).toBe(403);
    expect((r.json as unknown as { error: { code: string } }).error.code).toBe('mcp_disabled');
    expect(accessHistory(user.id)[0].outcome).toBe('disabled');
  });

  it('401 for an unknown or malformed token; never accepts tokens in the query string', async () => {
    expect((await mcp('nn_mcp_nope', init())).status).toBe(401);
    const res = await handleMcpHttp(new Request(`${APP}/api/mcp?access_token=x`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(init()) }));
    expect(res.status).toBe(401);
  });
});

describe('[APP01-F077] granular scopes, read-only tools, no audio, Local Only never exposed', () => {
  it('lists only tools the token is allowed to use and has no audio tool or resource', async () => {
    updateSettings(user.id, { mcpEnabled: true });
    const { token } = createPersonalToken(user.id, { name: 'Limited', scopes: ['meetings:read'], expiresInDays: null });
    expect((await mcp(token, init())).status).toBe(200);
    const tools = (await mcp(token, rpc('tools/list'))).json!.result!.tools!.map((t) => t.name).sort();
    expect(tools).toEqual(['list_meetings', 'search_meetings']);
    const full = createPersonalToken(user.id, { name: 'Full', scopes: ['meetings:read', 'summary:read', 'notes:read', 'transcript:read', 'actions:read', 'calendar:read'], expiresInDays: null }).token;
    const all = (await mcp(full, rpc('tools/list'))).json!.result!.tools!.map((t) => t.name);
    expect(all.some((n) => /audio/i.test(n))).toBe(false);
    expect(all).not.toContain('list_upcoming_events'); // calendar resource is OFF by default
    const templates = (await mcp(full, rpc('resources/templates/list'))).json!.result!.resourceTemplates!.map((t) => t.uriTemplate);
    expect(templates.some((t) => /audio/i.test(t))).toBe(false);
    updateSettings(user.id, { mcpCalendarResource: true });
    expect((await mcp(full, rpc('tools/list'))).json!.result!.tools!.map((t) => t.name)).toContain('list_upcoming_events');
    updateSettings(user.id, { mcpCalendarResource: false });
  });

  it('answers 403 insufficient_scope with a scope challenge for a tool outside the grant', async () => {
    const { token } = createPersonalToken(user.id, { name: 'Search only', scopes: ['meetings:read'], expiresInDays: null });
    const r = await mcp(token, rpc('tools/call', { name: 'get_transcript', arguments: { meetingId: meeting.id } }));
    expect(r.status).toBe(403);
    const h = r.headers.get('www-authenticate')!;
    expect(h).toContain('error="insufficient_scope"');
    expect(h).toContain('scope="transcript:read"');
    const rr = await mcp(token, rpc('resources/read', { uri: `nudge://meetings/${meeting.id}/notes` }));
    expect(rr.status).toBe(403);
    expect(accessHistory(user.id).some((e) => e.outcome === 'insufficient_scope')).toBe(true);
  });

  it('reads data per request, hides contact-only names and never exposes Local Only meetings', async () => {
    const { token } = createPersonalToken(user.id, { name: 'Reader', scopes: ['meetings:read', 'transcript:read', 'summary:read'], expiresInDays: null });
    const list = await mcp(token, rpc('tools/call', { name: 'list_meetings', arguments: { limit: 50 } }));
    const meetings = JSON.parse(list.json!.result!.content![0].text) as { meetingId: string }[];
    expect(meetings.map((m) => m.meetingId)).toContain(meeting.id);
    expect(meetings.map((m) => m.meetingId)).not.toContain(localOnly.id);
    const lo = await mcp(token, rpc('tools/call', { name: 'get_meeting_summary', arguments: { meetingId: localOnly.id } }));
    expect(lo.json!.result!.isError).toBe(true);
    const tr = await mcp(token, rpc('tools/call', { name: 'get_transcript', arguments: { meetingId: meeting.id } }));
    const text = tr.json!.result!.content![0].text;
    expect(text).toContain('heron launch');
    expect(text).not.toContain('Private Contact Name');
    expect(text).toContain('Speaker 1');
    const search = await mcp(token, rpc('tools/call', { name: 'search_meetings', arguments: { query: 'heron' } }));
    expect(search.json!.result!.content![0].text).toContain(meeting.id);
    const theirs = createPersonalToken(other.id, { name: 'Other', scopes: ['meetings:read', 'summary:read'], expiresInDays: null }).token;
    updateSettings(other.id, { mcpEnabled: true });
    const idor = await mcp(theirs, rpc('tools/call', { name: 'get_meeting_summary', arguments: { meetingId: meeting.id } }));
    expect(idor.json!.result!.isError).toBe(true);
    const hist = accessHistory(user.id);
    expect(hist.some((e) => e.target === 'get_transcript' && e.meetingId === meeting.id && e.outcome === 'ok')).toBe(true);
    expect(JSON.stringify(hist)).not.toContain('heron');
  });

  it('rejects revoked personal tokens and foreign browser origins', async () => {
    const { token, view } = createPersonalToken(user.id, { name: 'Temp', scopes: ['meetings:read'], expiresInDays: null });
    expect((await mcp(token, init(), { origin: 'https://evil.example' })).status).toBe(403);
    expect((await mcp(token, init())).status).toBe(200);
    revokePersonalToken(user.id, view.id);
    expect((await mcp(token, init())).status).toBe(401);
  });

  it('"Test connection" exercises the endpoint end-to-end', async () => {
    const r = await runConnectionTest(user.id);
    expect(r.ok).toBe(true);
    expect(r.steps.find((s) => s.key === 'tools')!.ok).toBe(true);
  });
});

describe('[APP01-F077] OAuth 2.1 authorization server (PKCE S256, DCR, audience-bound tokens, rotation, revocation)', () => {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = pkceS256(verifier);
  const redirect = 'http://127.0.0.1:33418/callback';

  function authParams(clientId: string, extra: Record<string, string> = {}) {
    return new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirect,
      response_type: 'code',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state: 'xyz',
      resource: `${APP}/api/mcp`,
      scope: 'meetings:read transcript:read calendar:read',
      ...extra,
    });
  }

  async function authorize(clientId: string, u = user.id, scopes?: string[]) {
    const out = await startAuthorization(authParams(clientId));
    if (out.kind !== 'consent') throw new Error(`expected consent, got ${out.kind}`);
    const { redirectTo } = decideAuthorization(u, { requestId: out.requestId, approve: true, scopes, enableMcp: true });
    return new URL(redirectTo);
  }

  it('publishes discovery metadata with S256 only', () => {
    const as = authorizationServerMetadata();
    expect(as.issuer).toBe(APP);
    expect(as.code_challenge_methods_supported).toEqual(['S256']);
    expect(as.authorization_response_iss_parameter_supported).toBe(true);
    expect(protectedResourceMetadata()).toMatchObject({ resource: `${APP}/api/mcp`, authorization_servers: [APP] });
    expect(protectedResourceMetadata().scopes_supported).not.toContain('calendar:read');
  });

  it('dynamic client registration validates redirect URIs', () => {
    expect(() => registerClient({ redirect_uris: ['http://evil.example/cb'] })).toThrow();
    expect(() => registerClient({ redirect_uris: ['https://ok.example/cb#frag'] })).toThrow();
    const c = registerClient({ redirect_uris: ['http://127.0.0.1/callback'], client_name: 'Claude' });
    expect(c.client_id).toMatch(/^nnc_/);
    expect(c.token_endpoint_auth_method).toBe('none');
  });

  it('requires PKCE S256 and an exactly registered redirect URI', async () => {
    const { client_id } = registerClient({ redirect_uris: ['http://127.0.0.1/callback'], client_name: 'PKCE test' });
    const noPkce = await startAuthorization(authParams(client_id, { code_challenge: '' }));
    expect(noPkce.kind === 'redirect' && new URL(noPkce.url).searchParams.get('error')).toBe('invalid_request');
    const plain = await startAuthorization(authParams(client_id, { code_challenge_method: 'plain' }));
    expect(plain.kind === 'redirect' && new URL(plain.url).searchParams.get('error')).toBe('invalid_request');
    expect((await startAuthorization(authParams(client_id, { redirect_uri: 'https://attacker.example/cb' }))).kind).toBe('error_page');
    const target = await startAuthorization(authParams(client_id, { resource: 'https://other.example/mcp' }));
    expect(target.kind === 'redirect' && new URL(target.url).searchParams.get('error')).toBe('invalid_target');
    expect((await startAuthorization(authParams('nnc_unknown'))).kind).toBe('error_page');
  });

  it('consent can turn MCP on explicitly, narrows scopes and drops calendar while it is off', async () => {
    const u = makeUser({ name: 'Consent user' });
    const { client_id } = registerClient({ redirect_uris: ['http://127.0.0.1/callback'], client_name: 'Consent client' });
    const out = await startAuthorization(authParams(client_id));
    if (out.kind !== 'consent') throw new Error('expected consent');
    expect(() => decideAuthorization(u.id, { requestId: out.requestId, approve: true })).toThrow(/turn on/i);
    const again = await startAuthorization(authParams(client_id));
    if (again.kind !== 'consent') throw new Error('expected consent');
    const url = new URL(decideAuthorization(u.id, { requestId: again.requestId, approve: true, scopes: ['meetings:read', 'calendar:read'], enableMcp: true }).redirectTo);
    expect(url.searchParams.get('state')).toBe('xyz');
    expect(url.searchParams.get('iss')).toBe(APP);
    expect(getSettings(u.id).mcpEnabled).toBe(true);
    const tok = await tokenRequest(new URLSearchParams({ grant_type: 'authorization_code', code: url.searchParams.get('code')!, code_verifier: verifier, redirect_uri: redirect, client_id }), null);
    expect(tok.scope).toBe('meetings:read');
    const denied = await startAuthorization(authParams(client_id));
    if (denied.kind !== 'consent') throw new Error('expected consent');
    expect(new URL(decideAuthorization(u.id, { requestId: denied.requestId, approve: false }).redirectTo).searchParams.get('error')).toBe('access_denied');
  });

  it('verifies the PKCE verifier and makes codes single-use', async () => {
    const { client_id } = registerClient({ redirect_uris: [redirect], client_name: 'Verifier test' });
    const bad = await authorize(client_id);
    await expect(tokenRequest(new URLSearchParams({ grant_type: 'authorization_code', code: bad.searchParams.get('code')!, code_verifier: 'x'.repeat(43), redirect_uri: redirect, client_id }), null)).rejects.toMatchObject({ error: 'invalid_grant' });
    // A failed attempt burns the code.
    await expect(tokenRequest(new URLSearchParams({ grant_type: 'authorization_code', code: bad.searchParams.get('code')!, code_verifier: verifier, redirect_uri: redirect, client_id }), null)).rejects.toMatchObject({ error: 'invalid_grant' });
    const good = await authorize(client_id);
    const form = new URLSearchParams({ grant_type: 'authorization_code', code: good.searchParams.get('code')!, code_verifier: verifier, redirect_uri: redirect, client_id, resource: `${APP}/api/mcp` });
    const tok = await tokenRequest(form, null);
    expect(tok.access_token).toMatch(/^nna_/);
    expect(db().get('SELECT 1 FROM oauth_tokens WHERE token_hash = ?', [tok.access_token])).toBeUndefined(); // only hashes stored
    expect((await mcp(tok.access_token, init())).status).toBe(200);
    await expect(tokenRequest(form, null)).rejects.toMatchObject({ error: 'invalid_grant' });
    expect((await mcp(tok.access_token, init())).status).toBe(401); // code replay revoked tokens issued from it
  });

  it('binds tokens to this MCP server (audience) and rotates refresh tokens with reuse detection', async () => {
    const { client_id } = registerClient({ redirect_uris: [redirect], client_name: 'Rotation test' });
    const url = await authorize(client_id, user.id, ['meetings:read']);
    const tok = await tokenRequest(new URLSearchParams({ grant_type: 'authorization_code', code: url.searchParams.get('code')!, code_verifier: verifier, redirect_uri: redirect, client_id }), null);
    const t2 = await tokenRequest(new URLSearchParams({ grant_type: 'refresh_token', refresh_token: tok.refresh_token, client_id }), null);
    expect(t2.refresh_token).not.toBe(tok.refresh_token);
    expect((await mcp(tok.access_token, init())).status).toBe(401); // old access token retired on rotation
    expect((await mcp(t2.access_token, init())).status).toBe(200);
    await expect(tokenRequest(new URLSearchParams({ grant_type: 'refresh_token', refresh_token: tok.refresh_token, client_id }), null)).rejects.toMatchObject({ error: 'invalid_grant' });
    expect((await mcp(t2.access_token, init())).status).toBe(401); // reuse revoked the whole family
    await expect(tokenRequest(new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t2.refresh_token, client_id }), null)).rejects.toMatchObject({ error: 'invalid_grant' });

    const url2 = await authorize(client_id, user.id, ['meetings:read']);
    const t3 = await tokenRequest(new URLSearchParams({ grant_type: 'authorization_code', code: url2.searchParams.get('code')!, code_verifier: verifier, redirect_uri: redirect, client_id }), null);
    db().run("UPDATE oauth_tokens SET resource = 'https://other-server.example/mcp' WHERE token_hash = ?", [crypto.createHash('sha256').update(t3.access_token).digest('hex')]);
    expect((await mcp(t3.access_token, init())).status).toBe(401);
  });

  it('revokes tokens (RFC 7009) and disconnects a connected tool in one step', async () => {
    const { client_id } = registerClient({ redirect_uris: [redirect], client_name: 'Revoke test' });
    const url = await authorize(client_id, user.id, ['meetings:read']);
    const tok = await tokenRequest(new URLSearchParams({ grant_type: 'authorization_code', code: url.searchParams.get('code')!, code_verifier: verifier, redirect_uri: redirect, client_id }), null);
    await revokeRequest(new URLSearchParams({ token: tok.access_token, client_id }), null);
    expect((await mcp(tok.access_token, init())).status).toBe(401);

    const url2 = await authorize(client_id, user.id, ['meetings:read']);
    const tok2 = await tokenRequest(new URLSearchParams({ grant_type: 'authorization_code', code: url2.searchParams.get('code')!, code_verifier: verifier, redirect_uri: redirect, client_id }), null);
    expect((await mcp(tok2.access_token, init())).status).toBe(200);
    const grant = listGrants(user.id).find((g) => g.clientName === 'Revoke test')!;
    revokeGrant(user.id, grant.id);
    expect((await mcp(tok2.access_token, init())).status).toBe(401);
    await expect(tokenRequest(new URLSearchParams({ grant_type: 'refresh_token', refresh_token: tok2.refresh_token, client_id }), null)).rejects.toMatchObject({ error: 'invalid_grant' });
    expect(() => revokeGrant(other.id, grant.id)).toThrow(/not found/i);
  });

  it('confidential clients must authenticate at the token endpoint', async () => {
    const reg = registerClient({ redirect_uris: [redirect], client_name: 'Confidential', token_endpoint_auth_method: 'client_secret_post' });
    const url = await authorize(reg.client_id, user.id, ['meetings:read']);
    const base = { grant_type: 'authorization_code', code: url.searchParams.get('code')!, code_verifier: verifier, redirect_uri: redirect, client_id: reg.client_id };
    await expect(tokenRequest(new URLSearchParams({ ...base, client_secret: 'wrong' }), null)).rejects.toMatchObject({ error: 'invalid_client' });
    const url2 = await authorize(reg.client_id, user.id, ['meetings:read']);
    const ok = await tokenRequest(new URLSearchParams({ ...base, code: url2.searchParams.get('code')!, client_secret: reg.client_secret! }), null);
    expect(ok.access_token).toMatch(/^nna_/);
  });

  it('Client ID Metadata Documents: SSRF-safe URL rules and exact client_id match', async () => {
    expect(metadataDocumentUrl('http://tool.example/client.json')).toBeNull();
    expect(metadataDocumentUrl('https://localhost/client.json')).toBeNull();
    expect(metadataDocumentUrl('https://127.0.0.1/client.json')).toBeNull();
    expect(metadataDocumentUrl('https://tool.example/')).toBeNull();
    expect(metadataDocumentUrl('https://tool.example:8443/client.json')).toBeNull();
    expect(metadataDocumentUrl('https://tool.example/oauth/client.json')).not.toBeNull();
    expect(isPublicAddress('10.0.0.1')).toBe(false);
    expect(isPublicAddress('169.254.169.254')).toBe(false);
    expect(isPublicAddress('::ffff:192.168.1.1')).toBe(false);
    expect(isPublicAddress('93.184.216.34')).toBe(true);
    const id = 'https://tool.example/oauth/client.json';
    const c = await resolveClient(id, { fetchImpl: async () => ({ client_id: id, client_name: 'Doc Tool', redirect_uris: [redirect], token_endpoint_auth_method: 'none' }) });
    expect(c?.registration_type).toBe('metadata_document');
    const spoof = 'https://tool2.example/oauth/client.json';
    expect(await resolveClient(spoof, { fetchImpl: async () => ({ client_id: 'https://someone-else.example/c.json', client_name: 'x', redirect_uris: [redirect] }) })).toBeNull();
  });
});

describe('[APP01-F076] command-line tool tokens (OFF by default)', () => {
  it('no CLI operation is possible while the CLI is off; scoped, revocable tokens otherwise', () => {
    const u = makeUser({ name: 'CLI user' });
    const { token, view } = createCliToken(u.id, { name: 'Laptop', scopes: ['meetings:read'], expiresInDays: 90 });
    const req = (t: string) => new Request(`${APP}/api/cli/meetings`, { headers: { authorization: `Bearer ${t}` } });
    expect(getSettings(u.id).cliEnabled).toBe(false);
    expect(userFromCliToken(req(token))).toBeNull();
    expect(() => requireCliUser(req(token))).toThrow(/turned off/i);
    updateSettings(u.id, { cliEnabled: true });
    expect(userFromCliToken(req(token))?.user.id).toBe(u.id);
    expect(() => requireCliUser(req(token), 'actions:write')).toThrow(/does not allow/i);
    expect(db().get('SELECT 1 FROM cli_tokens WHERE token_hash = ?', [token])).toBeUndefined();
    revokeCliToken(u.id, view.id);
    expect(userFromCliToken(req(token))).toBeNull();
    expect(userFromCliToken(req('nn_mcp_wrong-kind'))).toBeNull();
  });
});
