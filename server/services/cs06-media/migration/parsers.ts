import crypto from 'node:crypto';
import yauzl from 'yauzl';

/**
 * Migration Studio parsers (APP07-F051): Otter exports (TXT, DOCX, SRT) and Granola exports
 * (Markdown, TXT). Pure text → structure; no I/O besides unzipping DOCX in memory. Exported content is
 * untrusted (RG-01): it is stored as data only and never interpreted as instructions.
 */
export type SourceApp = 'otter' | 'granola';
export type MigrationFormat = 'txt' | 'docx' | 'srt' | 'md';

export interface ParsedSegment {
  speaker: string | null;
  startMs: number | null;
  endMs: number | null;
  text: string;
}

export interface ParsedDoc {
  sourceApp: SourceApp;
  format: MigrationFormat;
  title: string;
  date: number | null;
  durationMs: number | null;
  segments: ParsedSegment[];
  notesMarkdown: string | null;
  warnings: string[];
}

export function formatOf(filename: string): MigrationFormat | null {
  const ext = /\.([a-z]+)$/i.exec(filename)?.[1]?.toLowerCase();
  if (ext === 'txt') return 'txt';
  if (ext === 'docx') return 'docx';
  if (ext === 'srt') return 'srt';
  if (ext === 'md' || ext === 'markdown') return 'md';
  return null;
}

const stem = (filename: string) =>
  filename
    .replace(/\.[a-z]+$/i, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200) || 'Imported meeting';

export function clockToMs(t: string): number | null {
  const parts = t.trim().split(':').map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return null;
  if (parts.length === 2) return (parts[0] * 60 + parts[1]) * 1000;
  if (parts.length === 3) return (parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000;
  return null;
}

/** Estimated speech length when an export has no end times (~2.6 words per second). */
const estimateMs = (text: string) => Math.max(1500, Math.round((text.split(/\s+/).filter(Boolean).length / 2.6) * 1000));

function fillEnds(segs: ParsedSegment[]) {
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (s.startMs === null || s.endMs !== null) continue;
    const next = segs.slice(i + 1).find((x) => x.startMs !== null);
    s.endMs = next?.startMs != null && next.startMs > s.startMs ? next.startMs : s.startMs + estimateMs(s.text);
  }
  return segs;
}

const lastEnd = (segs: ParsedSegment[]) => segs.reduce((a, s) => Math.max(a, s.endMs ?? s.startMs ?? 0), 0) || null;

// ───────────────────────── Otter ─────────────────────────
/** "Speaker 1  0:00" / "Ada Lovelace  1:02:03" header lines of Otter TXT/DOCX exports. */
const OTTER_HEADER = /^(.{1,80}?)\s{2,}(\d{1,2}:\d{2}(?::\d{2})?)\s*$/;
const OTTER_HEADER_LOOSE = /^(.{1,60}?)\s+(\d{1,2}:\d{2}(?::\d{2})?)\s*$/;
const OTTER_FOOTER = /^(transcribed by|exported from)\s+(https?:\/\/)?(www\.)?otter\.ai/i;

export function looksLikeOtterText(text: string) {
  const lines = text.split(/\r?\n/);
  let headers = 0;
  for (let i = 0; i < lines.length - 1 && headers < 3; i++) {
    if (OTTER_HEADER.test(lines[i].trim()) && lines[i + 1].trim()) headers++;
  }
  return headers >= 2 || /otter\.ai/i.test(text);
}

export function parseOtterText(text: string, filename: string, format: MigrationFormat = 'txt'): ParsedDoc {
  const lines = text.replace(/﻿/g, '').split(/\r?\n/).map((l) => l.replace(/\s+$/, ''));
  const segs: ParsedSegment[] = [];
  const warnings: string[] = [];
  let cur: ParsedSegment | null = null;
  const strict = lines.filter((l) => OTTER_HEADER.test(l.trim())).length >= 1;
  const header = strict ? OTTER_HEADER : OTTER_HEADER_LOOSE;
  const preamble: string[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (OTTER_FOOTER.test(line)) continue;
    const h = header.exec(line);
    if (h) {
      if (cur && cur.text) segs.push(cur);
      cur = { speaker: h[1].trim(), startMs: clockToMs(h[2]), endMs: null, text: '' };
      continue;
    }
    if (cur) cur.text = cur.text ? `${cur.text} ${line}` : line;
    else preamble.push(line);
  }
  if (cur && cur.text) segs.push(cur);
  if (!segs.length) warnings.push('No speaker turns were found in this file.');
  const title = preamble.length && preamble[0].length <= 120 ? preamble[0] : stem(filename);
  const date = preamble.map(parseDateLine).find((d) => d !== null) ?? null;
  fillEnds(segs);
  return { sourceApp: 'otter', format, title, date, durationMs: lastEnd(segs), segments: segs, notesMarkdown: null, warnings };
}

