import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, badRequest } from '@/server/lib/http';
import { link } from '@/server/services/cs02-core/lineage';
import { tmpDir } from '@/server/services/cs03-storage/media-store';
import type { MeetingRow } from '@/server/services/cs02-core/meetings';
import {
  loadActions,
  loadKeyMoments,
  loadNotes,
  loadOwnedMeeting,
  loadThoughts,
  loadTranscript,
  loadUserNotes,
  meetingInfo,
  resolveContactChoice,
  speakerLabeller,
  type Audience,
  type ContactNameChoice,
  type MeetingInfo,
} from './content';
import { buildMarkdown, SECTION_ORDER, type DocSection } from './formats/markdown';
import { markdownToBlocks, runsText, type Block } from './formats/blocks';
import { blocksToDocx } from './formats/docx';
import { blocksToPdf } from './formats/pdf';
import { htmlDocument, markdownToSafeHtml } from './formats/html';
import { transcriptCsv, transcriptJson, transcriptSrt, transcriptTxt, transcriptVtt, type LineOptions } from './formats/transcript';
import { transcriptXlsx } from './formats/xlsx';
import { exportAudio } from './formats/audio';
import { safeName, writeZip, type ZipEntry } from './zip';
import { AUDIO_FORMATS } from './ffmpeg';

/**
 * Unified meeting export (APP01-F023). Export is FREE on every plan (APP02-F024): nothing here is
 * metered or plan-gated. My Thoughts are never included automatically; contact-only speaker names
 * require an explicit choice at export time (APP07-F010); "(You)" labels are off by default.
 */
export const AUDIO_EXPORT_FORMATS = ['mp3', 'wav', 'm4a', 'flac', 'original'] as const;
export const TRANSCRIPT_FORMATS = ['pdf', 'docx', 'txt', 'md', 'csv', 'json', 'srt', 'vtt', 'xlsx'] as const;
export const NOTES_FORMATS = ['pdf', 'docx', 'txt', 'md', 'html'] as const;
export const DOCUMENT_FORMATS = ['md', 'html', 'docx', 'pdf', 'txt'] as const;

export type AudioExportFormat = (typeof AUDIO_EXPORT_FORMATS)[number];
export type TranscriptFormat = (typeof TRANSCRIPT_FORMATS)[number];
export type NotesFormat = (typeof NOTES_FORMATS)[number];
export type DocumentFormat = (typeof DOCUMENT_FORMATS)[number];

const DocSectionEnum = z.enum(['info', 'keyMoments', 'userNotes', 'summary', 'notes', 'actions', 'thoughts', 'transcript']);

export const ExportOptions = z.object({
  contactNames: z.enum(['contact', 'speaker_n']).optional(),
  youLabels: z.boolean().optional(),
  includeNames: z.boolean().optional(),
  includeTimestamps: z.boolean().optional(),
  paragraphs: z.boolean().optional(),
  transcriptVersion: z.string().max(64).optional(),
  fromMs: z.number().int().min(0).nullable().optional(),
  toMs: z.number().int().min(0).nullable().optional(),
  includeThoughts: z.boolean().optional(),
  keyMoments: z.boolean().optional(),
  audience: z.enum(['me', 'others']).optional(),
  sections: z.array(DocSectionEnum).max(8).optional(),
  notesVersion: z.enum(['current', 'published']).optional(),
  fileNamePattern: z.string().trim().max(120).optional(),
});
export type ExportOptions = z.infer<typeof ExportOptions>;

export const PackageSelection = z.object({
  audio: z.array(z.enum(AUDIO_EXPORT_FORMATS)).max(5).default([]),
  transcript: z.array(z.enum(TRANSCRIPT_FORMATS)).max(9).default([]),
  notes: z.array(z.enum(NOTES_FORMATS)).max(5).default([]),
  document: z.array(z.enum(DOCUMENT_FORMATS)).max(5).default([]),
});
export type PackageSelection = z.infer<typeof PackageSelection>;

export const ExportRequest = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('audio'), format: z.enum(AUDIO_EXPORT_FORMATS), options: ExportOptions.optional() }),
  z.object({ kind: z.literal('transcript'), format: z.enum(TRANSCRIPT_FORMATS), options: ExportOptions.optional() }),
  z.object({ kind: z.literal('notes'), format: z.enum(NOTES_FORMATS), options: ExportOptions.optional() }),
  z.object({ kind: z.literal('document'), format: z.enum(DOCUMENT_FORMATS), options: ExportOptions.optional() }),
  z.object({ kind: z.literal('package'), format: z.literal('zip'), options: ExportOptions.optional(), package: PackageSelection }),
]);
export type ExportRequest = z.infer<typeof ExportRequest>;

