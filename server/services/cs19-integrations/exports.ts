import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { log } from '@/server/lib/log';
import { ApiError } from '@/server/lib/http';
import { link } from '@/server/services/cs02-core/lineage';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { readUserKey } from '@/server/services/cs01-identity/vault';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { renderMeetingDocument, type DocPart } from '@/server/services/cs16-lifecycle/render';
import { ConnectionError, getConnection, hasScope, providerFetch } from '@/server/services/cs13-calendar/connections';
import { GOOGLE_SCOPES, providerConfigured } from '@/server/services/cs13-calendar/providers';

/**
 * C-11 document export destinations (R1): Notion (the user's own integration token, kept in the
 * vault as provider 'notion') and Google Docs (`drive.file` — only files this app creates).
 * Word = DOCX download from the export module. Content comes from renderMeetingDocument() (CS-16),
 * which already applies the "shared with others" rules (no contact-only names, no My Thoughts).
 */
export type ExportDestination = 'notion' | 'google_docs';
export const NOTION_VERSION = '2026-03-11';

type RichText = { type: 'text'; text: { content: string } };
export type NotionBlock = { object: 'block'; type: string; [k: string]: unknown };

function rich(text: string): RichText[] {
  const out: RichText[] = [];
  // Notion limits each text object to 2,000 characters.
  for (let i = 0; i < text.length; i += 2000) out.push({ type: 'text', text: { content: text.slice(i, i + 2000) } });
  return out.length ? out : [{ type: 'text', text: { content: '' } }];
}

const strip = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

/** Markdown (headings, bullets, numbered lists, quotes, paragraphs) → Notion blocks. */
export function markdownToNotionBlocks(md: string): NotionBlock[] {
  const blocks: NotionBlock[] = [];
  let para: string[] = [];
  const flush = () => {
    if (!para.length) return;
    const text = strip(para.join(' ').trim());
    if (text) blocks.push({ object: 'block', type: 'paragraph', paragraph: { rich_text: rich(text) } });
    para = [];
  };
  for (const raw of md.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flush();
      continue;
    }
    let m: RegExpExecArray | null;
    if ((m = /^(#{1,3})\s+(.*)$/.exec(line))) {
      flush();
      const type = `heading_${m[1].length}`;
      blocks.push({ object: 'block', type, [type]: { rich_text: rich(strip(m[2])) } });
    } else if ((m = /^\s*[-*+]\s+(?:\[[ xX]\]\s+)?(.*)$/.exec(line))) {
      flush();
      blocks.push({ object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: rich(strip(m[1])) } });
    } else if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(line))) {
      flush();
      blocks.push({ object: 'block', type: 'numbered_list_item', numbered_list_item: { rich_text: rich(strip(m[1])) } });
    } else if ((m = /^>\s?(.*)$/.exec(line))) {
      flush();
      blocks.push({ object: 'block', type: 'quote', quote: { rich_text: rich(strip(m[1])) } });
    } else if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      flush();
      blocks.push({ object: 'block', type: 'divider', divider: {} });
    } else {
      para.push(line.trim());
    }
  }
  flush();
  return blocks;
}

