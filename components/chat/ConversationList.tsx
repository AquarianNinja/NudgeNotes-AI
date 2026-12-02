'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { MessagesSquare, Ban } from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatRelative } from '@/lib/format';
import { Button, Skeleton, Banner } from '@/components/ui';
import { Avatar, PrivacyNote, kindLabel } from './bits';
import { chatKeys, type ConversationListItem } from './chat-api';
import { useChatShell } from './context';

export function ConversationList() {
  const pathname = usePathname();
  const { meId, openDialog } = useChatShell();
  const q = useQuery({ queryKey: chatKeys.conversations, queryFn: () => api<{ items: ConversationListItem[] }>('/api/chat/conversations') });

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-3 p-4" aria-busy>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex-1">
              <Skeleton className="mb-2 h-3.5 w-1/2" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (q.isError) {
    return (
      <div className="p-4">
        <Banner tone="danger" title="Couldn’t load your chats" action={<Button size="sm" onClick={() => q.refetch()}>Retry</Button>}>
          Check your connection. Queued messages are kept on this device.
        </Banner>
      </div>
    );
  }
  const items = q.data?.items ?? [];
  if (!items.length) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-fg-2">
          <MessagesSquare className="size-5" aria-hidden />
        </span>
        <p className="text-[14px] font-semibold">No conversations yet</p>
        <p className="text-[13px] text-fg-2">Invite colleagues by email. Once they accept, you can message them, start groups and open Meeting Rooms.</p>
        <Button size="sm" variant="primary" onClick={() => openDialog('invite')}>
          Invite by email
        </Button>
        <PrivacyNote className="mt-4 text-left" />
      </div>
    );
  }
  return (
    <>
      <ul className="flex flex-col py-1">
        {items.map((c) => {
          const active = pathname === `/chat/${c.id}`;
          const mine = c.lastMessage?.senderId === meId;
          return (
            <li key={c.id}>
              <Link
                href={`/chat/${c.id}`}
                aria-current={active ? 'page' : undefined}
                className={cn('flex min-h-16 items-center gap-3 px-4 py-2.5 transition-colors', active ? 'bg-surface-2' : 'hover:bg-surface-2/60')}
              >
                <Avatar id={c.otherUser?.id ?? c.id} name={c.title} kind={c.kind} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={cn('truncate text-[14px]', c.unread ? 'font-semibold text-fg' : 'font-medium text-fg')}>{c.title}</span>
                    {c.lastMessageAt && <span className="shrink-0 text-[11.5px] text-fg-3">{formatRelative(c.lastMessageAt)}</span>}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12.5px] text-fg-2">
                      <span className="sr-only">{kindLabel(c.kind)}. </span>
                      {c.blocked ? (
                        <span className="inline-flex items-center gap-1">
                          <Ban className="size-3" aria-hidden /> Messaging unavailable
                        </span>
                      ) : c.lastMessage ? (
                        `${mine ? 'You: ' : ''}${c.lastMessage.preview}`
                      ) : (
                        kindLabel(c.kind)
                      )}
                    </span>
                    {c.unread > 0 && (
                      <span className="shrink-0 rounded-full bg-accent px-1.5 text-[11px] font-semibold text-on-accent">
                        {c.unread}
                        <span className="sr-only"> unread</span>
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      <PrivacyNote className="px-4 pb-4 pt-2 lg:hidden" />
    </>
  );
}
