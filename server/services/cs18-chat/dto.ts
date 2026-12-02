/**
 * Team Chat (CS-18, UF-02) response shapes. Types only — no runtime code — so client components can
 * `import type` them. NanoBots are dropped by product-owner decision: there is no bot sender type.
 */
export type ConversationKind = 'direct' | 'group' | 'room';
export type MessageKind = 'text' | 'file' | 'share' | 'system';
export type SharePartDto = 'audio' | 'transcript' | 'summary' | 'notes' | 'actions';

export interface PersonDto {
  id: string;
  displayName: string;
  /** Only present for the viewer's own direct connections (privacy: co-members see names only). */
  email?: string;
}

export interface ConversationListItem {
  id: string;
  kind: ConversationKind;
  title: string;
  meetingId: string | null;
  memberCount: number;
  myRole: 'owner' | 'member';
  otherUser: PersonDto | null;
  lastMessageAt: number | null;
  lastMessage: { senderId: string | null; kind: MessageKind; preview: string } | null;
  unread: number;
  /** Direct chats only: either side has blocked the other, so posting is refused. */
  blocked: boolean;
}

export interface FileDto {
  id: string;
  name: string;
  mime: string;
  bytes: number;
  url: string;
}

export interface ShareDto {
  id: string;
  meetingId: string;
  meetingTitle: string;
  meetingStartedAt: number | null;
  parts: SharePartDto[];
  ownerId: string;
  /** Owner: the meeting. Recipient: their own grant in the viewer (/v/<grantId>). Null when the viewer has no access now. */
  href: string | null;
}

export type SystemEvent = 'created' | 'added' | 'removed' | 'left' | 'renamed';

export interface MessageDto {
  id: string;
  clientMsgId: string;
  conversationId: string;
  senderId: string | null;
  kind: MessageKind;
  body: string;
  mentions: string[];
  createdAt: number;
  editedAt: number | null;
  deleted: boolean;
  file: FileDto | null;
  share: ShareDto | null;
  system: { event: SystemEvent; actorId: string | null; targetIds: string[] } | null;
}

export interface RoomCardDto {
  meetingId: string | null;
  /** Meeting still exists and is active. */
  available: boolean;
  title: string;
  startedAt: number | null;
  durationMs: number | null;
  ownerName: string;
  viewerIsOwner: boolean;
  /** What the viewer can open through the access policy (CS-15). Owners see every part. */
  access: { allowed: boolean; parts: SharePartDto[] };
  /** Parts shared into this room so far (from share messages). */
  sharedParts: SharePartDto[];
  /** Owner: the meeting. Member with access: their own grant in the viewer. Otherwise null. */
  href: string | null;
}

export interface ConversationDetail {
  id: string;
  kind: ConversationKind;
  title: string;
  myRole: 'owner' | 'member';
  members: (PersonDto & { role: 'owner' | 'member' })[];
  canPost: boolean;
  blockedReason: string | null;
  room: RoomCardDto | null;
  lastReadAt: number;
}

export interface ActivityDto {
  id: string;
  kind: 'mention' | 'invitation' | 'connection' | 'share' | 'room_added' | 'group_added';
  actor: PersonDto | null;
  conversationId: string | null;
  conversationTitle: string | null;
  messageId: string | null;
  invitationId: string | null;
  invitationStatus: string | null;
  createdAt: number;
  read: boolean;
}

export interface InvitationDto {
  id: string;
  status: 'pending' | 'accepted' | 'declined' | 'revoked' | 'expired';
  email: string;
  inviter: PersonDto | null;
  createdAt: number;
  expiresAt: number;
}