/** Notion page ids may be pasted as URLs or with/without dashes. */
export function normaliseNotionPageId(input: string): string | null {
  const m = /([0-9a-f]{32})(?:[?#].*)?$/i.exec(input.replace(/-/g, '').trim());
  if (!m) return null;
  const h = m[1].toLowerCase();
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function destinationStatus(userId: string) {
  const g = getConnection(userId, 'google');
  return {
    notion: { connected: !!readUserKey(userId, 'notion'), parentPageId: getSettings(userId).notionParentPageId },
    google_docs: {
      operatorConfigured: providerConfigured('google'),
      connected: !!g && g.status === 'connected' && hasScope(g, GOOGLE_SCOPES.docs),
      status: g?.status ?? null,
    },
  };
}

async function notionCall(token: string, method: string, path: string, body?: unknown) {
  return fetch(`https://api.notion.com/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
}

export async function testNotionToken(token: string): Promise<boolean> {
  try {
    const res = await notionCall(token, 'GET', '/users/me');
    return res.ok;
  } catch {
    return false;
  }
}

async function toNotion(userId: string, title: string, markdown: string) {
  const token = readUserKey(userId, 'notion');
  if (!token) throw new ApiError(409, 'notion_not_connected', 'Add your Notion integration token in Settings → Calendar & integrations.');
  const parent = getSettings(userId).notionParentPageId;
  if (!parent) throw new ApiError(409, 'notion_parent_required', 'Choose the Notion page that exports go under (and share it with your integration).');
  const blocks = markdownToNotionBlocks(markdown);
  let res: Response;
  try {
    res = await notionCall(token, 'POST', '/pages', { parent: { page_id: parent }, properties: { title: { title: rich(title.slice(0, 2000)) } }, children: blocks.slice(0, 100) });
  } catch {
    throw new ApiError(502, 'notion_unreachable', 'Notion could not be reached. Try again.');
  }
  if (res.status === 401) throw new ApiError(409, 'notion_token_invalid', 'Notion rejected the integration token. Replace it in Settings.');
  if (res.status === 404 || res.status === 403) throw new ApiError(409, 'notion_parent_not_shared', 'Notion could not find the parent page. Share it with your integration (••• → Connections).');
  if (!res.ok) throw new ApiError(502, 'notion_error', `Notion returned an error (${res.status}).`);
  const page = (await res.json()) as { id: string; url?: string };
  for (let i = 100; i < blocks.length; i += 100) {
    const more = await notionCall(token, 'PATCH', `/blocks/${page.id}/children`, { children: blocks.slice(i, i + 100) });
    if (!more.ok) throw new ApiError(502, 'notion_partial', 'Notion accepted the page but not all of its content. Open it to check, then try again.');
  }
  return { id: page.id, url: page.url ?? null };
}

async function toGoogleDocs(userId: string, title: string, html: Buffer) {
  const conn = getConnection(userId, 'google');
  if (!conn || !hasScope(conn, GOOGLE_SCOPES.docs)) {
    throw new ApiError(409, 'google_docs_not_connected', 'Connect Google Docs first (access to files this app creates only).', {
      connectUrl: '/api/integrations/oauth/google/start?purpose=docs&returnTo=/settings/calendar',
    });
  }
  const boundary = `nudge${newId().replace(/-/g, '')}`;
  const meta = JSON.stringify({ name: title.slice(0, 250), mimeType: 'application/vnd.google-apps.document' });
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n`),
    html,
    Buffer.from(`\r\n--${boundary}--`),
  ]);
  let res: Response;
  try {
    res = await providerFetch(conn, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body,
    });
  } catch (err) {
    if (err instanceof ConnectionError) {
      throw new ApiError(409, err.kind === 'blocked' ? 'google_blocked' : 'google_disconnected', err.kind === 'blocked' ? "Blocked by your organisation's policy." : 'Google disconnected. Reconnect to continue.');
    }
    throw new ApiError(502, 'google_unreachable', 'Google Drive could not be reached. Try again.');
  }
  if (!res.ok) throw new ApiError(502, 'google_docs_error', `Google Docs returned an error (${res.status}).`);
  const data = (await res.json()) as { id: string; webViewLink?: string };
  return { id: data.id, url: data.webViewLink ?? `https://docs.google.com/document/d/${data.id}/edit` };
}

export async function exportMeeting(userId: string, meetingId: string, destination: ExportDestination, parts: DocPart[]) {
  getOwnedMeeting(meetingId, userId);
  let doc: Awaited<ReturnType<typeof renderMeetingDocument>>;
  try {
    doc = await renderMeetingDocument(userId, meetingId, { format: destination === 'google_docs' ? 'html' : 'md', parts });
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if ((err as Error).message === 'render_not_implemented') throw new ApiError(503, 'export_unavailable', 'Document rendering is not available yet.');
    log.errorOf('integration.render_failed', err, { meetingId });
    throw new ApiError(500, 'render_failed', 'The document could not be prepared for export.');
  }
  const id = newId();
  try {
    const out = destination === 'notion' ? await toNotion(userId, doc.title, doc.markdown) : await toGoogleDocs(userId, doc.title, doc.buffer);
    db().run(
      "INSERT INTO integration_exports (id, user_id, meeting_id, destination, status, external_id, external_url, created_at) VALUES (?, ?, ?, ?, 'completed', ?, ?, ?)",
      [id, userId, meetingId, destination, out.id, out.url, Date.now()],
    );
    link({ kind: 'meeting', id: meetingId }, { kind: 'export', id }, 'export');
    log.info('integration.exported', { meetingId, destination });
    return { id, url: out.url };
  } catch (err) {
    db().run("INSERT INTO integration_exports (id, user_id, meeting_id, destination, status, error_code, created_at) VALUES (?, ?, ?, ?, 'failed', ?, ?)", [
      id,
      userId,
      meetingId,
      destination,
      err instanceof ApiError ? err.code : 'unexpected',
      Date.now(),
    ]);
    throw err;
  }
}

export function listExports(userId: string, meetingId: string) {
  return db().all<{ id: string; destination: string; status: string; external_url: string | null; error_code: string | null; created_at: number }>(
    'SELECT id, destination, status, external_url, error_code, created_at FROM integration_exports WHERE user_id = ? AND meeting_id = ? ORDER BY created_at DESC LIMIT 20',
    [userId, meetingId],
  );
}
