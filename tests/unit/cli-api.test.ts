import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/server/db';
import { makeMeeting, makeUser } from '../helpers/factories';
import { updateSettings } from '@/server/services/cs01-identity/settings';
import { createCliToken } from '@/server/services/cs11-knowledge/cli-auth';
import { parseTranscriptText } from '@/server/services/cs19-integrations/cli';
import { resolveDeeplink } from '@/server/services/cs19-integrations/deeplinks';
import { markdownToNotionBlocks, normaliseNotionPageId } from '@/server/services/cs19-integrations/exports';
import { GET as listMeetingsGET } from '@/app/api/cli/meetings/route';
import { POST as importPOST } from '@/app/api/cli/import/route';

const user = makeUser();
const meeting = makeMeeting(user.id, { title: 'CLI visible meeting' });
const full = createCliToken(user.id, { name: 'laptop', scopes: ['meetings:read', 'import:write'], expiresInDays: null }).token;
const readOnly = createCliToken(user.id, { name: 'read', scopes: ['meetings:read'], expiresInDays: null }).token;

const req = (url: string, token: string | null, init: { method?: string; body?: unknown } = {}) =>
  new NextRequest(`http://localhost:3002${url}`, {
    method: init.method ?? 'GET',
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
const ctx = { params: Promise.resolve({}) };

describe('[APP01-F076] CLI server API', () => {
  it('refuses every request while the CLI is turned off (default)', async () => {
    const res = await listMeetingsGET(req('/api/cli/meetings', full), ctx);
    expect(res.status).toBe(403);
    expect((await res.json()).error.code).toBe('cli_disabled');
  });

  it('works with a valid token once enabled, and rejects missing tokens and scopes', async () => {
    updateSettings(user.id, { cliEnabled: true });
    const ok = await listMeetingsGET(req('/api/cli/meetings?limit=5', full), ctx);
    expect(ok.status).toBe(200);
    expect((await ok.json()).items.map((m: { id: string }) => m.id)).toContain(meeting.id);
    expect((await listMeetingsGET(req('/api/cli/meetings', null), ctx)).status).toBe(401);
    expect((await listMeetingsGET(req('/api/cli/meetings', 'nn_cli_not-a-real-token-xxxxxxxx'), ctx)).status).toBe(401);
    const noScope = await importPOST(req('/api/cli/import', readOnly, { method: 'POST', body: { filename: 'a.txt', text: 'hi', confirmed: true } }), ctx);
    expect(noScope.status).toBe(403);
    expect((await noScope.json()).error.code).toBe('insufficient_scope');
  });

  it('imports a transcript file only with explicit confirmation', async () => {
    updateSettings(user.id, { cliEnabled: true });
    const vtt = 'WEBVTT\n\n00:00:01.000 --> 00:00:04.000\n<v Ana>Welcome everyone.\n\n00:00:04.500 --> 00:00:07.000\n<v Raj>Thanks, Ana.\n';
    const refused = await importPOST(req('/api/cli/import', full, { method: 'POST', body: { filename: 'standup.vtt', text: vtt } }), ctx);
    expect(refused.status).toBe(400);
    const res = await importPOST(req('/api/cli/import', full, { method: 'POST', body: { filename: 'standup.vtt', text: vtt, confirmed: true } }), ctx);
    expect(res.status).toBe(200);
    const out = await res.json();
    expect(out).toMatchObject({ segments: 2, speakers: 2, estimatedTimestamps: false });
    expect(db().get<{ source: string; title: string }>('SELECT source, title FROM meetings WHERE id = ?', [out.meetingId])).toEqual({ source: 'imported', title: 'standup' });
  });
});

describe('[APP01-F076] transcript file parsing', () => {
  it('parses SRT with speaker prefixes', () => {
    const srt = '1\n00:00:01,000 --> 00:00:02,500\nAna: Hello\n\n2\n00:00:03,000 --> 00:00:05,000\nRaj: Hi there\n';
    const r = parseTranscriptText('x.srt', srt);
    expect(r.estimated).toBe(false);
    expect(r.lines).toEqual([
      { speaker: 'Ana', startMs: 1000, endMs: 2500, text: 'Hello' },
      { speaker: 'Raj', startMs: 3000, endMs: 5000, text: 'Hi there' },
    ]);
  });
  it('labels timestamps as estimated for plain text', () => {
    const r = parseTranscriptText('notes.md', '# Standup\nAna: We shipped the beta.\nRaj: Great news.');
    expect(r.estimated).toBe(true);
    expect(r.lines[1]).toMatchObject({ speaker: 'Ana', text: 'We shipped the beta.' });
  });
});

describe('[APP01-F076] command-line tool safety', () => {
  const cli = path.resolve(__dirname, '../../cli/nudge.mjs');
  const run = (args: string[], extra: Record<string, string> = {}) => {
    const env: Record<string, string> = {
      PATH: process.env.PATH ?? '',
      APPDATA: path.join(process.env.DATA_DIR ?? '.', 'appdata'),
      XDG_CONFIG_HOME: path.join(process.env.DATA_DIR ?? '.', 'xdg'),
      ...extra,
    };
    return spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: env as unknown as NodeJS.ProcessEnv, timeout: 20_000 });
  };

  it('never accepts a token as an argument', () => {
    const r = run(['meetings', 'list', '--token', 'nn_cli_abcdefabcdefabcdef']);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/never accepted as command-line arguments/);
    expect(run(['meetings', 'list', 'nn_cli_abcdefabcdefabcdef']).status).toBe(2);
  });

  it('explains how to sign in when no token is configured', () => {
    const r = run(['meetings', 'list']);
    expect(r.status).toBe(3);
    expect(r.stderr).toMatch(/nudge auth login|NUDGE_TOKEN/);
  });

  it('asks for confirmation before importing (refuses without an interactive terminal)', () => {
    const txt = path.join(process.env.DATA_DIR ?? '.', 'import.txt');
    fs.writeFileSync(txt, 'Ana: hello');
    const r = run(['import', txt], { NUDGE_TOKEN: 'nn_cli_abcdefabcdefabcdef1234' });
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/confirmation/);
  });

  it('prints help and version', () => {
    expect(run(['--version']).stdout.trim()).toMatch(/^\d+\.\d+\.\d+$/);
    expect(run(['help']).stdout).toContain('nudge meetings list');
  });
});

