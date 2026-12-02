import 'server-only';
import { z } from 'zod';
import { db } from '@/server/db';
import { loadOwnedMeeting, loadNotes, meetingInfo, resolveContactChoice, speakerLabeller } from './content';
import { documentMarkdown, recordExport } from './export-service';
import { markdownToSafeHtml } from './formats/html';
import type { DocSection } from './formats/markdown';

/**
 * Copy complete meeting as Markdown (APP01-F023.1) and the Copy All quick action (APP01-F023,
 * from APP07-F029). Rich clipboard: text/html (sanitised) + text/plain (Markdown) — APP01-F023.2.
 * "Include My Thoughts" is owner-only and OFF by default for every copy.
 */
export const COPY_PARTS = ['info', 'keyMoments', 'userNotes', 'summary', 'notes', 'actions', 'transcript'] as const;

export const CopyRequest = z.object({
  parts: z.array(z.enum(COPY_PARTS)).min(1).max(7).default(['info', 'userNotes', 'summary', 'notes', 'transcript']),
  includeThoughts: z.boolean().default(false),
  keyMoments: z.boolean().optional(),
  contactNames: z.enum(['contact', 'speaker_n']).optional(),
  youLabels: z.boolean().default(false),
  includeNames: z.boolean().default(true),
  includeTimestamps: z.boolean().default(true),
});
export type CopyRequest = z.infer<typeof CopyRequest>;

/** Tab → parts mapping for the Cmd/Ctrl+C shortcut (APP01-F023.2). */
export const TAB_PARTS: Record<string, DocSection[]> = {
  summary: ['summary', 'notes'],
  transcript: ['transcript'],
  actions: ['actions'],
  all: ['info', 'userNotes', 'summary', 'notes', 'transcript'],
};

export function copyMeeting(userId: string, meetingId: string, req: CopyRequest) {
  const m = loadOwnedMeeting(userId, meetingId);
  const needsLabels = req.parts.some((p) => p === 'transcript' || p === 'notes' || p === 'actions' || p === 'info');
  const contact = needsLabels ? resolveContactChoice(userId, meetingId, req.contactNames) : 'speaker_n';
  const owner = db().get<{ display_name: string }>('SELECT display_name FROM users WHERE id = ?', [m.owner_id]);
  const labelFor = speakerLabeller(m.id, owner?.display_name ?? '', { contactNames: contact, youLabels: req.youLabels });
  const notes = loadNotes(m);
  const info = meetingInfo(m, labelFor, notes?.content.templateName ?? null);
  const sections: DocSection[] = [...req.parts];
  // Key moments are an explicit part of a copy (default off unless chosen, APP01-F023.4).
  const keyMoments = req.keyMoments ?? sections.includes('keyMoments');
  const markdown = documentMarkdown(
    { m, info, labelFor, line: { includeNames: req.includeNames, includeTimestamps: req.includeTimestamps }, contact, audience: 'me' },
    { includeThoughts: req.includeThoughts, keyMoments, youLabels: req.youLabels },
    sections,
  );
  const html = markdownToSafeHtml(markdown);
  recordExport({
    ownerId: userId,
    meetingId: m.id,
    kind: 'copy',
    formats: ['md', 'html'],
    parts: [...sections, ...(req.includeThoughts ? ['thoughts'] : [])],
    audience: 'me',
    bytes: Buffer.byteLength(markdown),
    options: { contactNames: contact, includeThoughts: req.includeThoughts, youLabels: req.youLabels },
  });
  return { markdown, html, plain: markdown, includesThoughts: req.includeThoughts, contactNames: contact };
}
