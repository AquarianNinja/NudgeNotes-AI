/** Shared display helpers for speaker surfaces (CS-08). Tokens only — no hex colours. */
export const SPEAKER_SWATCHES = ['bg-rose', 'bg-mint', 'bg-lavender', 'bg-sky', 'bg-sand', 'bg-accent-soft', 'bg-purple-soft', 'bg-warning-soft'] as const;

export const swatch = (colorIndex: number) => SPEAKER_SWATCHES[Math.abs(colorIndex) % SPEAKER_SWATCHES.length];

export function initials(label: string) {
  const m = label.match(/^Speaker (\d+)$/);
  if (m) return m[1];
  const parts = label.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Where the current name came from (X-14 naming sources). */
export const SOURCE_LABEL: Record<string, string> = {
  auto: 'Not named yet',
  manual: 'Named by you',
  summary: 'Named from the summary',
  contact: 'Your contact · only you see this name',
  clue: 'Added from conversation clues',
  clue_confirmed: 'Confirmed by you (conversation clue)',
  recognition: 'Recognised voice',
  recognition_confirmed: 'Confirmed by you (recognised voice)',
  meeting_window: 'From the meeting window',
  meeting_window_confirmed: 'Confirmed by you (meeting window)',
};

export const SUGGESTION_SOURCE: Record<string, string> = {
  clue: 'Conversation clue',
  contact: 'Private contact',
  recognition: 'Recognised voice',
  meeting_window: 'Meeting window',
};

export const BASIS_LABEL: Record<string, string> = {
  self_introduction: 'Introduced themselves',
  direct_address: 'Addressed by name',
  reliable_context: 'Context',
  contact_exact_name: 'Name matches a contact',
  contact_first_name: 'First name matches one contact',
  voice_match: 'Voice match',
};

export function confidenceLabel(c: number | null | undefined) {
  if (c == null) return 'Confidence unknown';
  if (c >= 0.85) return `High confidence (${Math.round(c * 100)}%)`;
  if (c >= 0.6) return `Medium confidence (${Math.round(c * 100)}%)`;
  return `Low confidence (${Math.round(c * 100)}%)`;
}

export interface SpeakerDto {
  id: string;
  label: string;
  autoLabel: string;
  source: string;
  ownerOnly: boolean;
  colorIndex: number;
  lines: number;
  talkMs: number;
  firstMs: number;
}

export interface SuggestionDto {
  id: string;
  speakerId: string;
  source: string;
  label: string;
  status: string;
  confidence: number | null;
  basis: string | null;
  ambiguous: boolean;
  ownerOnly: boolean;
  evidence: { segKey: string; startMs: number; speakerId: string | null; quote: string }[];
}

export interface ReminderDto {
  show: boolean;
  speakers: number;
  unresolved: number;
  automatic: number;
  pendingSuggestions: number;
  ownerOnly: number;
  message: string;
}

export interface SpeakersOverviewDto {
  meetingId: string;
  transcriptVersionId: string | null;
  localOnly: boolean;
  source: string;
  settings: { clueSuggestions: boolean; clueAutoApply: boolean; contactMatching: boolean; contactNameExportDefault: 'ask' | 'speaker_n' };
  speakers: SpeakerDto[];
  merged: { id: string; autoLabel: string; label: string; mergedInto: string | null }[];
  unattributedLines: number;
  suggestions: SuggestionDto[];
  clueRun: { status: string; reason: string | null; suggestions: number; rejectedOutputs: number; mentioned: string[]; at: number; transcriptVersionId: string } | null;
  clueJob: { status: string; waitReason: string | null; errorCode: string | null; hint: string | null; at: number } | null;
  warning: ReminderDto;
  situation: { situation: string; live: string[]; after: string[]; liveLabel: string; note: string };
  recognition: { enabled: boolean; gate: string; gatePassed: boolean; message: string };
  audioAvailable: boolean;
}

export const speakersKey = (meetingId: string) => ['meeting', meetingId, 'speakers'] as const;
