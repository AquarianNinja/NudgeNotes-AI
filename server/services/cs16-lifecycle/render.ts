import 'server-only';
import { db } from '@/server/db';
import { loadNotes, loadOwnedMeeting, meetingInfo, speakerLabeller } from './content';
import { documentMarkdown, fileName, recordExport, renderMarkdownAs } from './export-service';
import type { DocSection } from './formats/markdown';

/**
 * INTERFACE (owned by CS-16): render a meeting document for export/integrations (APP01-F023).
 * Used by built-in destinations (Notion, Google Docs — CS-19). My Thoughts never included automatically.
 *
 * Integrations are treated as "shared with others": owner-only contact names are replaced by their
 * automatic "Speaker N" labels (APP07-F010 — no leaks via integrations), "(You)" labels are dropped,
 * and Key moments appear only when the caller asks for the 'bookmarks' part (APP01-F023.4).
 */
export type DocFormat = 'md' | 'txt' | 'html' | 'docx' | 'pdf';
export type DocPart = 'summary' | 'notes' | 'transcript' | 'actions' | 'bookmarks';

const PART_TO_SECTION: Record<DocPart, DocSection> = {
  summary: 'summary',
  notes: 'notes',
  transcript: 'transcript',
  actions: 'actions',
  bookmarks: 'keyMoments',
};

const MIME: Record<DocFormat, string> = {
  md: 'text/markdown; charset=utf-8',
  txt: 'text/plain; charset=utf-8',
  html: 'text/html; charset=utf-8',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pdf: 'application/pdf',
};

export async function renderMeetingDocument(
  userId: string,
  meetingId: string,
  opts: { format: DocFormat; parts: DocPart[] },
): Promise<{ buffer: Buffer; mime: string; filename: string; title: string; markdown: string }> {
  const m = loadOwnedMeeting(userId, meetingId);
  const owner = db().get<{ display_name: string }>('SELECT display_name FROM users WHERE id = ?', [m.owner_id]);
  const labelFor = speakerLabeller(m.id, owner?.display_name ?? '', { contactNames: 'speaker_n', youLabels: false });
  const notes = loadNotes(m);
  const info = meetingInfo(m, labelFor, notes?.content.templateName ?? null);
  const parts = opts.parts.length ? opts.parts : (['summary', 'notes', 'actions'] as DocPart[]);
  const sections: DocSection[] = ['info', ...parts.map((p) => PART_TO_SECTION[p])];
  const markdown = documentMarkdown(
    { m, info, labelFor, line: { includeNames: true, includeTimestamps: true }, contact: 'speaker_n', audience: 'others' },
    { includeThoughts: false, keyMoments: parts.includes('bookmarks') },
    sections,
  );
  const buffer = await renderMarkdownAs(opts.format, info.title, markdown, m.language);
  recordExport({
    ownerId: userId,
    meetingId: m.id,
    kind: 'integration',
    formats: [opts.format],
    parts,
    audience: 'others',
    bytes: buffer.length,
    options: { contactNames: 'speaker_n', includeThoughts: false },
  });
  return { buffer, mime: MIME[opts.format], filename: fileName(undefined, info, 'Meeting', opts.format), title: info.title, markdown };
}