const SRT_TIME = /(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/;
const srtMs = (h: string, m: string, s: string, f: string) => ((Number(h) * 60 + Number(m)) * 60 + Number(s)) * 1000 + Number(f.padEnd(3, '0'));

export function parseSrt(text: string, filename: string): ParsedDoc {
  const blocks = text.replace(/﻿/g, '').replace(/\r/g, '').split(/\n{2,}/);
  const segs: ParsedSegment[] = [];
  for (const b of blocks) {
    const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
    const ti = lines.findIndex((l) => SRT_TIME.test(l));
    if (ti < 0) continue;
    const t = SRT_TIME.exec(lines[ti])!;
    let body = lines.slice(ti + 1).join(' ').replace(/<[^>]+>/g, '').trim();
    if (!body) continue;
    let speaker: string | null = null;
    const sp = /^([A-Z][^:]{0,40}):\s+(.+)$/.exec(body);
    if (sp) {
      speaker = sp[1].trim();
      body = sp[2].trim();
    }
    segs.push({ speaker, startMs: srtMs(t[1], t[2], t[3], t[4]), endMs: srtMs(t[5], t[6], t[7], t[8]), text: body });
  }
  // Join consecutive cues of the same speaker that touch (SRT splits sentences into short cues).
  const merged: ParsedSegment[] = [];
  for (const s of segs) {
    const prev = merged[merged.length - 1];
    if (prev && prev.speaker === s.speaker && s.speaker !== null && (s.startMs ?? 0) - (prev.endMs ?? 0) < 1500 && prev.text.length < 600) {
      prev.text = `${prev.text} ${s.text}`;
      prev.endMs = s.endMs;
    } else merged.push({ ...s });
  }
  return {
    sourceApp: 'otter',
    format: 'srt',
    title: stem(filename),
    date: null,
    durationMs: lastEnd(merged),
    segments: merged,
    notesMarkdown: null,
    warnings: merged.length ? [] : ['No subtitles were found in this file.'],
  };
}

// ───────────────────────── Granola ─────────────────────────
const GRANOLA_LINE = /^(?:\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*[-–]?\s*)?(Me|Them|You|[A-Z][\p{L}\p{M} .'-]{0,40}?)\s*:\s+(.+)$/u;
const TRANSCRIPT_HEAD = /^(?:#{1,6}\s*)?(?:\*\*)?(?:full\s+)?transcript(?:\*\*)?\s*:?\s*$/i;

export function parseDateLine(line: string): number | null {
  const l = line.replace(/^[#*\s]+|[*\s]+$/g, '');
  const labelled = /^(?:date|when|meeting date)\s*:\s*(.+)$/i.exec(l)?.[1] ?? l;
  if (labelled.length > 60 || !/\d/.test(labelled)) return null;
  const cleaned = labelled.replace(/\b(at|·|@)\b/g, ' ').replace(/[·|]/g, ' ').replace(/\s+/g, ' ').trim();
  const t = Date.parse(cleaned);
  if (!Number.isFinite(t)) return null;
  const y = new Date(t).getUTCFullYear();
  return y >= 2000 && y <= 2100 ? t : null;
}

export function parseGranola(text: string, filename: string, format: MigrationFormat): ParsedDoc {
  const lines = text.replace(/﻿/g, '').replace(/\r/g, '').split('\n');
  const warnings: string[] = [];
  let title: string | null = null;
  let date: number | null = null;
  const notes: string[] = [];
  const segs: ParsedSegment[] = [];
  let inTranscript = false;
  let titleIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (title === null && trimmed) {
      const h1 = /^#\s+(.+)$/.exec(trimmed);
      if (h1 || !trimmed.startsWith('#')) {
        title = (h1 ? h1[1] : trimmed).replace(/[*_`]/g, '').trim().slice(0, 200);
        titleIdx = i;
        continue;
      }
    }
    if (date === null && i - titleIdx <= 4 && trimmed && !inTranscript) {
      const d = parseDateLine(trimmed);
      if (d !== null) {
        date = d;
        continue;
      }
    }
    if (TRANSCRIPT_HEAD.test(trimmed)) {
      inTranscript = true;
      continue;
    }
    if (inTranscript) {
      if (/^#{1,6}\s+/.test(trimmed) && !GRANOLA_LINE.test(trimmed)) {
        inTranscript = false;
        notes.push(line);
        continue;
      }
      if (!trimmed) continue;
      const m = GRANOLA_LINE.exec(trimmed);
      if (m) segs.push({ speaker: m[2].trim(), startMs: m[1] ? clockToMs(m[1]) : null, endMs: null, text: m[3].trim() });
      else if (segs.length) segs[segs.length - 1].text += ` ${trimmed}`;
      continue;
    }
    notes.push(line);
  }
  // Untimed transcripts get a relative timeline so the transcript still reads in order.
  if (segs.length && segs.every((s) => s.startMs === null)) {
    let t = 0;
    for (const s of segs) {
      s.startMs = t;
      s.endMs = t + estimateMs(s.text);
      t = s.endMs;
    }
    warnings.push('The transcript has no timestamps; times are estimated from the text.');
  } else fillEnds(segs.filter((s) => s.startMs !== null));
  const notesMarkdown = notes.join('\n').replace(/\n{3,}/g, '\n\n').trim() || null;
  if (!segs.length && !notesMarkdown) warnings.push('No notes or transcript were found in this file.');
  return {
    sourceApp: 'granola',
    format,
    title: title || stem(filename),
    date,
    durationMs: segs.length ? lastEnd(segs) : null,
    segments: segs.filter((s) => s.startMs !== null),
    notesMarkdown,
    warnings,
  };
}

// ───────────────────────── DOCX ─────────────────────────
const XML_ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decodeXml = (s: string) => s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (_, e: string) => (e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (XML_ENT[e] ?? '')));

/** Paragraph text of word/document.xml (tabs → two spaces, breaks → newline). */
export function docxXmlToText(xml: string): string {
  const paras = xml.split(/<\/w:p>/);
  const out: string[] = [];
  for (const p of paras) {
    let t = '';
    const re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>|<w:br\/>|<w:cr\/>/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(p))) {
      if (m[0] === '<w:tab/>') t += '  ';
      else if (m[0] === '<w:br/>' || m[0] === '<w:cr/>') t += '\n';
      else t += decodeXml(m[1]);
    }
    out.push(t);
  }
  return out.join('\n');
}

export function readDocx(buf: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buf, { lazyEntries: true }, (err, zip) => {
      if (err || !zip) return reject(new Error('docx_unreadable'));
      let found = false;
      zip.on('entry', (entry: yauzl.Entry) => {
        if (entry.fileName !== 'word/document.xml') return zip.readEntry();
        found = true;
        if (entry.uncompressedSize > 50 * 1024 * 1024) return reject(new Error('docx_too_large'));
        zip.openReadStream(entry, (e2, stream) => {
          if (e2 || !stream) return reject(new Error('docx_unreadable'));
          const chunks: Buffer[] = [];
          stream.on('data', (c: Buffer) => chunks.push(c));
          stream.on('end', () => {
            zip.close();
            resolve(docxXmlToText(Buffer.concat(chunks).toString('utf8')));
          });
          stream.on('error', () => reject(new Error('docx_unreadable')));
        });
      });
      zip.on('end', () => {
        if (!found) reject(new Error('docx_no_document'));
      });
      zip.on('error', () => reject(new Error('docx_unreadable')));
      zip.readEntry();
    });
  });
}

// ───────────────────────── Detection + fingerprint ─────────────────────────
export function detectSource(format: MigrationFormat, text: string, hint?: SourceApp | null): SourceApp {
  if (hint) return hint;
  if (format === 'srt' || format === 'docx') return 'otter';
  if (format === 'md') return 'granola';
  return looksLikeOtterText(text) ? 'otter' : 'granola';
}

export async function parseExport(filename: string, data: Buffer, hint?: SourceApp | null): Promise<ParsedDoc> {
  const format = formatOf(filename);
  if (!format) throw new Error('unsupported_format');
  const text = format === 'docx' ? await readDocx(data) : data.toString('utf8');
  const source = detectSource(format, text, hint);
  if (format === 'srt') return parseSrt(text, filename);
  if (source === 'otter') return parseOtterText(text, filename, format);
  return parseGranola(text, filename, format);
}

const normText = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Content fingerprint for duplicate-safe migration: the same meeting exported twice (TXT and DOCX, or the
 * same file re-uploaded under another name) yields the same fingerprint. Titles are excluded on purpose.
 */
export function fingerprint(doc: ParsedDoc): string {
  const body = normText([doc.segments.map((s) => s.text).join(' '), doc.notesMarkdown ?? ''].join(' '));
  const day = doc.date ? new Date(doc.date).toISOString().slice(0, 10) : '';
  const basis = body ? `${doc.sourceApp}|${day}|${body}` : `${doc.sourceApp}|${day}|title:${normText(doc.title)}`;
  return crypto.createHash('sha256').update(basis).digest('hex');
}