describe('[APP01-F078.1] navigation deeplinks', () => {
  it('resolves web+nudge targets to in-app URLs only', () => {
    expect(resolveDeeplink('web+nudge:meeting/0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b')).toBe('/meetings/0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b');
    expect(resolveDeeplink(encodeURIComponent('web+nudge:record'))).toBe('/record');
    expect(resolveDeeplink('web+nudge:search?q=budget%20review')).toBe('/search?q=budget%20review');
    expect(resolveDeeplink('web+nudge:meeting/../../admin')).toBe('/meetings');
    expect(resolveDeeplink('web+nudge:delete/everything')).toBe('/home');
    expect(resolveDeeplink('https://evil.example.com')).toBe('/home');
    expect(resolveDeeplink(null)).toBe('/home');
  });
});

describe('[C-11] Notion export helpers', () => {
  it('converts Markdown into Notion blocks with the 2,000-character limit', () => {
    const blocks = markdownToNotionBlocks(`# Title\n\nSome **bold** text\nwrapped.\n\n- one\n- two\n1. first\n> quote\n---\n${'x'.repeat(4500)}`);
    expect(blocks.map((b) => b.type)).toEqual(['heading_1', 'paragraph', 'bulleted_list_item', 'bulleted_list_item', 'numbered_list_item', 'quote', 'divider', 'paragraph']);
    const para = blocks[1].paragraph as { rich_text: { text: { content: string } }[] };
    expect(para.rich_text[0].text.content).toBe('Some bold text wrapped.');
    const long = blocks.at(-1)!.paragraph as { rich_text: { text: { content: string } }[] };
    expect(long.rich_text.map((t) => t.text.content.length)).toEqual([2000, 2000, 500]);
  });
  it('accepts Notion page links or ids', () => {
    expect(normaliseNotionPageId('https://www.notion.so/acme/Meeting-notes-0123456789abcdef0123456789abcdef')).toBe('01234567-89ab-cdef-0123-456789abcdef');
    expect(normaliseNotionPageId('not a page')).toBeNull();
  });
});
