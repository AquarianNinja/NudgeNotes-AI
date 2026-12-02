/**
 * Display labels for the Summary tab (CS-10). Data only — shared by the summary components.
 */
import type { NoteItemKind } from '@/lib/contracts';

export const ORIGIN_LABEL: Record<string, string> = {
  generate: 'Generated',
  regenerate: 'Regenerated',
  section_regen: 'Section regenerated',
  edit: 'Edited by you',
  merge: 'Merged',
  restore: 'Restored',
  import: 'Imported',
};

export const ITEM_KIND_LABEL: Record<NoteItemKind, string> = {
  decision: 'Decision',
  action: 'Action',
  question: 'Question',
  risk: 'Risk',
  dependency: 'Dependency',
  assumption: 'Assumption',
  deadline: 'Deadline',
  point: 'Point',
  requirement: 'Requirement',
  checklist: 'Checklist item',
};

export const notesKey = (meetingId: string) => ['meeting', meetingId, 'notes'] as const;
export const personalKey = (meetingId: string) => ['meeting', meetingId, 'personal-summary'] as const;
