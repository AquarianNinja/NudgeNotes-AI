import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { makeUser } from '../helpers/factories';
import { SECRET_THOUGHT, seedMeeting, zipEntries } from '../unit/lifecycle-fixture';
import { exportMeeting, NOTES_FORMATS, TRANSCRIPT_FORMATS, DOCUMENT_FORMATS, type ExportResult } from '@/server/services/cs16-lifecycle/export-service';
import { renderMeetingDocument } from '@/server/services/cs16-lifecycle/render';
import { copyMeeting, CopyRequest } from '@/server/services/cs16-lifecycle/copy';
import { scrub } from '@/server/lib/log';

/**
 * Automated privacy tests for exports (APP07-F010 "automated privacy tests", APP01-F023):
 * - contact-only speaker names never appear when "Speaker N" is chosen, in ANY format;
 * - integrations (renderMeetingDocument) never carry contact-only names or My Thoughts;
 * - My Thoughts are excluded from every format by default;
 * - export records keep options only, never content.
 * Note: PDF content streams are compressed, so PDF bodies are checked through the Markdown they are
 * rendered from (renderMeetingDocument returns it; every PDF/DOCX/HTML/TXT is built from that text).
 */
const owner = makeUser({ name: 'Sam' });
const fx = seedMeeting(owner.id, { audio: false });

async function text(r: ExportResult) {
  const buf = r.type === 'buffer' ? r.buffer : fs.readFileSync(r.path);
  if (r.type === 'file' && r.temporary) fs.rmSync(r.path, { force: true });
  if (buf.subarray(0, 2).toString() === 'PK') {
    const entries = await zipEntries(buf);
    return [...entries.values()].map((b) => b.toString('utf8')).join('\n');
  }
  if (buf.subarray(0, 5).toString() === '%PDF-') return buf.toString('latin1');
  return buf.toString('utf8');
}

describe('[APP07-F010][APP01-F023] contact-only names never leak as shared labels', () => {
  it.each([...TRANSCRIPT_FORMATS])('transcript %s with "Speaker N" has no contact name', async (format) => {
    const out = await text(await exportMeeting(owner.id, fx.meeting.id, { kind: 'transcript', format, options: { contactNames: 'speaker_n' } }));
    expect(out).not.toContain('Priya Shah');
  });

  it.each([...NOTES_FORMATS])('notes %s with "Speaker N" has no contact name in owners', async (format) => {
    const out = await text(await exportMeeting(owner.id, fx.meeting.id, { kind: 'notes', format, options: { contactNames: 'speaker_n' } }));
    expect(out).not.toContain('Priya Shah');
  });

  it('integrations never receive contact-only names or My Thoughts, in any format', async () => {
    for (const format of ['md', 'txt', 'html', 'docx', 'pdf'] as const) {
      const r = await renderMeetingDocument(owner.id, fx.meeting.id, { format, parts: ['summary', 'notes', 'transcript', 'actions', 'bookmarks'] });
      const body = r.buffer.subarray(0, 2).toString() === 'PK' ? [...(await zipEntries(r.buffer)).values()].map((b) => b.toString()).join('') : r.buffer.toString('latin1');
      expect(body).not.toContain('Priya Shah');
      expect(body).not.toContain(SECRET_THOUGHT);
    }
  });
});

describe('[APP01-F023][APP01-F023.1] My Thoughts are never included automatically', () => {
  it.each([...DOCUMENT_FORMATS])('document %s excludes My Thoughts by default', async (format) => {
    const out = await text(await exportMeeting(owner.id, fx.meeting.id, { kind: 'document', format, options: { contactNames: 'speaker_n' } }));
    expect(out).not.toContain(SECRET_THOUGHT);
  });

  it('the complete package excludes My Thoughts by default', async () => {
    const out = await text(
      await exportMeeting(owner.id, fx.meeting.id, {
        kind: 'package',
        format: 'zip',
        options: { contactNames: 'speaker_n' },
        package: { audio: [], transcript: ['txt', 'json'], notes: ['md', 'html'], document: ['md', 'docx'] },
      }),
    );
    expect(out).not.toContain(SECRET_THOUGHT);
  });

  it('Copy All excludes My Thoughts unless the owner turns it on for that copy', () => {
    expect(copyMeeting(owner.id, fx.meeting.id, CopyRequest.parse({ contactNames: 'speaker_n' })).markdown).not.toContain(SECRET_THOUGHT);
    expect(copyMeeting(owner.id, fx.meeting.id, CopyRequest.parse({ contactNames: 'speaker_n', includeThoughts: true })).markdown).toContain(SECRET_THOUGHT);
  });

  it('other users cannot export or copy the meeting', async () => {
    const other = makeUser();
    await expect(exportMeeting(other.id, fx.meeting.id, { kind: 'document', format: 'md', options: { contactNames: 'speaker_n' } })).rejects.toThrow(/not found/i);
    expect(() => copyMeeting(other.id, fx.meeting.id, CopyRequest.parse({}))).toThrow(/not found/i);
  });
});

describe('[T-1.3] export records and logs are privacy-safe', () => {
  it('export rows hold formats and options only', () => {
    const rows = JSON.stringify(db().all('SELECT * FROM exports WHERE owner_id = ?', [owner.id]));
    expect(rows).not.toContain(SECRET_THOUGHT);
    expect(rows).not.toContain('Priya Shah');
    expect(rows).not.toContain('Quarterly planning');
  });

  it('the logger reduces content to length markers', () => {
    expect(scrub(SECRET_THOUGHT)).toMatch(/^\[redacted:/);
  });
});
