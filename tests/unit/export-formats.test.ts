import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { db } from '@/server/db';
import { makeUser } from '../helpers/factories';
import { CARD, SECRET_THOUGHT, seedMeeting, zipEntries } from './lifecycle-fixture';
import { exportMeeting, fileName, previewExport, saveExportPrefs, getExportPrefs, type ExportRequest, type ExportResult } from '@/server/services/cs16-lifecycle/export-service';
import { copyMeeting, CopyRequest } from '@/server/services/cs16-lifecycle/copy';
import { renderMeetingDocument } from '@/server/services/cs16-lifecycle/render';
import { probeDurationMs } from '@/server/services/cs16-lifecycle/ffmpeg';
import { srtTime, vttTime } from '@/server/services/cs16-lifecycle/formats/transcript';
import { toWinAnsi } from '@/server/services/cs16-lifecycle/formats/pdf';
import { updateSettings } from '@/server/services/cs01-identity/settings';

const owner = makeUser({ name: 'Sam' });
const fx = seedMeeting(owner.id);

async function bytesOf(r: ExportResult) {
  if (r.type === 'buffer') return r.buffer;
  const b = fs.readFileSync(r.path);
  if (r.temporary) fs.rmSync(r.path, { force: true });
  return b;
}

async function run(req: ExportRequest) {
  return bytesOf(await exportMeeting(owner.id, fx.meeting.id, req));
}

const speakerN = { contactNames: 'speaker_n' as const };

describe('[APP01-F023] transcript export formats', () => {
  it('SRT and VTT use exact timing formats', async () => {
    expect(srtTime(3_723_456)).toBe('01:02:03,456');
    expect(vttTime(61_005)).toBe('00:01:01.005');
    const srt = (await run({ kind: 'transcript', format: 'srt', options: speakerN })).toString('utf8');
    expect(srt).toMatch(/^1\n\d{2}:\d{2}:\d{2},\d{3} --> \d{2}:\d{2}:\d{2},\d{3}\n/);
    expect(srt.split('\n\n').filter(Boolean).length).toBeGreaterThanOrEqual(3);
    const vtt = (await run({ kind: 'transcript', format: 'vtt', options: speakerN })).toString('utf8');
    expect(vtt.startsWith('WEBVTT\n\n')).toBe(true);
    expect(vtt).toMatch(/\n?\d{2}:\d{2}:\d{2}\.\d{3} --> \d{2}:\d{2}:\d{2}\.\d{3}\n<v Speaker 2>/);
  });

  it('TXT, Markdown, CSV and JSON carry speakers, timestamps and channels; names/timestamps are optional', async () => {
    const txt = (await run({ kind: 'transcript', format: 'txt', options: speakerN })).toString('utf8');
    expect(txt).toContain('[00:02] Speaker 2:');
    const bare = (await run({ kind: 'transcript', format: 'txt', options: { ...speakerN, includeNames: false, includeTimestamps: false } })).toString('utf8');
    expect(bare).not.toContain('Speaker 2');
    expect(bare).not.toMatch(/\[\d{2}:\d{2}\]/);
    const md = (await run({ kind: 'transcript', format: 'md', options: speakerN })).toString('utf8');
    expect(md).toContain('## Transcript');
    const csv = (await run({ kind: 'transcript', format: 'csv', options: speakerN })).toString('utf8');
    const lines = csv.replace(/^﻿/, '').trim().split('\r\n');
    expect(lines[0]).toBe('start,end,speaker,channel,text');
    expect(lines).toHaveLength(4);
    // Formula-injection guard: "= 40k" text cell stays text.
    expect(csv).not.toMatch(/,=/);
    const json = JSON.parse((await run({ kind: 'transcript', format: 'json', options: speakerN })).toString('utf8'));
    expect(json.segments).toHaveLength(3);
    expect(json.channels).toEqual([{ id: 'ch1', label: 'Mic' }]);
    expect(json.speakers.map((s: { label: string }) => s.label).sort()).toEqual(['Sam', 'Speaker 2']);
    expect(json.segments[1]).toMatchObject({ startMs: 2000, endMs: 4000, start: '00:00:02.000', channelId: 'ch1', speaker: 'Speaker 2' });
  });

  it('original or corrected version can be chosen', async () => {
    const corrected = (await run({ kind: 'transcript', format: 'txt', options: speakerN })).toString('utf8');
    const original = (await run({ kind: 'transcript', format: 'txt', options: { ...speakerN, transcriptVersion: 'original' } })).toString('utf8');
    expect(corrected).toContain('Welcome everyone');
    expect(original).toContain('welcome everyone');
  });

  it('DOCX parses back (word/document.xml) and keeps headings', async () => {
    const docx = await run({ kind: 'transcript', format: 'docx', options: speakerN });
    const entries = await zipEntries(docx);
    const xml = entries.get('word/document.xml')!.toString('utf8');
    expect(xml).toContain('Welcome everyone to the planning call.');
    expect(xml).toMatch(/w:pStyle w:val="Heading1"|w:val="Title"/);
  });

  it('XLSX parses back with columns A timestamp, B speaker, C words, D actions taken (OQ-15 noted)', async () => {
    const buf = await run({ kind: 'transcript', format: 'xlsx', options: speakerN });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
    const ws = wb.getWorksheet('Transcript')!;
    expect(ws.getRow(1).values).toEqual([undefined, 'Timestamp', 'Speaker', 'Words', 'Actions taken']);
    expect(ws.getCell('B3').value).toBe('Speaker 2');
    expect(ws.getCell('D4').value).toBe('Send the budget sheet');
    expect(ws.getCell('C4').value).toBe('Great, let us agree the budget = 40k.');
    expect(String(wb.getWorksheet('About')!.getCell('B5').value)).toContain('OQ-15');
  });

  it('PDF is a valid PDF document', async () => {
    const pdf = await run({ kind: 'transcript', format: 'pdf', options: speakerN });
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.subarray(-8).toString()).toContain('%%EOF');
    expect(toWinAnsi('Café – “ok” ✓ 日本').replaced).toBe(2);
  });
});

