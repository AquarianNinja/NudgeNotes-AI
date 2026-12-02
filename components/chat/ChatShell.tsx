'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Bell, FileText, MessageSquarePlus, Search, UserPlus, Users, Video, MessagesSquare } from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Menu, IconButton } from '@/components/ui';
import { chatKeys } from './chat-api';
import { ConversationList } from './ConversationList';
import { InviteDialog, NewChatDialog, NewRoomDialog } from './dialogs';
import { ChatShellCtx, type ChatDialogKind } from './context';

/**
 * Team Chat shell (UF-02 R1): responsive two-pane on desktop (list + content), single pane on phones
 * (the list at /chat, any other chat page full-width with a back link).
 */
const SUBNAV = [
  { href: '/chat', label: 'Chats', icon: MessagesSquare, exact: true },
  { href: '/chat/activity', label: 'Activity', icon: Bell },
  { href: '/chat/files', label: 'Files', icon: FileText },
  { href: '/chat/search', label: 'Search', icon: Search },
  { href: '/chat/connections', label: 'People', icon: Users },
];

export function ChatShell({ meId, children }: { meId: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const atRoot = pathname === '/chat';
  const [dialog, setDialog] = React.useState<{ kind: ChatDialogKind; meetingId?: string } | null>(null);
  const activity = useQuery({ queryKey: chatKeys.activity, queryFn: () => api<{ unread: number }>('/api/chat/activity') });
  const unread = activity.data?.unread ?? 0;
  const ctx = React.useMemo(() => ({ meId, openDialog: (kind: ChatDialogKind, opts?: { meetingId?: string }) => setDialog({ kind, meetingId: opts?.meetingId }) }), [meId]);

  return (
    <ChatShellCtx.Provider value={ctx}>
      <div className="grid h-[calc(100dvh-200px)] min-h-[460px] grid-cols-1 overflow-hidden rounded-[20px] border border-divider bg-surface lg:h-[calc(100dvh-128px)] lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside aria-label="Conversations" className={cn('min-h-0 flex-col border-divider lg:flex lg:border-r', atRoot ? 'flex' : 'hidden')}>
          <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-4">
            <h1 className="text-[18px] font-semibold tracking-tight">Team Chat</h1>
            <Menu
              trigger={(p) => (
                <IconButton label="New conversation" variant="solid" {...p}>
                  <MessageSquarePlus className="size-[18px]" />
                </IconButton>
              )}
              items={[
                { label: 'New message', icon: <MessageSquarePlus className="size-4" aria-hidden />, onSelect: () => setDialog({ kind: 'chat' }) },
                { label: 'New group', icon: <Users className="size-4" aria-hidden />, onSelect: () => setDialog({ kind: 'group' }) },
                { label: 'New Meeting Room', icon: <Video className="size-4" aria-hidden />, onSelect: () => setDialog({ kind: 'room' }) },
                'separator',
                { label: 'Invite by email', icon: <UserPlus className="size-4" aria-hidden />, onSelect: () => setDialog({ kind: 'invite' }) },
              ]}
            />
          </div>
          <nav aria-label="Team Chat sections" className="flex gap-1 overflow-x-auto px-3 pb-3 scrollbar-thin">
            {SUBNAV.map((s) => {
              const active = s.exact ? pathname === s.href : pathname.startsWith(s.href);
              const Icon = s.icon;
              return (
                <Link
                  key={s.href}
                  href={s.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors',
                    active ? 'bg-action text-on-action' : 'text-fg-2 hover:bg-surface-2 hover:text-fg',
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {s.label}
                  {s.href === '/chat/activity' && unread > 0 && (
                    <span className="ml-0.5 rounded-full bg-danger px-1.5 text-[11px] font-semibold text-white" aria-label={`${unread} unread`}>
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="min-h-0 flex-1 overflow-y-auto border-t border-divider scrollbar-thin">
            <ConversationList />
          </div>
        </aside>
        <section aria-label="Conversation" className={cn('min-h-0 min-w-0 flex-col lg:flex', atRoot ? 'hidden' : 'flex')}>
          {children}
        </section>
      </div>
      <NewChatDialog open={dialog?.kind === 'chat' || dialog?.kind === 'group'} group={dialog?.kind === 'group'} onClose={() => setDialog(null)} />
      <NewRoomDialog open={dialog?.kind === 'room'} meetingId={dialog?.meetingId} onClose={() => setDialog(null)} />
      <InviteDialog open={dialog?.kind === 'invite'} onClose={() => setDialog(null)} />
    </ChatShellCtx.Provider>
  );
}

/** Back link shown above full-width chat pages on phones. */
export function MobileBack({ label = 'All chats' }: { label?: string }) {
  return (
    <Link href="/chat" className="inline-flex h-11 items-center gap-1 px-1 text-[14px] font-medium text-fg-2 hover:text-fg lg:hidden">
      <span aria-hidden>‹</span> {label}
    </Link>
  );
}