export type ExportResult =
  | { type: 'buffer'; buffer: Buffer; mime: string; filename: string }
  | { type: 'file'; path: string; mime: string; filename: string; temporary: boolean };

const MIME: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  txt: 'text/plain; charset=utf-8',
  md: 'text/markdown; charset=utf-8',
  csv: 'text/csv; charset=utf-8',
  json: 'application/json; charset=utf-8',
  srt: 'application/x-subrip; charset=utf-8',
  vtt: 'text/vtt; charset=utf-8',
  html: 'text/html; charset=utf-8',
  zip: 'application/zip',
};

// ───────────── File naming (customisable, APP01-F023) ─────────────
export const DEFAULT_FILE_PATTERN = '{date} {title} - {part}';

export function fileName(pattern: string | undefined, info: Pick<MeetingInfo, 'title' | 'startedAt' | 'id'>, part: string, ext: string) {
  const at = new Date(info.startedAt ?? Date.now());
  const iso = at.toISOString();
  const base = (pattern?.trim() || DEFAULT_FILE_PATTERN)
    .replace(/\{title\}/g, info.title)
    .replace(/\{date\}/g, iso.slice(0, 10))
    .replace(/\{time\}/g, iso.slice(11, 16).replace(':', ''))
    .replace(/\{part\}/g, part)
    .replace(/\{id\}/g, info.id.slice(-6));
  return `${safeName(base)}.${ext}`;
}

// ───────────── Content assembly ─────────────
interface Assembled {
  m: MeetingRow;
  info: MeetingInfo;
  labelFor: (id: string | null) => string;
  line: LineOptions;
  contact: ContactNameChoice;
  audience: Audience;
}

function assemble(userId: string, meetingId: string, o: ExportOptions, needsLabels: boolean): Assembled {
  const m = loadOwnedMeeting(userId, meetingId);
  const contact = needsLabels ? resolveContactChoice(userId, meetingId, o.contactNames) : 'speaker_n';
  const owner = db().get<{ display_name: string }>('SELECT display_name FROM users WHERE id = ?', [m.owner_id]);
  const labelFor = speakerLabeller(m.id, owner?.display_name ?? '', { contactNames: contact, youLabels: !!o.youLabels });
  const notes = loadNotes(m, o.notesVersion ?? 'current');
  return {
    m,
    info: meetingInfo(m, labelFor, notes?.content.templateName ?? null),
    labelFor,
    line: { includeNames: o.includeNames !== false, includeTimestamps: o.includeTimestamps !== false },
    contact,
    audience: o.audience ?? 'me',
  };
}

/** Key moments default: ON for exports for yourself, OFF for exports shared with others (APP01-F023.4). */
export function keyMomentsDefault(audience: Audience) {
  return audience === 'me';
}

export function documentMarkdown(a: Assembled, o: ExportOptions, sections: DocSection[]) {
  const want = new Set(sections);
  // My Thoughts only with an explicit opt-in — never automatically (APP01-F023).
  if (!o.includeThoughts) want.delete('thoughts');
  else want.add('thoughts');
  const keyMoments = o.keyMoments ?? keyMomentsDefault(a.audience);
  if (!keyMoments) want.delete('keyMoments');
  else want.add('keyMoments');
  const transcriptNeeded = want.has('transcript') || want.has('keyMoments');
  const transcript = transcriptNeeded
    ? loadTranscript(a.m, a.labelFor, { version: o.transcriptVersion, paragraphs: o.paragraphs, fromMs: o.fromMs, toMs: o.toMs })
    : null;
  const notes = want.has('summary') || want.has('notes') || want.has('info') ? loadNotes(a.m, o.notesVersion ?? 'current') : null;
  return buildMarkdown({
    info: a.info,
    sections: SECTION_ORDER.filter((s) => want.has(s)),
    keyMoments: want.has('keyMoments') ? loadKeyMoments(a.m, transcript) : [],
    userNotes: want.has('userNotes') ? loadUserNotes(a.m) : [],
    notes: notes?.content ?? null,
    actions: want.has('actions') ? loadActions(a.m) : [],
    thoughts: want.has('thoughts') ? loadThoughts(a.m) : [],
    transcript: want.has('transcript') ? transcript : null,
    line: a.line,
    labelFor: a.labelFor,
  });
}

