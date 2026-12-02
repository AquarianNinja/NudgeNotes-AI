import { describe, expect, it } from 'vitest';
import archiver from 'archiver';
import { db } from '@/server/db';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { listSpeakers } from '@/server/services/cs02-core/speakers';
import { getSegments } from '@/server/services/cs02-core/segments';
import { currentVersion, versionContent } from '@/server/services/cs02-core/versioning';
import type { NotesContent } from '@/lib/contracts';
import { fingerprint, parseExport, parseGranola, parseOtterText, parseSrt } from '@/server/services/cs06-media/migration/parsers';
import { batchView, commitMigration, previewMigration, runMigrationJob, suggestGroups } from '@/server/services/cs06-media/migration/studio';
import { makeMeeting, makeUser } from '../helpers/factories';
import { jobCtx } from './media-helpers';

const OTTER_TXT = `Weekly Acme sync

Ada Lovelace  0:00
Morning everyone, let's start with the roadmap.

Speaker 2  0:12
Sounds good. The beta ships on Friday.
We still need the pricing page.

Ada Lovelace  1:02:03
Great, thanks.

Transcribed by https://otter.ai
`;

const OTTER_SRT = `1
00:00:01,000 --> 00:00:03,500
Ada Lovelace: Morning everyone,

2
00:00:03,600 --> 00:00:05,000
Ada Lovelace: let's start.

3
00:00:06,000 --> 00:00:08,000
Bo: Sounds good.
`;

const GRANOLA_MD = `# Acme – Pricing review
Date: 2025-03-04

## Decisions
- Launch the Pro tier in April

## Action items
- Bo to draft the pricing page

## Transcript
Me: Shall we look at the numbers?
Them: Yes, the margins work at twenty dollars.
`;

function docx(paragraphs: string[]): Promise<Buffer> {
  const xml = `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs
    .map((p) => `<w:p><w:r><w:t xml:space="preserve">${p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/  /g, '</w:t></w:r><w:r><w:tab/><w:t xml:space="preserve">')}</w:t></w:r></w:p>`)
    .join('')}</w:body></w:document>`;
  return new Promise((resolve, reject) => {
    const a = archiver('zip');
    const chunks: Buffer[] = [];
    a.on('data', (c: Buffer) => chunks.push(c));
    a.on('end', () => resolve(Buffer.concat(chunks)));
    a.on('error', reject);
    a.append('<?xml version="1.0"?><Types/>', { name: '[Content_Types].xml' });
    a.append(xml, { name: 'word/document.xml' });
    void a.finalize();
  });
}

describe('[APP07-F051] Otter and Granola export parsers', () => {
  it('parses Otter TXT speaker turns with timestamps (h:mm:ss), multi-line text and drops the footer', () => {
    const d = parseOtterText(OTTER_TXT, 'weekly.txt');
    expect(d.sourceApp).toBe('otter');
    expect(d.title).toBe('Weekly Acme sync');
    expect(d.segments.map((s) => [s.speaker, s.startMs, s.text])).toEqual([
      ['Ada Lovelace', 0, "Morning everyone, let's start with the roadmap."],
      ['Speaker 2', 12_000, 'Sounds good. The beta ships on Friday. We still need the pricing page.'],
      ['Ada Lovelace', 3_723_000, 'Great, thanks.'],
    ]);
    expect(d.segments[0].endMs).toBe(12_000);
    expect(d.segments.some((s) => /otter\.ai/.test(s.text))).toBe(false);
  });

  it('parses Otter SRT and joins short cues of the same speaker', () => {
    const d = parseSrt(OTTER_SRT, 'call.srt');
    expect(d.segments).toEqual([
      { speaker: 'Ada Lovelace', startMs: 1000, endMs: 5000, text: "Morning everyone, let's start." },
      { speaker: 'Bo', startMs: 6000, endMs: 8000, text: 'Sounds good.' },
    ]);
  });

  it('reads Otter DOCX paragraphs and fingerprints it the same as the TXT export of that meeting', async () => {
    const buf = await docx(OTTER_TXT.split('\n'));
    const d = await parseExport('weekly.docx', buf);
    expect(d.format).toBe('docx');
    expect(d.segments).toHaveLength(3);
    expect(fingerprint(d)).toBe(fingerprint(parseOtterText(OTTER_TXT, 'other-name.txt')));
  });

  it('parses Granola Markdown into notes + an estimated-time transcript', () => {
    const d = parseGranola(GRANOLA_MD, 'pricing.md', 'md');
    expect(d.sourceApp).toBe('granola');
    expect(d.title).toBe('Acme – Pricing review');
    expect(new Date(d.date!).toISOString().slice(0, 10)).toBe('2025-03-04');
    expect(d.notesMarkdown).toContain('Launch the Pro tier in April');
    expect(d.notesMarkdown).not.toContain('Shall we look');
    expect(d.segments.map((s) => s.speaker)).toEqual(['Me', 'Them']);
    expect(d.segments[1].startMs).toBe(d.segments[0].endMs);
    expect(d.warnings.join(' ')).toMatch(/estimated/);
  });
});