describe('[APP01-F023] summary + detailed notes formats preserve template structure', () => {
  it('Markdown, HTML (sanitised), TXT, DOCX and PDF', async () => {
    const md = (await run({ kind: 'notes', format: 'md', options: speakerN })).toString('utf8');
    expect(md.indexOf('## Summary')).toBeLessThan(md.indexOf('## Detailed notes'));
    expect(md.indexOf('### Decisions')).toBeLessThan(md.indexOf('### Discussion'));
    const html = (await run({ kind: 'notes', format: 'html', options: speakerN })).toString('utf8');
    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain('<h3>Decisions</h3>');
    expect(html).not.toContain('<script>');
    expect(html).not.toMatch(/#[0-9a-f]{6}\b/i);
    const txt = (await run({ kind: 'notes', format: 'txt', options: speakerN })).toString('utf8');
    expect(txt).toContain('SUMMARY');
    const docx = await zipEntries(await run({ kind: 'notes', format: 'docx', options: speakerN }));
    expect(docx.get('word/document.xml')!.toString()).toContain('Decisions');
    const pdf = await run({ kind: 'notes', format: 'pdf', options: speakerN });
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  });
});

describe('[APP01-F023][APP07-F010] privacy defaults', () => {
  it('requires a contact-name choice when owner-only labels exist and the setting is "ask"', async () => {
    await expect(exportMeeting(owner.id, fx.meeting.id, { kind: 'transcript', format: 'txt' })).rejects.toMatchObject({ code: 'contact_names_choice_required' });
    updateSettings(owner.id, { contactNameExportDefault: 'speaker_n' });
    const txt = (await run({ kind: 'transcript', format: 'txt' })).toString('utf8');
    expect(txt).toContain('Speaker 2');
    expect(txt).not.toContain('Priya Shah');
    updateSettings(owner.id, { contactNameExportDefault: 'ask' });
  });

  it('owner-only speaker labels are replaced by auto labels when chosen, kept when the owner chooses contact names', async () => {
    const auto = (await run({ kind: 'transcript', format: 'txt', options: { contactNames: 'speaker_n' } })).toString('utf8');
    expect(auto).not.toContain('Priya Shah');
    const named = (await run({ kind: 'transcript', format: 'txt', options: { contactNames: 'contact' } })).toString('utf8');
    expect(named).toContain('Priya Shah:');
  });

  it('no "(You)" labels by default', async () => {
    const txt = (await run({ kind: 'transcript', format: 'txt', options: speakerN })).toString('utf8');
    expect(txt).not.toContain('(You)');
    expect(txt).toContain('Sam:');
    const withYou = (await run({ kind: 'transcript', format: 'txt', options: { ...speakerN, youLabels: true } })).toString('utf8');
    expect(withYou).toContain('Sam (You):');
  });

  it('My Thoughts are never included automatically; only with explicit opt-in', async () => {
    const doc = (await run({ kind: 'document', format: 'md', options: speakerN })).toString('utf8');
    expect(doc).not.toContain(SECRET_THOUGHT);
    const opted = (await run({ kind: 'document', format: 'md', options: { ...speakerN, includeThoughts: true } })).toString('utf8');
    expect(opted).toContain(SECRET_THOUGHT);
    expect(opted).toContain('My Thoughts (private)');
  });
});

describe('[APP01-F023.4] Key moments bookmark digest', () => {
  it('opens Word/PDF/Markdown exports for yourself; off by default for exports shared with others', async () => {
    const mine = (await run({ kind: 'document', format: 'md', options: speakerN })).toString('utf8');
    expect(mine).toContain('## Key moments');
    expect(mine.indexOf('## Key moments')).toBeLessThan(mine.indexOf('## Summary'));
    expect(mine).toMatch(/\*\*00:04\*\* Budget decision — “Great, let us agree the budget = 40k\.”/);
    const shared = (await run({ kind: 'document', format: 'md', options: { ...speakerN, audience: 'others' } })).toString('utf8');
    expect(shared).not.toContain('## Key moments');
    const forced = (await run({ kind: 'document', format: 'md', options: { ...speakerN, audience: 'others', keyMoments: true } })).toString('utf8');
    expect(forced).toContain('## Key moments');
  });
});

describe('[APP01-F023] audio export', () => {
  it.each(['mp3', 'wav', 'm4a', 'flac'] as const)('%s converts with ffmpeg and keeps the duration', async (format) => {
    const r = await exportMeeting(owner.id, fx.meeting.id, { kind: 'audio', format });
    expect(r.type).toBe('file');
    if (r.type !== 'file') return;
    expect(r.filename.endsWith(`.${format}`)).toBe(true);
    const ms = await probeDurationMs(r.path);
    expect(ms).toBeGreaterThan(5500);
    expect(ms).toBeLessThan(6600);
    fs.rmSync(r.path, { force: true });
  });

  it('original is returned without conversion', async () => {
    const r = await exportMeeting(owner.id, fx.meeting.id, { kind: 'audio', format: 'original' });
    expect(r.type === 'file' && r.path).toBe(fx.assets.originalPath);
    expect(r.type === 'file' && r.temporary).toBe(false);
  });
});

describe('[APP01-F023] complete package ZIP, naming, previews, preferences', () => {
  it('builds a ZIP whose entries follow the customised naming pattern', async () => {
    const zip = await run({
      kind: 'package',
      format: 'zip',
      options: { ...speakerN, fileNamePattern: '{title} [{part}]' },
      package: { audio: ['mp3'], transcript: ['srt', 'docx'], notes: ['pdf'], document: ['md'] },
    });
    const entries = await zipEntries(zip);
    expect([...entries.keys()].sort()).toEqual(['Quarterly planning [Audio].mp3', 'Quarterly planning [Meeting].md', 'Quarterly planning [Notes].pdf', 'Quarterly planning [Transcript].docx', 'Quarterly planning [Transcript].srt'].sort());
  });

  it('file names are sanitised', () => {
    expect(fileName('{title}/{part}', { title: 'a:b*c?', startedAt: 0, id: 'x' }, 'Notes', 'md')).toBe('a b c Notes.md');
  });

  it('previews list files and content; preferences are saved', () => {
    const p = previewExport(owner.id, fx.meeting.id, { ...speakerN }, { audio: ['wav'], transcript: ['vtt'], notes: [], document: [] });
    expect(p.files.map((f) => f.name)).toHaveLength(2);
    expect(p.markdown).toContain('# Quarterly planning');
    expect(p.includesThoughts).toBe(false);
    saveExportPrefs(owner.id, { fileNamePattern: '{date} {part}', paragraphs: true });
    expect(getExportPrefs(owner.id)).toMatchObject({ fileNamePattern: '{date} {part}', paragraphs: true, youLabels: false });
  });

  it('every export is recorded as an external copy (formats only, never content) — export is free on every plan (APP02-F024)', () => {
    const rows = db().all<{ options_json: string; kind: string }>('SELECT * FROM exports WHERE meeting_id = ?', [fx.meeting.id]);
    expect(rows.length).toBeGreaterThan(5);
    expect(JSON.stringify(rows)).not.toContain(CARD);
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM credit_ledger WHERE user_id = ?', [owner.id])?.n).toBe(0);
  });
});

describe('[APP01-F023.1][APP01-F023.2] Copy All as Markdown with rich formatting', () => {
  it('copies a consistent headed order; My Thoughts OFF by default', () => {
    const out = copyMeeting(owner.id, fx.meeting.id, CopyRequest.parse({ contactNames: 'speaker_n' }));
    const md = out.markdown;
    const order = ['# Quarterly planning', '## Meeting information', '## My notes', '## Summary', '## Detailed notes', '## Transcript'].map((h) => md.indexOf(h));
    expect(order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1]))).toBe(true);
    expect(md).not.toContain(SECRET_THOUGHT);
    expect(md).not.toContain('(You)');
    expect(out.html).toContain('<h2>Summary</h2>');
    expect(out.html).not.toContain('<script>');
    const withThoughts = copyMeeting(owner.id, fx.meeting.id, CopyRequest.parse({ contactNames: 'speaker_n', includeThoughts: true, parts: ['summary'] }));
    expect(withThoughts.markdown).toContain(SECRET_THOUGHT);
    expect(withThoughts.markdown).not.toContain('## Transcript');
  });
});

describe('[APP01-F023] renderMeetingDocument interface (integrations)', () => {
  it('renders every DocFormat; never My Thoughts or contact-only names', async () => {
    for (const format of ['md', 'txt', 'html', 'docx', 'pdf'] as const) {
      const r = await renderMeetingDocument(owner.id, fx.meeting.id, { format, parts: ['summary', 'notes', 'transcript', 'actions', 'bookmarks'] });
      expect(r.buffer.length).toBeGreaterThan(100);
      expect(r.filename.endsWith(`.${format}`)).toBe(true);
      expect(r.markdown).not.toContain(SECRET_THOUGHT);
      expect(r.markdown).not.toContain('Priya Shah');
      expect(r.markdown).toContain('## Key moments');
    }
    const plain = await renderMeetingDocument(owner.id, fx.meeting.id, { format: 'md', parts: ['summary'] });
    expect(plain.markdown).not.toContain('## Key moments');
  });
});
