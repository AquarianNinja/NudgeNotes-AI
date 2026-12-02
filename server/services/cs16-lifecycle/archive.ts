import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/server/db';
import { dataDir } from '@/server/config/env';
import { newId } from '@/server/lib/ids';
import { ApiError, notFound } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import type { NotesContent } from '@/lib/contracts';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { absolutePath, extFor, type MediaAssetRow } from '@/server/services/cs03-storage/media-store';
import type { MeetingRow } from '@/server/services/cs02-core/meetings';
import { getVersion, versionContent } from '@/server/services/cs02-core/versioning';
import { ownerColumn, SHARE_TABLE_RE, userTables } from './defensive';
import { loadTranscript, meetingInfo, speakerLabeller } from './content';
import { buildMarkdown, notesMarkdown } from './formats/markdown';
import { transcriptJson, transcriptSrt } from './formats/transcript';
import { markdownToBlocks } from './formats/blocks';
import { blocksToPdf } from './formats/pdf';
import { htmlDocument } from './formats/html';
import { safeName, writeZip, type ZipEntry } from './zip';
import { audit } from './audit';
import { AI_CHAT_TABLE_RE, VOICE_TABLE_RE } from './inventory';

/**
 * Full account data archive (APP01-F023.3): ZIP with START-HERE.html, Archive-Manifest.json,
 * Export-Report.pdf and folders 01–13. Owner's own content only. Folder 06 (My Thoughts, Personal
 * Summaries) is included BY DEFAULT — scoped exception for the owner's own archive. Voice profiles
 * are listed with consent records only: embeddings/fingerprints are never exported. Built by the
 * `archive.build` job with progress; offered before account closure (APP02-F036) and any time.
 * Other modules' tables are read defensively: when a store does not exist yet, the manifest says so.
 */
export const ARCHIVE_JOB = 'archive.build';
/** Placeholder retention for ready archives (open question — see docs/open-questions/lifecycle.md). */
export const ARCHIVE_RETENTION_DAYS = 7;

export const ARCHIVE_FOLDERS = [
  { key: '01', dir: '01-Account', title: 'Account' },
  { key: '02', dir: '02-Recordings', title: 'Recordings' },
  { key: '03', dir: '03-Transcripts', title: 'Transcripts' },
  { key: '04', dir: '04-Notes', title: 'Notes' },
  { key: '05', dir: '05-MindNotes', title: 'MindNotes' },
  { key: '06', dir: '06-Office-Diary', title: 'Office Diary (My Thoughts, Personal Summaries)' },
  { key: '07', dir: '07-Action-Center', title: 'Action Center' },
  { key: '08', dir: '08-AI-Chats', title: 'AI chats' },
  { key: '09', dir: '09-Dictionary-and-Templates', title: 'Dictionary and templates' },
  { key: '10', dir: '10-Bot-and-Calendar', title: 'Bot and calendar' },
  { key: '11', dir: '11-Sharing', title: 'Sharing' },
  { key: '12', dir: '12-Usage-and-Billing', title: 'Usage and billing' },
  { key: '13', dir: '13-Consent-and-Privacy', title: 'Consent and privacy' },
] as const;

/** Columns never exported: secrets, token hashes and biometric material. */
const SECRET_COL = /(token|secret|hash|cipher|^iv$|_iv$|^tag$|_tag$|password|embedding|fingerprint|vector|centroid|voiceprint|keys_json|credential|^endpoint$|api_key|refresh|access_key)/i;

type FolderKey = (typeof ARCHIVE_FOLDERS)[number]['key'];
interface FolderReport {
  files: number;
  notes: string[];
}

export interface ArchiveRow {
  id: string;
  owner_id: string;
  status: 'queued' | 'building' | 'ready' | 'failed' | 'expired';
  job_id: string | null;
  include_private: number;
  path: string | null;
  bytes: number | null;
  manifest_json: string | null;
  error_code: string | null;
  created_at: number;
  completed_at: number | null;
  expires_at: number | null;
}

export function archivesDir(userId: string) {
  const d = path.join(dataDir(), 'archives', userId);
  fs.mkdirSync(d, { recursive: true });
  return d;
}