export function blocksToText(blocks: Block[]) {
  const out: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case 'heading':
        out.push('', b.level <= 2 ? runsText(b.runs).toUpperCase() : runsText(b.runs), '');
        break;
      case 'paragraph':
        out.push(runsText(b.runs), '');
        break;
      case 'list_item':
        out.push(`${'  '.repeat(b.depth)}${b.checked !== null ? (b.checked ? '[x] ' : '[ ] ') : b.ordered ? `${b.index}. ` : '- '}${runsText(b.runs)}`);
        break;
      case 'quote':
        out.push(`> ${runsText(b.runs)}`, '');
        break;
      case 'code':
        out.push(b.text, '');
        break;
      case 'table':
        for (const r of [b.header, ...b.rows]) out.push(r.map(runsText).join(' | '));
        out.push('');
        break;
      case 'rule':
        out.push('—'.repeat(20), '');
        break;
    }
  }
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

export async function renderMarkdownAs(format: DocumentFormat | NotesFormat | 'md', title: string, md: string, lang = 'en'): Promise<Buffer> {
  switch (format) {
    case 'md':
      return Buffer.from(md, 'utf8');
    case 'html':
      return Buffer.from(htmlDocument(title, markdownToSafeHtml(md), lang), 'utf8');
    case 'txt':
      return Buffer.from(blocksToText(markdownToBlocks(md)), 'utf8');
    case 'docx':
      return blocksToDocx(title, markdownToBlocks(md));
    case 'pdf':
      return blocksToPdf(title, markdownToBlocks(md), { footer: title });
  }
}

const NOTES_SECTIONS: DocSection[] = ['info', 'keyMoments', 'summary', 'notes', 'actions'];
const DOCUMENT_DEFAULT_SECTIONS: DocSection[] = ['info', 'keyMoments', 'userNotes', 'summary', 'notes', 'actions', 'transcript'];

async function renderTranscript(a: Assembled, o: ExportOptions, format: TranscriptFormat): Promise<Buffer> {
  const t = loadTranscript(a.m, a.labelFor, { version: o.transcriptVersion, paragraphs: o.paragraphs, fromMs: o.fromMs, toMs: o.toMs });
  if (!t) throw new ApiError(404, 'no_transcript', 'This meeting has no transcript yet.');
  switch (format) {
    case 'txt':
      return Buffer.from(transcriptTxt(a.info, t, a.line), 'utf8');
    case 'csv':
      return Buffer.from(transcriptCsv(t, a.line), 'utf8');
    case 'json':
      return Buffer.from(transcriptJson(a.info, t, a.line), 'utf8');
    case 'srt':
      return Buffer.from(transcriptSrt(t, a.line), 'utf8');
    case 'vtt':
      return Buffer.from(transcriptVtt(t, a.line), 'utf8');
    case 'xlsx':
      return transcriptXlsx(a.info, t, loadActions(a.m), a.line);
    case 'md':
    case 'docx':
    case 'pdf': {
      const md = buildMarkdown({ info: a.info, sections: ['info', 'transcript'], transcript: t, line: a.line, labelFor: a.labelFor });
      return renderMarkdownAs(format, `${a.info.title} — Transcript`, md, t.language);
    }
  }
}

