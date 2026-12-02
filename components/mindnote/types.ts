/**
 * MindNote content contract (UF-01, UF-01.1 Pins, UF-01.2 Discussion Evolution). Stored as the
 * content_json of artifact kind 'mindnote' versions (X-09). Types only — shared by server and client.
 * Every node is evidence-linked to transcript segments (T-9.5); nothing is invented.
 */
import type { Evidence } from '@/lib/contracts';
import type { AiAvailabilityDTO, AiJobDTO, NotesVersionMeta, SpeakerLabelDTO } from '@/components/notes/types';

export type MindNodeKind = 'root' | 'topic' | 'subtopic' | 'point' | 'decision' | 'action' | 'question' | 'risk';

export interface MindNode {
  /** Deterministic id (kind + label + first evidence) so Pins and annotations survive regeneration. */
  id: string;
  parentId: string | null;
  kind: MindNodeKind;
  label: string;
  detail: string | null;
  evidence: Evidence[];
  /** Stable speaker ids (display labels resolved at render time). */
  speakerIds: string[];
  /** Action/question nodes link to the Action Center (APP01-F052). */
  actionItemId: string | null;
  edited?: boolean;
  userAdded?: boolean;
}

/** Topic relationships: 'stated' requires transcript evidence; 'suggested' is an AI inference and labelled so. */
export interface MindRelationship {
  id: string;
  fromId: string;
  toId: string;
  kind: 'stated' | 'suggested';
  label: string | null;
  evidence: Evidence[];
}

export type EvolutionStage = 'proposal' | 'alternative' | 'objection' | 'clarification' | 'decision';

export interface EvolutionStep {
  stage: EvolutionStage;
  text: string;
  evidence: Evidence[];
  speakerId: string | null;
}

/** UF-01.2 Decision Evolution core view. 'unresolved' only with evidence that it was left open — never invented. */
export interface DiscussionEvolution {
  id: string;
  topic: string;
  nodeId: string | null;
  steps: EvolutionStep[];
  outcome: 'decided' | 'unresolved' | 'not_established';
  outcomeEvidence: Evidence[];
}

export type MindLayout = 'radial' | 'tree' | 'horizontal';
export type MindTheme = 'calm' | 'mono' | 'warm';

export interface MindNoteContent {
  templateId: string | null;
  templateVersionId: string | null;
  templateName: string;
  sourceTranscriptVersionId: string | null;
  engine: string;
  generatedAt: number;
  centralTopic: string;
  rootId: string;
  nodes: MindNode[];
  relationships: MindRelationship[];
  evolutions: DiscussionEvolution[];
  layout: MindLayout;
  theme: MindTheme;
  /** Set when the owner edited the map (non-destructive versions, APP07-F043). */
  editedNodeIds?: string[];
}

/** Non-destructive edit operations → one new version per save. */
export type MindNoteEditOp =
  | { op: 'rename'; nodeId: string; label: string }
  | { op: 'detail'; nodeId: string; detail: string | null }
  | { op: 'remove'; nodeId: string }
  | { op: 'move'; nodeId: string; parentId: string }
  | { op: 'add'; parentId: string; label: string; kind: Exclude<MindNodeKind, 'root'>; evidenceSegKeys: string[] };

export interface PinDTO {
  id: string;
  nodeId: string | null;
  /** Node label when pinned (lets the pin survive regeneration even if the node changed). */
  nodeLabel: string | null;
  label: string | null;
  category: string | null;
  tMs: number | null;
  evidenceSegKeys: string[];
  /** Node id in the CURRENT version (same id, same label or overlapping evidence) — null when no longer present. */
  resolvedNodeId: string | null;
  note: { id: string; body: string } | null;
  createdAt: number;
}

export interface AnnotationDTO {
  id: string;
  nodeId: string;
  body: string;
  createdAt: number;
  updatedAt: number;
}

export interface ExcerptDTO {
  text: string;
  startMs: number;
  endMs: number;
  speakerId: string | null;
}

export interface MindNoteViewDTO {
  meeting: { id: string; title: string; localOnly: boolean; hasTranscript: boolean; durationMs: number };
  ai: AiAvailabilityDTO;
  template: { id: string; versionId: string; name: string } | null;
  speakers: Record<string, SpeakerLabelDTO>;
  /** Recipient-safe labels (private contact names → "Speaker N") for exports (APP07-F010). */
  sharedSpeakers: Record<string, SpeakerLabelDTO>;
  mindnote: null | {
    artifactId: string;
    current: { meta: NotesVersionMeta; content: MindNoteContent };
    publishedVersionId: string | null;
    pending: NotesVersionMeta | null;
    versions: NotesVersionMeta[];
  };
  job: AiJobDTO | null;
  /** Owner-only (UF-01.1). */
  pins: PinDTO[];
  /** Owner-only private annotations (personal_notes kind mindnote_annotation). */
  annotations: AnnotationDTO[];
  actionItems: { id: string; title: string; category: string; status: string }[];
  /** Transcript excerpts for every segKey referenced by the current version (Evidence Explorer). */
  excerpts: Record<string, ExcerptDTO>;
}

/** Read-only audience view for sharing hooks (published version only, no pins/annotations). */
export interface MindNoteAudienceView {
  meetingId: string;
  versionId: string;
  content: MindNoteContent;
  speakers: Record<string, SpeakerLabelDTO>;
}
