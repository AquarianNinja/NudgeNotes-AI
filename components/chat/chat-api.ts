'use client';

import type { ActivityDto, ConversationDetail, ConversationListItem, InvitationDto, MessageDto, PersonDto } from '@/server/services/cs18-chat/dto';

/** Team Chat query keys (all under ['chat'] so live `chat.*` events refresh them — client/live.tsx). */
export const chatKeys = {
  conversations: ['chat', 'conversations'] as const,
  conversation: (id: string) => ['chat', 'conversation', id] as const,
  messages: (id: string) => ['chat', 'messages', id] as const,
  activity: ['chat', 'activity'] as const,
  files: (conversationId?: string) => ['chat', 'files', conversationId ?? 'all'] as const,
  search: (q: string) => ['chat', 'search', q] as const,
  connections: ['chat', 'connections'] as const,
  settings: ['chat', 'settings'] as const,
};

export interface ConnectionsResponse {
  connections: (PersonDto & { connectedAt: number; directConversationId: string | null })[];
  invitations: { received: InvitationDto[]; sent: InvitationDto[] };
  blocked: { id: string; displayName: string; blockedAt: number }[];
  emailVerified: boolean;
}

export interface MessagesResponse {
  messages: MessageDto[];
  people: Record<string, PersonDto>;
  hasMore: boolean;
}

export interface FileItem {
  id: string;
  name: string;
  mime: string;
  bytes: number;
  url: string;
  conversationId: string;
  conversationTitle: string;
  uploader: PersonDto | null;
  createdAt: number;
}

export interface SearchResult {
  messageId: string;
  conversationId: string;
  conversationTitle: string;
  conversationKind: string;
  sender: PersonDto | null;
  snippet: string;
  createdAt: number;
}

export type { ActivityDto, ConversationDetail, ConversationListItem, InvitationDto, MessageDto, PersonDto };

export const PART_LABELS: Record<string, string> = {
  summary: 'Summary',
  notes: 'Detailed notes',
  actions: 'Actions',
  transcript: 'Transcript',
  audio: 'Audio',
};
