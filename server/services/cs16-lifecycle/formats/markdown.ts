import type { NoteItem, NotesContent } from '@/lib/contracts';
import { formatDuration } from '@/lib/format';
import type { ActionRow, KeyMoment, MeetingInfo, Thought, TranscriptBundle, UserNote } from '../content';
import { clock, type LineOptions } from './transcript';

/**
 * Meeting document → Markdown (APP01-F023, F023.1, F023.4). Markdown is the canonical intermediate:
 * HTML, DOCX and PDF are rendered from it so every format keeps the same headed order and the
 * notes template structure (section order, titles, item lists).
 */
export type DocSection = 'info' | 'keyMoments' | 'userNotes' | 'summary' | 'notes' | 'actions' | 'thoughts' | 'transcript';

/** Consistent headed order (APP01-F023.1). Key moments open the document (APP01-F023.4). */
export const SECTION_ORDER: DocSection[] = ['info', 'keyMoments', 'userNotes', 'summary', 'notes', 'actions', 'thoughts', 'transcript'];

export interface DocInput {
  info: MeetingInfo;
  sections: DocSection[];
  keyMoments?: KeyMoment[];
  userNotes?: UserNote[];
  notes?: NotesContent | null;
  actions?: ActionRow[];
  thoughts?: Thought[];
  transcript?: TranscriptBundle | null;
  line: LineOptions;
  labelFor: (speakerId: string | null) => string;
}

