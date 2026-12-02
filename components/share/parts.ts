import type { SharePart } from '@/server/services/cs15-access/policy';

/** Client-side labels for shareable parts (APP07-F032). Order = display order. */
export const PART_ORDER: SharePart[] = ['summary', 'notes', 'actions', 'transcript', 'audio'];

export const PART_LABEL: Record<SharePart, string> = {
  summary: 'Summary',
  notes: 'Detailed notes',
  actions: 'Action items',
  transcript: 'Transcript',
  audio: 'Audio',
};

export const PART_HINT: Record<SharePart, string> = {
  summary: 'The short official summary.',
  notes: 'Template sections such as decisions and risks.',
  actions: 'Action items with owners and due dates.',
  transcript: 'Full transcript with shareable speaker names. Readers also see participant emails.',
  audio: 'The meeting recording (redacted version if one exists).',
};

export const SOURCE_LABEL = { invitation: 'Invitation', chat: 'Team Chat', room: 'Meeting Room' } as const;

export function partsText(parts: SharePart[]) {
  return PART_ORDER.filter((p) => parts.includes(p))
    .map((p) => PART_LABEL[p])
    .join(', ');
}
