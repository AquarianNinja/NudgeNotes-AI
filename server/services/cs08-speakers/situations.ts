import 'server-only';
import { flagEnabled } from '@/server/config/flags';
import type { MeetingSource } from '@/server/services/cs02-core/meetings';

/**
 * Situation-based live vs post-meeting naming (APP07-F014; acceptance basis for APP01-F006).
 * The full matrix is documented in docs/traceability/speakers-text.md. On the owner web app:
 * - Meeting-window names (APP07-F002) are desktop-only: the web never reads other apps' windows.
 * - Recognition (APP07-F012) only joins in when the biometric flag is on (pending RG-02).
 */
export type Situation = 'online_call_desktop' | 'in_person_phone' | 'in_person_browser' | 'online_call_browser' | 'bot' | 'imported' | 'uncertain';

export interface NamingPlan {
  situation: Situation;
  /** Where names can come from while recording. */
  live: string[];
  /** Where names can come from after the meeting. */
  after: string[];
  liveLabel: 'speaker_n' | 'meeting_window' | 'speaker_n_or_recognised';
  note: string;
}

const AFTER_WEB = ['Conversation clues (suggestions)', 'Your private contacts (owner-only)', 'Your own renames'];

export const SITUATION_MATRIX: Record<Situation, Omit<NamingPlan, 'situation'>> = {
  online_call_desktop: {
    live: ['Names shown in the meeting window'],
    after: ['Refined with conversation clues, contacts and recognition'],
    liveLabel: 'meeting_window',
    note: 'Desktop app only (APP07-F002). Falls back to Speaker N when the window cannot be read.',
  },
  in_person_phone: {
    live: ['Speaker N', 'Enrolled, consenting speakers if recognition matches (pending RG-02)'],
    after: ['Conversation clues', 'Private contacts', 'Recognition (pending RG-02)'],
    liveLabel: 'speaker_n_or_recognised',
    note: 'Phone apps.',
  },
  in_person_browser: {
    live: ['Speaker N'],
    after: AFTER_WEB,
    liveLabel: 'speaker_n',
    note: 'Recording in this browser: speakers are numbered live; names are suggested after the meeting.',
  },
  online_call_browser: {
    live: ['Speaker N'],
    after: [...AFTER_WEB, 'Provider speaker labels (cloud engines)'],
    liveLabel: 'speaker_n',
    note: 'The web app cannot read the meeting window, so live names are not available here.',
  },
  bot: {
    live: ['Speaker N'],
    after: [...AFTER_WEB, 'Provider speaker labels'],
    liveLabel: 'speaker_n',
    note: 'Meeting bot recordings.',
  },
  imported: {
    live: [],
    after: [...AFTER_WEB, 'Provider speaker labels or on-device detection'],
    liveLabel: 'speaker_n',
    note: 'Imported recordings have no live phase.',
  },
  uncertain: {
    live: ['Speaker N'],
    after: ['Suggestions after the meeting'],
    liveLabel: 'speaker_n',
    note: 'When the situation is unclear, speakers stay Speaker N live and names are suggested afterwards.',
  },
};

export function situationFor(source: MeetingSource, opts: { onlineCall?: boolean } = {}): Situation {
  switch (source) {
    case 'browser':
      return opts.onlineCall ? 'online_call_browser' : 'in_person_browser';
    case 'desktop':
      return opts.onlineCall ? 'online_call_desktop' : 'uncertain';
    case 'phone':
    case 'watch':
      return 'in_person_phone';
    case 'bot':
      return 'bot';
    case 'imported':
    case 'migrated':
      return 'imported';
    default:
      return 'uncertain';
  }
}

export function namingPlan(source: MeetingSource, opts: { onlineCall?: boolean } = {}): NamingPlan {
  const situation = situationFor(source, opts);
  const base = SITUATION_MATRIX[situation];
  if (flagEnabled('biometric_recognition') && (situation === 'in_person_browser' || situation === 'online_call_browser')) {
    return { situation, ...base, after: [...base.after, 'Recognition of enrolled, consenting speakers'] };
  }
  return { situation, ...base };
}
