export type Lane = 'on-device' | 'cloud';

export type Engine = {
  id: string;
  name: string;
  provider: string;
  lane: Lane;
  languages: string;
  priceLabel: string;
  priceDate?: string;
  band: 'Faster' | 'Similar' | 'Slower' | 'Not ranked';
  bandReason?: string;
  evidenceChip: string;
  sizeLabel?: string;
};

export type Speaker = {
  id: string;
  label: string;
};

export type Segment = {
  id: string;
  speakerId: string;
  text: string;
  startMs: number;
  endMs: number;
};

export type TranscriptVersion = {
  id: string;
  engineId: string;
  engineModelId: string;
  speakerAttributed: boolean;
  speakers?: Speaker[];
  segments: Segment[];
};

export type Meeting = {
  id: string;
  title: string;
  recordedAt: string;
  durationMs: number;
  state?: 'recording' | 'processing' | 'ready' | 'failed' | 'deleted';
  transcript: TranscriptVersion | null;
};

export type ConsentRecord = {
  meetingId: string;
  vendor: string;
  grantedAt: string;
  purpose: string;
  retentionNote: string;
};

export interface MeetingsRepository {
  list(): Promise<Meeting[]>;
  get(id: string): Promise<Meeting | null>;
}

export interface EnginesRepository {
  list(): Promise<Engine[]>;
}