/** Escape text that came from speech so it is never interpreted as Markdown/HTML. */
export function escapeMd(s: string) {
  return s
    .replace(/([\\`*_{}[\]<>#|~])/g, '\\$1')
    .replace(/^(\s*)([-+])(\s)/, '$1\\$2$3')
    .replace(/^(\s*\d+)\.(\s)/, '$1\\.$2');
}

const SOURCE_LABEL: Record<string, string> = {
  browser: 'Browser recording',
  desktop: 'Desktop recording',
  phone: 'Phone recording',
  bot: 'Meeting bot',
  watch: 'Watch recording',
  imported: 'Imported file',
  migrated: 'Migrated',
};

function dateLine(at: number | null) {
  if (!at) return null;
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(at)) + ' UTC';
}

function itemLine(it: NoteItem, labelFor: DocInput['labelFor']) {
  const owner = it.ownerSpeakerId ? labelFor(it.ownerSpeakerId) : it.ownerText ?? null;
  const meta = [owner ? `Owner: ${escapeMd(owner)}` : null, it.due ? `Due: ${escapeMd(it.due)}` : null, it.status === 'not_established' ? 'Not established' : null]
    .filter(Boolean)
    .join(' · ');
  const box = it.kind === 'checklist' ? (it.covered ? '[x] ' : '[ ] ') : '';
  return `- ${box}${it.text}${meta ? ` — ${meta}` : ''}`;
}

export function notesMarkdown(notes: NotesContent, labelFor: DocInput['labelFor'], headingLevel = 3) {
  const h = '#'.repeat(headingLevel);
  const out: string[] = [];
  const summary = notes.summary?.trim() ?? '';
  for (const s of notes.sections) {
    if (s.kind === 'summary' && s.markdown.trim() === summary) continue; // already shown under Summary
    out.push(`${h} ${s.title}`);
    if (s.score) out.push(`_Covered ${s.score.covered} of ${s.score.total}_`);
    const md = s.markdown?.trim();
    if (md) out.push(md);
    else if (s.items?.length) out.push(s.items.map((i) => itemLine(i, labelFor)).join('\n'));
    else out.push('_Nothing recorded for this section._');
  }
  if (notes.notEstablished?.length) {
    out.push(`${h} Not established in the transcript`, notes.notEstablished.map((x) => `- ${x}`).join('\n'));
  }
  return out.join('\n\n');
}

export function buildMarkdown(d: DocInput): string {
  const want = new Set(d.sections);
  const out: string[] = [`# ${escapeMd(d.info.title)}`];
  for (const sec of SECTION_ORDER) {
    if (!want.has(sec)) continue;
    switch (sec) {
      case 'info': {
        const rows = [
          dateLine(d.info.startedAt) ? `- **Date:** ${dateLine(d.info.startedAt)}` : null,
          d.info.durationMs > 0 ? `- **Duration:** ${formatDuration(d.info.durationMs)}` : null,
          `- **Source:** ${SOURCE_LABEL[d.info.source] ?? d.info.source}`,
          d.info.participants.length ? `- **Speakers:** ${d.info.participants.map(escapeMd).join(', ')}` : null,
          d.info.templateName ? `- **Template:** ${escapeMd(d.info.templateName)}` : null,
          d.info.project ? `- **Project:** ${escapeMd(d.info.project)}` : null,
          d.info.client ? `- **Client:** ${escapeMd(d.info.client)}` : null,
          d.info.tags.length ? `- **Tags:** ${d.info.tags.map(escapeMd).join(', ')}` : null,
        ].filter(Boolean);
        out.push('## Meeting information', rows.join('\n'));
        break;
      }
      case 'keyMoments': {
        if (!d.keyMoments?.length) break;
        out.push(
          '## Key moments',
          d.keyMoments.map((k) => `- **${clock(k.tMs)}** ${escapeMd(k.label)}${k.excerpt ? ` — “${escapeMd(k.excerpt)}”` : ''}`).join('\n'),
        );
        break;
      }
      case 'userNotes': {
        if (!d.userNotes?.length) break;
        out.push('## My notes', d.userNotes.map((n) => `- ${n.tMs != null ? `**${clock(n.tMs)}** ` : ''}${escapeMd(n.label)}: ${escapeMd(n.note)}`).join('\n'));
        break;
      }
      case 'summary': {
        out.push('## Summary', d.notes?.summary?.trim() || '_No summary yet._');
        break;
      }
      case 'notes': {
        out.push('## Detailed notes', d.notes ? notesMarkdown(d.notes, d.labelFor) || '_No detailed notes yet._' : '_No notes yet._');
        break;
      }
      case 'actions': {
        if (!d.actions?.length) {
          out.push('## Action items', '_No action items._');
          break;
        }
        out.push(
          '## Action items',
          d.actions
            .map((a) => {
              const owner = a.owner_speaker_id ? d.labelFor(a.owner_speaker_id) : a.owner_display;
              const meta = [owner ? `Owner: ${escapeMd(owner)}` : null, a.due_text ? `Due: ${escapeMd(a.due_text)}` : null].filter(Boolean).join(' · ');
              return `- [${a.status === 'completed' ? 'x' : ' '}] ${escapeMd(a.title)}${meta ? ` — ${meta}` : ''}`;
            })
            .join('\n'),
        );
        break;
      }
      case 'thoughts': {
        if (!d.thoughts?.length) break;
        out.push(
          '## My Thoughts (private)',
          '_Private notes included at your request. Check before sharing this document._',
          d.thoughts.map((t) => `- ${t.tMs != null ? `**${clock(t.tMs)}** ` : ''}${t.title ? `**${escapeMd(t.title)}** ` : ''}${escapeMd(t.body)}`).join('\n'),
        );
        break;
      }
      case 'transcript': {
        if (!d.transcript?.rows.length) {
          out.push('## Transcript', '_No transcript yet._');
          break;
        }
        out.push(
          '## Transcript',
          d.transcript.rows
            .map((r) => {
              const head = [d.line.includeNames ? `**${escapeMd(r.speaker)}**` : null, d.line.includeTimestamps ? `[${clock(r.startMs)}]` : null].filter(Boolean).join(' ');
              return head ? `${head}: ${escapeMd(r.text)}` : escapeMd(r.text);
            })
            .join('\n\n'),
        );
        break;
      }
    }
  }
  return `${out.join('\n\n')}\n`;
}
