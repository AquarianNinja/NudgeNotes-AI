import 'server-only';
import type { SharePart, AccessDecision } from './policy';
import type { GrantSource, GrantState } from './repo';

/**
 * DTOs returned by CS-15 APIs. Client components import these with `import type` only
 * (erased at build time), so no server code reaches the browser.
 */

export type PartPayload<T> = { status: 'ready'; data: T } | { status: 'unavailable'; message: string };

export interface ViewerItem {
  id: string;
  kind: string;
  text: string;
  /** Shareable speaker label or stated owner text — never an owner-only contact name (APP07-F032.1). */
  owner: string | null;
  due: string | null;
  status: string | null;
  /** Only present for transcript-level readers (sharing one part never exposes another). */
  evidence?: { startMs: number; endMs: number }[];
}

export interface ViewerSection {
  key: string;
  title: string;
  kind: string;
  markdown: string;
  items?: ViewerItem[];
}

export interface ViewerSegment {
  id: string;
  startMs: number;
  endMs: number;
  speaker: { label: string; color: number } | null;
  text: string;
}

export interface RecipientView {
  meeting: { id: string; title: string; startedAt: number | null; durationMs: number; language: string; ownerName: string };
  access: {
    parts: SharePart[];
    rights: AccessDecision['rights'];
    via: AccessDecision['via'];
    onlineOnly: boolean;
    expiresAt: number | null;
    /** Parts this viewer may download (per-part rights; empty when online-only). */
    downloadable: SharePart[];
    /** Owner previewing exactly what one recipient sees. */
    preview: boolean;
  };
  summary?: PartPayload<{ text: string; versionNo: number }>;
  notes?: PartPayload<{ templateName: string; sections: ViewerSection[]; versionNo: number }>;
  actions?: PartPayload<{ items: ViewerItem[] }>;
  transcript?: PartPayload<{ language: string; segments: ViewerSegment[] }>;
  audio?: PartPayload<{ durationMs: number | null; mime: string }>;
  /** APP07-F032.1: emails only for transcript-level readers; shareable names otherwise. */
  participants: { label: string; email?: string }[];
  /** APP07-F032.1: visible only to the owner and named invitees; null otherwise. */
  recipients: { name: string; email?: string; external: boolean }[] | null;
}

export interface PublicSummaryView {
  meeting: { title: string; startedAt: number | null };
  summary: string;
  versionNo: number;
}

export interface PartReadiness {
  ready: boolean;
  /** Honest reason shown when a part is not ready yet. */
  message: string;
}

export interface GrantDTO {
  id: string;
  email: string;
  name: string | null;
  hasAccount: boolean;
  isExternal: boolean;
  source: GrantSource;
  sourceRef: string | null;
  batchId: string;
  state: GrantState;
  parts: SharePart[];
  canDownload: boolean;
  canCopy: boolean;
  onlineOnly: boolean;
  hasPassword: boolean;
  expiresAt: number | null;
  invitedAt: number;
  acceptedAt: number | null;
  revokedAt: number | null;
  revokeReason: string | null;
  lastViewedAt: number | null;
}

export interface LinkDTO {
  id: string;
  url: string;
  hasPassword: boolean;
  expiresAt: number | null;
  expired: boolean;
  lockedUntil: number | null;
  rotationCount: number;
  viewCount: number;
  lastViewedAt: number | null;
  createdAt: number;
}

export interface ShareDraft {
  recipients: { email: string; parts?: SharePart[] }[];
  parts: SharePart[];
  options: { expiresAt: number | null; canDownload: boolean; canCopy: boolean; onlineOnly: boolean };
}

/** Review row before sending. Account existence is deliberately NOT revealed for email invitations (no enumeration). */
export interface ReviewRecipient {
  email: string;
  isExternal: boolean;
  blocked: null | 'invalid_email' | 'self' | 'external_disabled' | 'no_account';
  existing: { parts: SharePart[]; state: GrantState } | null;
  willShare: SharePart[];
  deferred: SharePart[];
}

export interface ShareOverview {
  meeting: { id: string; title: string; localOnly: boolean; status: string };
  owner: { emailDomain: string; emailVerified: boolean };
  settings: {
    publicLinksAllowed: boolean;
    externalSharingAllowed: boolean;
    afterMeetingSharing: 'private_by_default' | 'ask_after_each_meeting';
    invitationPasswords: boolean;
    defaultParts: SharePart[];
    defaultAllowDownload: boolean;
    defaultOnlineOnly: boolean;
  };
  readiness: Record<SharePart, PartReadiness>;
  recipients: GrantDTO[];
  link: LinkDTO | null;
  draft: { reason: 'prepared' | 'deferred'; data: ShareDraft; updatedAt: number } | null;
  attendees: { email: string; name: string | null; isExternal: boolean }[];
  limits: { passwordMinLength: number; maxRecipients: number };
}

export interface SharedWithMeItem {
  grantId: string;
  meetingId: string;
  title: string;
  startedAt: number | null;
  ownerName: string;
  fromOutsideOrg: boolean;
  parts: SharePart[];
  sharedAt: number;
  expiresAt: number | null;
  onlineOnly: boolean;
}

export interface PendingInvitationItem {
  grantId: string;
  ownerName: string;
  title: string | null;
  parts: SharePart[];
  invitedAt: number;
  expiresAt: number | null;
  canAcceptHere: boolean;
  hasPassword: boolean;
}

export interface RemovedAccessItem {
  grantId: string;
  ownerName: string;
  reason: 'revoked' | 'expired' | 'meeting_removed';
  at: number;
  notesRemoved: boolean;
}