export function requestArchive(userId: string, opts: { includePrivate?: boolean } = {}) {
  const busy = db().get<ArchiveRow>("SELECT * FROM account_archives WHERE owner_id = ? AND status IN ('queued','building')", [userId]);
  if (busy) return busy;
  const id = newId();
  db().run('INSERT INTO account_archives (id, owner_id, status, include_private, created_at) VALUES (?, ?, ?, ?, ?)', [id, userId, 'queued', opts.includePrivate === false ? 0 : 1, Date.now()]);
  const job = enqueue({ kind: ARCHIVE_JOB, userId, lane: 'maintenance', priorityBoost: 20, payload: { archiveId: id }, idempotencyKey: `archive:${id}`, maxAttempts: 3 });
  db().run('UPDATE account_archives SET job_id = ? WHERE id = ?', [job.id, id]);
  audit({ userId, action: 'archive.requested', targetKind: 'archive', targetId: id, data: { includePrivate: opts.includePrivate !== false } });
  return getArchive(id)!;
}

export function getArchive(id: string) {
  return db().get<ArchiveRow>('SELECT * FROM account_archives WHERE id = ?', [id]);
}

export function archiveView(a: ArchiveRow) {
  const job = a.job_id ? db().get<{ status: string; progress: number | null; stage: string | null; last_error_hint: string | null }>('SELECT status, progress, stage, last_error_hint FROM jobs WHERE id = ?', [a.job_id]) : null;
  const manifest = a.manifest_json ? (JSON.parse(a.manifest_json) as { folders: { folder: string; files: number }[]; meetings: number; skipped: number }) : null;
  return {
    id: a.id,
    status: a.status,
    includePrivate: !!a.include_private,
    bytes: a.bytes,
    createdAt: a.created_at,
    completedAt: a.completed_at,
    expiresAt: a.expires_at,
    manifest,
    job: job ? { status: job.status, progress: job.progress, stage: job.stage, hint: job.last_error_hint } : null,
  };
}

export function listArchives(userId: string) {
  return db().all<ArchiveRow>('SELECT * FROM account_archives WHERE owner_id = ? ORDER BY created_at DESC LIMIT 10', [userId]);
}

export function archiveDownload(userId: string, id: string) {
  const a = getArchive(id);
  if (!a || a.owner_id !== userId) throw notFound('Archive not found');
  if (a.status !== 'ready' || !a.path || !fs.existsSync(a.path)) throw new ApiError(409, 'archive_not_ready', 'This archive is not ready, or it has expired. Create a new one.');
  return { path: a.path, filename: `Nudge-Notes-Archive-${new Date(a.created_at).toISOString().slice(0, 10)}.zip` };
}

function stripSecrets(row: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) if (!SECRET_COL.test(k)) out[k] = v;
  return out;
}

function ownerRows(table: string, userId: string) {
  const col = ownerColumn(table);
  if (!col) return null;
  return db().all<Record<string, unknown>>(`SELECT * FROM ${table} WHERE ${col} = ?`, [userId]).map(stripSecrets);
}

const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;