describe('[APP07-F051] Migration Studio — preview, bulk import, duplicate-safe, private by default', () => {
  it('imports selected files as migrated meetings, keeps speaker names, and never duplicates on re-run or re-upload', async () => {
    const u = makeUser({ name: 'Grace Hopper' });
    const existing = makeMeeting(u.id, { title: 'Old' });
    db().run("UPDATE meetings SET client = 'Acme' WHERE id = ?", [existing.id]);
    const preview = await previewMigration(u.id, [
      { name: 'weekly.txt', data: Buffer.from(OTTER_TXT) },
      { name: 'weekly-copy.docx', data: await docx(OTTER_TXT.split('\n')) },
      { name: 'pricing.md', data: Buffer.from(GRANOLA_MD) },
      { name: 'empty.txt', data: Buffer.from('   ') },
    ]);
    const byName = Object.fromEntries(preview.items.map((i) => [i.filename, i]));
    expect(byName['weekly.txt'].status).toBe('ready');
    expect(byName['weekly-copy.docx'].status).toBe('duplicate'); // same meeting as the TXT, same batch
    expect(byName['empty.txt'].status).toBe('failed');
    expect(byName['pricing.md']).toMatchObject({ status: 'ready', sourceApp: 'granola', hasNotes: true });
    // Grouping suggestion from an existing client value (OQ-48: suggestions only).
    expect(byName['pricing.md'].suggestion).toMatchObject({ client: 'Acme' });

    const ids = preview.items.filter((i) => i.status === 'ready').map((i) => i.id);
    const { jobId } = commitMigration({ ownerId: u.id, batchId: preview.id, itemIds: ids, groups: { [byName['pricing.md'].id]: { client: 'Acme' } }, requestId: 'req-00000001' });
    const ctx = jobCtx('media.migrate', { batchId: preview.id }, u.id, null, jobId);
    await runMigrationJob(ctx);
    const view = batchView(preview.id, u.id);
    expect(view.status).toBe('completed');
    expect(view.counts.imported).toBe(2);

    const otter = getMeeting(view.items.find((i) => i.filename === 'weekly.txt')!.meetingId!)!;
    expect(otter).toMatchObject({ source: 'migrated', source_detail: 'Otter', title: 'Weekly Acme sync', title_source: 'user' });
    const t = currentVersion(otter.id, 'transcript')!;
    expect(t.version.origin).toBe('import');
    expect(getSegments(t.version.id)).toHaveLength(3);
    const labels = listSpeakers(otter.id).map((s) => s.display_label).sort();
    // Real names from the export are kept; generic "Speaker N" labels stay automatic.
    expect(labels).toEqual(['Ada Lovelace', 'Speaker 2']);

    const granola = getMeeting(view.items.find((i) => i.filename === 'pricing.md')!.meetingId!)!;
    expect(granola.client).toBe('Acme');
    const notes = versionContent<NotesContent>(currentVersion(granola.id, 'notes')!.version)!;
    expect(notes.sections[0].markdown).toContain('Pro tier');
    // "Me" becomes the owner's name; "Them" stays an automatic label.
    expect(listSpeakers(granola.id).map((s) => s.display_label)).toContain('Grace Hopper');

    // Private by default and no automatic AI: no shares, no notes generation jobs.
    expect(db().get<{ n: number }>("SELECT COUNT(*) AS n FROM jobs WHERE kind = 'notes.generate' AND user_id = ?", [u.id])!.n).toBe(0);

    // Resumable/idempotent: re-running the job imports nothing new.
    await runMigrationJob(ctx);
    expect(db().get<{ n: number }>("SELECT COUNT(*) AS n FROM meetings WHERE owner_id = ? AND source = 'migrated'", [u.id])!.n).toBe(2);

    // A later batch with the same export is flagged as a duplicate of the existing meeting.
    const later = await previewMigration(u.id, [{ name: 'weekly (1).txt', data: Buffer.from(OTTER_TXT) }]);
    expect(later.items[0]).toMatchObject({ status: 'duplicate', meetingId: otter.id });
  });

  it('suggests a shared project for recurring title prefixes', () => {
    const s = suggestGroups(
      [
        { id: 'a', title: 'Falcon - kickoff' },
        { id: 'b', title: 'Falcon - design review' },
        { id: 'c', title: 'Lunch' },
      ],
      { projects: [], clients: [] },
    );
    expect(s.get('a')).toMatchObject({ project: 'Falcon' });
    expect(s.get('b')).toMatchObject({ project: 'Falcon' });
    expect(s.has('c')).toBe(false);
  });
});
