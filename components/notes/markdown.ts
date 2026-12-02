/**
 * NotesContent → Markdown / plain text (APP01-F022 output, reused by search indexing, exports and copies).
 * Speaker tokens are resolved for the given audience. Pure — safe on server and client.
 */
import type { NoteItem, NoteSection, NotesContent } from '@/lib/contracts';
import { formatClock } from '@/lib/format';
import { resolveSpeakerTokens } from './tokens';

export interface NotesMarkdownOptions {
  labelFor: (speakerId: string) => string | undefined;
  /** Adds "(▶ 12:03)" evidence references when a meeting id is given. */
  evidenceLinkBase?: string | null;
  includeNotEstablished?: boolean;
}

const STATUS_NOTE: Record<string, string> = {
  not_established: ' _(not established in the transcript)_',
  unresolved: ' _(left unresolved)_',
};

export function itemLine(item: NoteItem, o: NotesMarkdownOptions): string {
  const text = resolveSpeakerTokens(item.text, o.labelFor);
  const owner = item.ownerSpeakerId ? o.labelFor(item.ownerSpeakerId) ?? 'Unknown speaker' : item.ownerText ?? null;
  const bits: string[] = [];
  if (owner && (item.kind === 'action' || item.kind === 'deadline')) bits.push(`owner: ${owner}`);
  if (item.due) bits.push(`due: ${item.due}`);
  const meta = bits.length ? ` — ${bits.join(' · ')}` : '';
  const status = item.status ? (STATUS_NOTE[item.status] ?? '') : '';
  const box = item.kind === 'checklist' ? (item.covered ? '☑ ' : '☐ ') : item.kind === 'action' ? '[ ] ' : '';
  const ev =
    o.evidenceLinkBase && item.evidence.length
      ? ' ' + item.evidence.slice(0, 3).map((e) => `[▶ ${formatClock(e.startMs)}](${o.evidenceLinkBase}?t=${e.startMs})`).join(' ')
      : '';
  return `- ${box}${text}${meta}${status}${ev}`;
}

export function sectionToMarkdown(section: NoteSection, o: NotesMarkdownOptions): string {
  const parts = [`## ${section.title}`];
  const md = resolveSpeakerTokens(section.markdown ?? '', o.labelFor).trim();
  if (md) parts.push(md);
  if (section.score) parts.push(`**${section.score.covered} of ${section.score.total} covered**`);
  if (section.items?.length) parts.push(section.items.map((i) => itemLine(i, o)).join('\n'));
  if (!md && !section.items?.length) parts.push('_Nothing established in the transcript for this section._');
  return parts.join('\n\n');
}

export function notesToMarkdown(content: NotesContent, o: NotesMarkdownOptions, title?: string): string {
  const out: string[] = [];
  if (title) out.push(`# ${title}`);
  if (content.summary) out.push(resolveSpeakerTokens(content.summary, o.labelFor));
  for (const s of content.sections) out.push(sectionToMarkdown(s, o));
  if (o.includeNotEstablished !== false && content.notEstablished?.length) {
    out.push(`## Not established\n\n${content.notEstablished.map((n) => `- ${resolveSpeakerTokens(n, o.labelFor)}`).join('\n')}`);
  }
  return out.join('\n\n').trim() + '\n';
}

/** Plain text for the keyword index (no markdown syntax, no links). */
export function notesToPlainText(content: NotesContent, labelFor: NotesMarkdownOptions['labelFor']): string {
  const lines: string[] = [resolveSpeakerTokens(content.summary ?? '', labelFor)];
  for (const s of content.sections) {
    lines.push(s.title);
    if (s.markdown) lines.push(resolveSpeakerTokens(s.markdown, labelFor).replace(/[#*_>`[\]()]/g, ' '));
    for (const i of s.items ?? []) lines.push(resolveSpeakerTokens(i.text, labelFor));
  }
  return lines.join('\n').replace(/[ \t]+/g, ' ').trim();
}