function csv(rows: Record<string, unknown>[]) {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const cell = (v: unknown) => {
    const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return `﻿${[cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n')}\r\n`;
}

function meetingFolderName(m: Pick<MeetingRow, 'id' | 'title' | 'started_at' | 'created_at'>) {
  const d = new Date(m.started_at ?? m.created_at).toISOString().slice(0, 10);
  return safeName(`${d} ${m.title} (${m.id.slice(-6)})`, 90);
}

/** Defensive per-folder table matchers for modules built in parallel. */
const FOLDER_TABLES: Partial<Record<FolderKey, RegExp>> = {
  '08': AI_CHAT_TABLE_RE,
  '09': /(dictionary|vocab|replacement|learned_word|glossary)/i,
  '10': /(bot|calendar)/i,
  '11': SHARE_TABLE_RE,
};

export interface ArchiveManifest {
  format: 'nudge-notes.archive/v1';
  generatedAt: string;
  accountId: string;
  includesPrivate: boolean;
  folders: { folder: string; title: string; files: number; notes: string[] }[];
  meetings: { id: string; folder: string; title: string; state: string }[];
  skipped: string[];
}

export async function buildArchive(archiveId: string, progress: (p: number, stage: string) => void = () => {}) {
  const a = getArchive(archiveId);
  if (!a) throw notFound('Archive not found');
  if (a.status === 'ready' && a.path && fs.existsSync(a.path)) return a;
  db().run("UPDATE account_archives SET status = 'building' WHERE id = ?", [archiveId]);
  const userId = a.owner_id;
  const includePrivate = !!a.include_private;
  const user = db().get<{ id: string; email: string; display_name: string; plan: string; status: string; created_at: number; email_verified_at: number | null }>(
    'SELECT id, email, display_name, plan, status, created_at, email_verified_at FROM users WHERE id = ?',
    [userId],
  );
  if (!user) throw notFound('Account not found');

  const entries: ZipEntry[] = [];
  const reports = Object.fromEntries(ARCHIVE_FOLDERS.map((f) => [f.key, { files: 0, notes: [] as string[] }])) as Record<FolderKey, FolderReport>;
  const skipped: string[] = [];
  const dirOf = (k: FolderKey) => ARCHIVE_FOLDERS.find((f) => f.key === k)!.dir;
  const add = (k: FolderKey, rel: string, data: Buffer | string) => {
    entries.push({ name: `${dirOf(k)}/${rel}`, data });
    reports[k].files++;
  };
  const addFile = (k: FolderKey, rel: string, abs: string) => {
    if (!fs.existsSync(abs)) return;
    entries.push({ name: `${dirOf(k)}/${rel}`, path: abs });
    reports[k].files++;
  };

  // 01 Account
  progress(0.05, 'Account');
  add('01', 'account.json', json({ id: user.id, email: user.email, displayName: user.display_name, plan: user.plan, status: user.status, createdAt: user.created_at, emailVerified: !!user.email_verified_at }));
  add('01', 'settings.json', json(getSettings(userId)));
  add('01', 'connected-providers.json', json(db().all('SELECT provider, label, created_at, updated_at FROM provider_credentials WHERE user_id = ?', [userId])));
  add('01', 'devices-and-sessions.json', json(db().all('SELECT created_at, last_seen_at, expires_at, user_agent FROM sessions WHERE user_id = ?', [userId])));
  reports['01'].notes.push('API keys are never exported; only which providers are connected.');

  // 02–05 per meeting. Local Only meetings are built on their own device only (none on the web).
  const meetings = db().all<MeetingRow>("SELECT * FROM meetings WHERE owner_id = ? AND lifecycle_state <> 'permanently_deleted' ORDER BY COALESCE(started_at, created_at)", [userId]);
  const localOnly = meetings.filter((m) => m.local_only);
  if (localOnly.length) reports['02'].notes.push(`${localOnly.length} Local Only meeting(s) are added only when the archive is built on that device.`);
  const manifestMeetings: ArchiveManifest['meetings'] = [];
  const exportable = meetings.filter((m) => !m.local_only);
  exportable.forEach((m, i) => {
    progress(0.1 + (0.55 * i) / Math.max(1, exportable.length), 'Meetings');
    const folder = meetingFolderName(m);
    manifestMeetings.push({ id: m.id, folder, title: m.title, state: m.lifecycle_state });
    // 02 Recordings (owner's files, unmodified).
    const assets = db().all<MediaAssetRow>("SELECT * FROM media_assets WHERE meeting_id = ? AND role IN ('original','canonical','enhanced','photo','attachment') ORDER BY created_at", [m.id]);
    assets.forEach((asset, j) => {
      try {
        addFile('02', `${folder}/${asset.role}-${j + 1}.${extFor(asset.mime, asset.path)}`, absolutePath(asset.path));
      } catch {
        /* path outside media root — skipped */
      }
    });
    // The owner's own archive shows the owner's own labels (contact names included — it is their data).
    const labels = speakerLabeller(m.id, user.display_name, { contactNames: 'contact', youLabels: false });
    const t = loadTranscript(m, labels, {});
    const info = meetingInfo(m, labels, null);
    if (t) {
      const line = { includeNames: true, includeTimestamps: true };
      add('03', `${folder}/transcript.md`, buildMarkdown({ info, sections: ['info', 'transcript'], transcript: t, line, labelFor: labels }));
      add('03', `${folder}/transcript.json`, transcriptJson(info, t, line));
      add('03', `${folder}/transcript.srt`, transcriptSrt(t, line));
      const versions = db().all<{ id: string; version_no: number; origin: string; engine: string | null; label: string | null; created_at: number }>(
        `SELECT v.id, v.version_no, v.origin, v.engine, v.label, v.created_at FROM artifact_versions v JOIN artifacts a ON a.id = v.artifact_id
          WHERE a.meeting_id = ? AND a.kind = 'transcript' ORDER BY v.created_at`,
        [m.id],
      );
      if (versions.length > 1) {
        add('03', `${folder}/all-versions.json`, json(versions.map((v) => ({ ...v, segments: loadTranscript(m, labels, { version: v.id })?.rows ?? [] }))));
      }
    }
    // 04 Notes (every version, current one as Markdown).
    const notesVersions = db().all<{ id: string; version_no: number; origin: string; created_at: number; is_draft: number }>(
      `SELECT v.id, v.version_no, v.origin, v.created_at, v.is_draft FROM artifact_versions v JOIN artifacts a ON a.id = v.artifact_id
        WHERE a.meeting_id = ? AND a.kind = 'notes' ORDER BY v.version_no`,
      [m.id],
    );
    if (notesVersions.length) {
      const latest = versionContent<NotesContent>(getVersion(notesVersions.at(-1)!.id));
      if (latest) add('04', `${folder}/notes.md`, `# ${m.title}\n\n## Summary\n\n${latest.summary}\n\n${notesMarkdown(latest, labels, 2)}\n`);
      add('04', `${folder}/notes-versions.json`, json(notesVersions.map((v) => ({ ...v, content: versionContent(getVersion(v.id)) }))));
    }
    // 05 MindNotes owned by the meeting.
    for (const mn of db().all<{ id: string; current_version_id: string | null }>("SELECT id, current_version_id FROM artifacts WHERE meeting_id = ? AND kind = 'mindnote' AND deleted_at IS NULL", [m.id])) {
      if (mn.current_version_id) add('05', `${folder}/mindnote-${mn.id.slice(-6)}.json`, json(versionContent(getVersion(mn.current_version_id))));
    }
  });
  const discarded = meetings.filter((m) => m.lifecycle_state !== 'active').length;
  if (discarded) reports['02'].notes.push(`${discarded} meeting(s) in Recently Discarded are included and marked in the manifest.`);
  // Independent MindNote copies (not tied to a meeting).
  for (const mn of db().all<{ id: string; current_version_id: string | null }>("SELECT id, current_version_id FROM artifacts WHERE owner_id = ? AND meeting_id IS NULL AND kind = 'mindnote' AND deleted_at IS NULL", [userId])) {
    if (mn.current_version_id) add('05', `independent/mindnote-${mn.id.slice(-6)}.json`, json(versionContent(getVersion(mn.current_version_id))));
  }
  if (!reports['05'].files) reports['05'].notes.push('No MindNotes created yet.');

  // 06 Office Diary — included by default for the owner's own archive.
  progress(0.7, 'Office Diary');
  if (includePrivate) {
    const notes = db().all<Record<string, unknown>>(
      'SELECT id, kind, meeting_id, title, body, source, category, favorite, t_ms, created_at, updated_at FROM personal_notes WHERE owner_id = ? AND deleted_at IS NULL ORDER BY created_at',
      [userId],
    );
    add('06', 'personal-notes.json', json(notes));
    const thoughts = notes.filter((n) => n.kind === 'my_thought');
    add('06', 'my-thoughts.md', `# My Thoughts\n\n${thoughts.map((n) => `## ${n.title ?? new Date(Number(n.created_at)).toISOString()}\n\n${n.body}\n`).join('\n') || '_None yet._\n'}`);
    const summaries = db().all<{ id: string; meeting_id: string | null; current_version_id: string | null }>(
      "SELECT id, meeting_id, current_version_id FROM artifacts WHERE owner_id = ? AND kind = 'personal_summary' AND deleted_at IS NULL",
      [userId],
    );
    if (summaries.length) add('06', 'personal-summaries.json', json(summaries.map((s) => ({ id: s.id, meetingId: s.meeting_id, content: s.current_version_id ? versionContent(getVersion(s.current_version_id)) : null }))));
    reports['06'].notes.push('Included by default because this archive is for you. It contains private notes — store it safely.');
  } else {
    reports['06'].notes.push('Excluded at your request (My Thoughts and Personal Summaries).');
  }

  // 07 Action Center
  const actions = db().all<Record<string, unknown>>('SELECT * FROM action_items WHERE owner_id = ? ORDER BY created_at', [userId]);
  add('07', 'action-items.json', json(actions));
  if (actions.length) add('07', 'action-items.csv', csv(actions));

  // 08–11 defensive module stores.
  progress(0.8, 'Connected data');
  const tables = userTables();
  const libraryAdded = key09Library(userId, add);
  for (const [key, re] of Object.entries(FOLDER_TABLES) as [FolderKey, RegExp][]) {
    const matched = tables.filter((t) => re.test(t) && !['account_archives', 'exports'].includes(t));
    let any = key === '09' && libraryAdded;
    for (const t of matched) {
      const rows = ownerRows(t, userId);
      if (rows === null) continue;
      any = true;
      add(key, `${t}.json`, json(rows));
    }
    if (!any) {
      const note = `No ${ARCHIVE_FOLDERS.find((f) => f.key === key)!.title.toLowerCase()} store exists in this build yet — nothing to export.`;
      reports[key].notes.push(note);
      skipped.push(`${dirOf(key)}: ${note}`);
    }
  }
  add('11', 'exports-made.json', json(db().all('SELECT id, meeting_id, kind, formats_json, parts_json, audience, bytes, created_at FROM exports WHERE owner_id = ? ORDER BY created_at', [userId])));
  reports['11'].notes.push('Link secrets and token hashes are never exported.');

  // 12 Usage and billing
  for (const t of ['credit_ledger', 'usage_events', 'budgets', 'credit_reservations', 'pending_charges']) {
    add('12', `${t}.json`, json(db().all(`SELECT * FROM ${t} WHERE user_id = ? ORDER BY created_at`, [userId]).map((r) => stripSecrets(r as Record<string, unknown>))));
  }

  // 13 Consent and privacy — voice profiles listed with consent records only.
  add('13', 'consent-records.json', json(db().all('SELECT * FROM consent_records WHERE user_id = ? ORDER BY created_at', [userId])));
  const voiceTables = tables.filter((t) => VOICE_TABLE_RE.test(t));
  const voice: Record<string, unknown>[] = [];
  for (const t of voiceTables) {
    const rows = ownerRows(t, userId);
    if (rows) voice.push(...rows.map((r) => ({ table: t, ...Object.fromEntries(Object.entries(r).filter(([k]) => !/(sample|audio|path|data_json|model)/i.test(k))) })));
  }
  add('13', 'voice-profiles.json', json({ note: 'Listed with consent records only. Voice fingerprints and embeddings are never exported.', profiles: voice }));
  add('13', 'privacy-settings.json', json({ aiTrainingOptIn: getSettings(userId).aiTrainingOptIn, sensitiveSuggestions: getSettings(userId).sensitiveSuggestions }));
  add('13', 'redactions.json', json(db().all('SELECT id, meeting_id, status, reason, ranges_json, item_count, verification_json, created_at, completed_at FROM redactions WHERE owner_id = ?', [userId])));
  add('13', 'deletion-history.json', json(db().all('SELECT meeting_id, state, discarded_at, restored_at, purged_at FROM lifecycle_records WHERE owner_id = ?', [userId])));
  add('13', 'audit-log.json', json(db().all('SELECT action, target_kind, target_id, data_json, at FROM audit_log WHERE user_id = ? ORDER BY at', [userId])));

  // Manifest, START-HERE, Export report.
  progress(0.88, 'Writing manifest');
  const manifest: ArchiveManifest = {
    format: 'nudge-notes.archive/v1',
    generatedAt: new Date().toISOString(),
    accountId: userId,
    includesPrivate: includePrivate,
    folders: ARCHIVE_FOLDERS.map((f) => ({ folder: f.dir, title: f.title, files: reports[f.key].files, notes: reports[f.key].notes })),
    meetings: manifestMeetings,
    skipped,
  };
  entries.unshift({ name: 'Archive-Manifest.json', data: json(manifest) });
  entries.unshift({ name: 'START-HERE.html', data: startHere(manifest, user.display_name) });
  const reportMd = [
    '# Export report',
    `Generated ${manifest.generatedAt} for account ${userId}.`,
    `${manifestMeetings.length} meeting(s). Private Office Diary content ${includePrivate ? 'included' : 'excluded'}.`,
    '## Folders',
    '| Folder | Files | Notes |',
    '|---|---|---|',
    ...manifest.folders.map((f) => `| ${f.folder} | ${f.files} | ${f.notes.join(' ').replace(/\|/g, '/') || '—'} |`),
    ...(skipped.length ? ['## Not included', ...skipped.map((s) => `- ${s}`)] : []),
  ].join('\n\n');
  entries.splice(2, 0, { name: 'Export-Report.pdf', data: await blocksToPdf('Nudge Notes — Export report', markdownToBlocks(reportMd), { footer: 'Export report' }) });

  const out = path.join(archivesDir(userId), `${archiveId}.zip`);
  try {
    const total = entries.length;
    const bytes = await writeZip(out, entries, (n) => {
      if (n % 25 === 0) progress(0.9 + (0.09 * n) / total, 'Compressing');
    });
    const expires = Date.now() + ARCHIVE_RETENTION_DAYS * 86_400_000;
    db().run("UPDATE account_archives SET status = 'ready', path = ?, bytes = ?, manifest_json = ?, completed_at = ?, expires_at = ? WHERE id = ?", [
      out,
      bytes,
      JSON.stringify({ folders: manifest.folders.map((f) => ({ folder: f.folder, files: f.files })), meetings: manifestMeetings.length, skipped: skipped.length }),
      Date.now(),
      expires,
      archiveId,
    ]);
    audit({ userId, action: 'archive.ready', targetKind: 'archive', targetId: archiveId, data: { files: total, bytes } });
  } catch (err) {
    fs.rmSync(out, { force: true });
    log.errorOf('archive.build_failed', err, { archiveId });
    db().run("UPDATE account_archives SET status = 'failed', error_code = 'zip_failed' WHERE id = ?", [archiveId]);
    throw err;
  }
  return getArchive(archiveId)!;
}

function key09Library(userId: string, add: (k: FolderKey, rel: string, data: string) => void) {
  const items = db().all<Record<string, unknown>>('SELECT * FROM library_items WHERE owner_id = ? AND deleted_at IS NULL', [userId]);
  if (!items.length) return false;
  add(
    '09',
    'templates.json',
    json(items.map((it) => ({ ...it, versions: db().all('SELECT version_no, config_json, created_at FROM library_item_versions WHERE item_id = ? ORDER BY version_no', [String(it.id)]) }))),
  );
  return true;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function startHere(m: ArchiveManifest, name: string) {
  const rows = m.folders
    .map((f) => `<tr><td><strong>${escapeHtml(f.folder)}</strong></td><td>${escapeHtml(f.title)}</td><td>${f.files}</td><td>${f.notes.map(escapeHtml).join('<br>') || '—'}</td></tr>`)
    .join('\n');
  return htmlDocument(
    'Start here — your Nudge Notes archive',
    `<h1>Your Nudge Notes archive</h1>
<p>Hello ${escapeHtml(name)}. This archive holds your own content as of ${escapeHtml(m.generatedAt)}. Shared meetings that belong to other people are not included.</p>
<p><strong>Keep it safe:</strong> ${m.includesPrivate ? 'it contains your private My Thoughts and Personal Summaries (folder 06).' : 'private Office Diary content was excluded at your request.'} Speaker names include your private contact names.</p>
<h2>What is inside</h2>
<table><thead><tr><th>Folder</th><th>Contents</th><th>Files</th><th>Notes</th></tr></thead><tbody>
${rows}
</tbody></table>
<h2>Files</h2>
<ul><li><code>Archive-Manifest.json</code> — machine-readable index of folders and meetings.</li><li><code>Export-Report.pdf</code> — a printable summary of this export.</li></ul>
<p>Transcripts are provided as Markdown, JSON (with speakers, timestamps and channels) and SRT. Voice profiles are listed with their consent records only; voice fingerprints are never exported.</p>`,
  );
}

/** Remove expired archive files (called by the lifecycle sweep). */
export function expireArchives() {
  const rows = db().all<ArchiveRow>("SELECT * FROM account_archives WHERE status = 'ready' AND expires_at <= ?", [Date.now()]);
  for (const r of rows) {
    if (r.path) fs.rmSync(r.path, { force: true });
    db().run("UPDATE account_archives SET status = 'expired', path = NULL WHERE id = ?", [r.id]);
  }
  return rows.length;
}

export function deleteArchivesFor(userId: string) {
  for (const r of db().all<ArchiveRow>('SELECT * FROM account_archives WHERE owner_id = ?', [userId])) if (r.path) fs.rmSync(r.path, { force: true });
  fs.rmSync(path.join(dataDir(), 'archives', userId), { recursive: true, force: true });
  db().run('DELETE FROM account_archives WHERE owner_id = ?', [userId]);
}