/** Audit + lineage for an external copy (feeds the redaction "External Copy Not Recalled" status). */
export function recordExport(input: {
  ownerId: string;
  meetingId: string | null;
  kind: string;
  formats: string[];
  parts: string[];
  audience: Audience;
  bytes: number;
  options?: Record<string, boolean | string | number | null | undefined>;
}) {
  const id = newId();
  db().run(
    `INSERT INTO exports (id, owner_id, meeting_id, kind, formats_json, parts_json, audience, bytes, options_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, input.ownerId, input.meetingId, input.kind, JSON.stringify(input.formats), JSON.stringify(input.parts), input.audience, input.bytes, input.options ? JSON.stringify(input.options) : null, Date.now()],
  );
  if (input.meetingId) link({ kind: 'meeting', id: input.meetingId }, { kind: 'export', id }, 'export');
  return id;
}

function safeOptions(o: ExportOptions, contact: ContactNameChoice) {
  // Options only — never content — are recorded.
  return {
    contactNames: contact,
    youLabels: !!o.youLabels,
    includeNames: o.includeNames !== false,
    includeTimestamps: o.includeTimestamps !== false,
    includeThoughts: !!o.includeThoughts,
    keyMoments: o.keyMoments ?? null,
    transcriptVersion: o.transcriptVersion ?? 'corrected',
  };
}

export async function exportMeeting(userId: string, meetingId: string, req: ExportRequest): Promise<ExportResult> {
  const o = req.options ?? {};
  const needsLabels = req.kind !== 'audio' && !(req.kind === 'package' && !req.package.transcript.length && !req.package.notes.length && !req.package.document.length);
  const a = assemble(userId, meetingId, o, needsLabels);
  let result: ExportResult;
  let parts: string[] = [req.kind];
  let formats: string[] = [req.format];

  switch (req.kind) {
    case 'audio': {
      const f = await exportAudio(a.m.id, req.format);
      result = { type: 'file', path: f.path, mime: f.mime, filename: fileName(o.fileNamePattern, a.info, req.format === 'original' ? 'Original audio' : 'Audio', f.ext), temporary: f.temporary };
      break;
    }
    case 'transcript': {
      const buffer = await renderTranscript(a, o, req.format);
      result = { type: 'buffer', buffer, mime: MIME[req.format], filename: fileName(o.fileNamePattern, a.info, 'Transcript', req.format) };
      break;
    }
    case 'notes': {
      const md = documentMarkdown(a, o, NOTES_SECTIONS);
      const buffer = await renderMarkdownAs(req.format, `${a.info.title} — Notes`, md, a.m.language);
      result = { type: 'buffer', buffer, mime: MIME[req.format], filename: fileName(o.fileNamePattern, a.info, 'Notes', req.format) };
      parts = NOTES_SECTIONS;
      break;
    }
    case 'document': {
      const sections = o.sections?.length ? o.sections : DOCUMENT_DEFAULT_SECTIONS;
      const md = documentMarkdown(a, o, sections);
      const buffer = await renderMarkdownAs(req.format, a.info.title, md, a.m.language);
      result = { type: 'buffer', buffer, mime: MIME[req.format], filename: fileName(o.fileNamePattern, a.info, 'Meeting', req.format) };
      parts = sections;
      break;
    }
    case 'package': {
      const sel = req.package;
      const total = sel.audio.length + sel.transcript.length + sel.notes.length + sel.document.length;
      if (!total) throw badRequest('Choose at least one file for the package.');
      const entries: ZipEntry[] = [];
      const temps: string[] = [];
      const errors: string[] = [];
      try {
        for (const f of sel.audio) {
          try {
            const r = await exportAudio(a.m.id, f);
            if (r.temporary) temps.push(r.path);
            entries.push({ name: fileName(o.fileNamePattern, a.info, f === 'original' ? 'Original audio' : 'Audio', r.ext), path: r.path });
          } catch (err) {
            errors.push(`${f.toUpperCase()} audio: ${err instanceof ApiError ? err.message : 'could not be produced'}`);
          }
        }
        for (const f of sel.transcript) {
          try {
            entries.push({ name: fileName(o.fileNamePattern, a.info, 'Transcript', f), data: await renderTranscript(a, o, f) });
          } catch (err) {
            errors.push(`Transcript ${f.toUpperCase()}: ${err instanceof ApiError ? err.message : 'could not be produced'}`);
          }
        }
        if (sel.notes.length) {
          const md = documentMarkdown(a, o, NOTES_SECTIONS);
          for (const f of sel.notes) entries.push({ name: fileName(o.fileNamePattern, a.info, 'Notes', f), data: await renderMarkdownAs(f, `${a.info.title} — Notes`, md, a.m.language) });
        }
        if (sel.document.length) {
          const md = documentMarkdown(a, o, o.sections?.length ? o.sections : DOCUMENT_DEFAULT_SECTIONS);
          for (const f of sel.document) entries.push({ name: fileName(o.fileNamePattern, a.info, 'Meeting', f), data: await renderMarkdownAs(f, a.info.title, md, a.m.language) });
        }
        if (!entries.length) throw new ApiError(422, 'format_not_produced', errors.join(' ') || 'Nothing could be exported.');
        // Unique names inside the ZIP.
        const seen = new Map<string, number>();
        for (const e of entries) {
          const n = seen.get(e.name) ?? 0;
          seen.set(e.name, n + 1);
          if (n) e.name = e.name.replace(/(\.[a-z0-9]+)$/i, ` (${n + 1})$1`);
        }
        if (errors.length) entries.push({ name: 'Not included.txt', data: `Some files could not be produced:\n\n${errors.map((e) => `- ${e}`).join('\n')}\n` });
        const out = path.join(tmpDir(), `package-${newId()}.zip`);
        await writeZip(out, entries);
        result = { type: 'file', path: out, mime: MIME.zip, filename: fileName(o.fileNamePattern, a.info, 'Package', 'zip'), temporary: true };
      } finally {
        for (const t of temps) fs.rmSync(t, { force: true });
      }
      parts = Object.entries(sel)
        .filter(([, v]) => v.length)
        .map(([k]) => k);
      formats = Object.values(sel).flat();
      break;
    }
  }

  const bytes = result.type === 'buffer' ? result.buffer.length : fs.statSync(result.path).size;
  recordExport({ ownerId: userId, meetingId: a.m.id, kind: req.kind, formats, parts, audience: a.audience, bytes, options: safeOptions(o, a.contact) });
  return result;
}

// ───────────── Preview (APP01-F023 "previews") ─────────────
export function previewExport(userId: string, meetingId: string, o: ExportOptions, sel: PackageSelection | null) {
  const a = assemble(userId, meetingId, o, true);
  const md = documentMarkdown(a, o, o.sections?.length ? o.sections : DOCUMENT_DEFAULT_SECTIONS);
  const files: { name: string; part: string }[] = [];
  if (sel) {
    for (const f of sel.audio) files.push({ name: fileName(o.fileNamePattern, a.info, f === 'original' ? 'Original audio' : 'Audio', f === 'original' ? 'original' : AUDIO_FORMATS[f].ext), part: 'audio' });
    for (const f of sel.transcript) files.push({ name: fileName(o.fileNamePattern, a.info, 'Transcript', f), part: 'transcript' });
    for (const f of sel.notes) files.push({ name: fileName(o.fileNamePattern, a.info, 'Notes', f), part: 'notes' });
    for (const f of sel.document) files.push({ name: fileName(o.fileNamePattern, a.info, 'Meeting', f), part: 'document' });
  }
  return {
    files,
    packageName: fileName(o.fileNamePattern, a.info, 'Package', 'zip'),
    markdown: md.length > 12_000 ? `${md.slice(0, 12_000)}\n\n…` : md,
    includesThoughts: !!o.includeThoughts,
    contactNames: a.contact,
  };
}

// ───────────── Saved preferences ─────────────
export const ExportPrefs = z.object({
  fileNamePattern: z.string().trim().max(120).default(DEFAULT_FILE_PATTERN),
  includeNames: z.boolean().default(true),
  includeTimestamps: z.boolean().default(true),
  paragraphs: z.boolean().default(false),
  youLabels: z.boolean().default(false),
  transcriptVersion: z.enum(['corrected', 'original']).default('corrected'),
  audience: z.enum(['me', 'others']).default('me'),
  package: PackageSelection.default({ audio: ['mp3'], transcript: ['docx', 'srt'], notes: ['pdf'], document: [] }),
});
export type ExportPrefs = z.infer<typeof ExportPrefs>;

export function getExportPrefs(userId: string): ExportPrefs {
  const row = db().get<{ prefs_json: string }>('SELECT prefs_json FROM export_preferences WHERE user_id = ?', [userId]);
  const parsed = ExportPrefs.safeParse(row ? JSON.parse(row.prefs_json) : {});
  return parsed.success ? parsed.data : ExportPrefs.parse({});
}

export function saveExportPrefs(userId: string, patch: Partial<ExportPrefs>): ExportPrefs {
  const next = ExportPrefs.parse({ ...getExportPrefs(userId), ...patch });
  db().run(
    `INSERT INTO export_preferences (user_id, prefs_json, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET prefs_json = excluded.prefs_json, updated_at = excluded.updated_at`,
    [userId, JSON.stringify(next), Date.now()],
  );
  return next;
}
