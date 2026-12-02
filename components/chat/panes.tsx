'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AtSign, Bell, Check, FileText, Mail, MessageSquarePlus, Search, Share2, UserCheck, UserPlus, Users, Video, X } from 'lucide-react';
import { api, del, patch, post, ApiClientError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatBytes, formatDateTime, formatRelative } from '@/lib/format';
import { Banner, Button, ConfirmDialog, EmptyState, Input, InsetGroup, InsetRow, Pill, Select, Skeleton, StatusBadge, useToast } from '@/components/ui';
import { Avatar, PrivacyNote, Snippet } from './bits';
import { chatKeys, type ActivityDto, type ConnectionsResponse, type FileItem, type SearchResult } from './chat-api';
import { MobileBack } from './ChatShell';
import { useChatShell } from './context';

const errText = (err: unknown) => (err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');

function PaneHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="border-b border-divider px-4 py-3">
      <MobileBack />
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-[17px] font-semibold">{title}</h2>
          {subtitle && <p className="text-[13px] text-fg-2">{subtitle}</p>}
        </div>
        {actions}
      </div>
    </div>
  );
}

/** Empty right pane on desktop: what Team Chat is, how to start, and the honest privacy note. */
export function ChatHome() {
  const { openDialog } = useChatShell();
  const params = useSearchParams();
  const room = params.get('room');
  // Deep link from elsewhere (e.g. a meeting): /chat?room=<meetingId> opens the room dialog.
  React.useEffect(() => {
    if (room) openDialog('room', { meetingId: room });
  }, [room, openDialog]);
  return (
    <div className="m-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-lavender" aria-hidden>
        <MessageSquarePlus className="size-6" />
      </span>
      <h2 className="font-serif text-[24px] font-semibold">Team Chat</h2>
      <p className="text-[14px] text-fg-2">
        Message people you’re connected with, start groups, and open a Meeting Room for any of your meetings. Share meeting content only when you choose — summary first.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="primary" icon={<MessageSquarePlus className="size-4" aria-hidden />} onClick={() => openDialog('chat')}>
          New message
        </Button>
        <Button icon={<Video className="size-4" aria-hidden />} onClick={() => openDialog('room')}>
          New Meeting Room
        </Button>
        <Button icon={<UserPlus className="size-4" aria-hidden />} onClick={() => openDialog('invite')}>
          Invite by email
        </Button>
      </div>
      <PrivacyNote className="mt-4 text-left" />
    </div>
  );
}

const ACTIVITY: Record<ActivityDto['kind'], { icon: React.ComponentType<{ className?: string }>; text: (a: ActivityDto) => string }> = {
  mention: { icon: AtSign, text: (a) => `${a.actor?.displayName ?? 'Someone'} mentioned you${a.conversationTitle ? ` in ${a.conversationTitle}` : ''}` },
  invitation: { icon: Mail, text: (a) => `${a.actor?.displayName ?? 'Someone'} invited you to connect` },
  connection: { icon: UserCheck, text: (a) => `${a.actor?.displayName ?? 'Someone'} accepted your invitation` },
  share: { icon: Share2, text: (a) => `${a.actor?.displayName ?? 'Someone'} shared meeting content${a.conversationTitle ? ` in ${a.conversationTitle}` : ''}` },
  room_added: { icon: Video, text: (a) => `${a.actor?.displayName ?? 'Someone'} added you to the Meeting Room ${a.conversationTitle ?? ''}`.trim() },
  group_added: { icon: Users, text: (a) => `${a.actor?.displayName ?? 'Someone'} added you to ${a.conversationTitle ?? 'a group'}` },
};

/** Activity Center (UF-02 R1): mentions, invitations, connections, shares, being added to rooms/groups. */
export function ActivityCenter() {
  const qc = useQueryClient();
  const toast = useToast();
  const router = useRouter();
  const q = useQuery({ queryKey: chatKeys.activity, queryFn: () => api<{ items: ActivityDto[]; unread: number }>('/api/chat/activity') });
  const [busy, setBusy] = React.useState<string | null>(null);

  async function markAll() {
    await post('/api/chat/activity', { read: 'all' });
    qc.invalidateQueries({ queryKey: chatKeys.activity });
  }
  async function respond(a: ActivityDto, action: 'accept' | 'decline') {
    if (!a.invitationId) return;
    setBusy(a.id);
    try {
      const r = await post<{ conversationId: string | null }>(`/api/chat/invitations/${a.invitationId}`, { action });
      await post('/api/chat/activity', { read: [a.id] });
      qc.invalidateQueries({ queryKey: ['chat'] });
      toast(action === 'accept' ? 'Connected.' : 'Invitation declined.', 'success');
      if (r.conversationId) router.push(`/chat/${r.conversationId}`);
    } catch (err) {
      toast(errText(err), 'danger');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PaneHeader
        title="Activity"
        subtitle="Mentions, invitations and shares."
        actions={
          (q.data?.unread ?? 0) > 0 ? (
            <Button size="sm" variant="ghost" icon={<Check className="size-4" aria-hidden />} onClick={markAll}>
              Mark all read
            </Button>
          ) : undefined
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        {q.isLoading && <Skeleton className="m-4 h-40" />}
        {q.isError && (
          <Banner tone="danger" className="m-4" action={<Button size="sm" onClick={() => q.refetch()}>Retry</Button>}>
            {errText(q.error)}
          </Banner>
        )}
        {q.data && !q.data.items.length && <EmptyState className="m-4" icon={<Bell className="size-5" />} title="Nothing yet" description="When someone mentions you, invites you or shares meeting content, it shows up here." />}
        <ul className="divide-y divide-divider">
          {q.data?.items.map((a) => {
            const meta = ACTIVITY[a.kind];
            const Icon = meta.icon;
            const content = (
              <>
                <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full', a.read ? 'bg-surface-2 text-fg-2' : 'bg-accent-soft text-accent-fg')} aria-hidden>
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block text-[14px]', !a.read && 'font-semibold')}>
                    {!a.read && <span className="sr-only">Unread: </span>}
                    {meta.text(a)}
                  </span>
                  <span className="block text-[12px] text-fg-3">{formatRelative(a.createdAt)}</span>
                </span>
              </>
            );
            const pendingInvite = a.kind === 'invitation' && a.invitationStatus === 'pending';
            return (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                {a.conversationId && !pendingInvite ? (
                  <Link href={`/chat/${a.conversationId}`} className="flex min-w-0 flex-1 items-center gap-3 hover:underline" onClick={() => void post('/api/chat/activity', { read: [a.id] })}>
                    {content}
                  </Link>
                ) : (
                  <div className="flex min-w-0 flex-1 items-center gap-3">{content}</div>
                )}
                {a.kind === 'invitation' &&
                  (pendingInvite ? (
                    <div className="flex gap-2">
                      <Button size="sm" variant="primary" loading={busy === a.id} onClick={() => respond(a, 'accept')}>
                        Accept
                      </Button>
                      <Button size="sm" variant="ghost" disabled={busy === a.id} onClick={() => respond(a, 'decline')}>
                        Decline
                      </Button>
                    </div>
                  ) : (
                    <InvitationStatus status={a.invitationStatus} />
                  ))}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** Labels come from the State Machine Registry invitation machine (X-05). */
function InvitationStatus({ status }: { status: string | null }) {
  if (!status) return null;
  return <StatusBadge machine="invitation" state={status} />;
}

/** Files (UF-02 R1): every file in conversations you’re a member of. */
export function FilesView() {
  const params = useSearchParams();
  const conversationId = params.get('conversationId') ?? undefined;
  const [filter, setFilter] = React.useState('');
  const q = useQuery({
    queryKey: chatKeys.files(conversationId),
    queryFn: () => api<{ items: FileItem[] }>(`/api/chat/files${conversationId ? `?conversationId=${encodeURIComponent(conversationId)}` : ''}`),
  });
  const items = (q.data?.items ?? []).filter((f) => !filter || f.name.toLowerCase().includes(filter.toLowerCase()));
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PaneHeader title="Files" subtitle={conversationId ? 'Files in this conversation.' : 'Files shared in your conversations (up to 25 MB each).'} />
      <div className="px-4 pt-3">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-3" aria-hidden />
          <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter by name" aria-label="Filter files by name" className="pl-10" />
        </div>
        {conversationId && (
          <Link href="/chat/files" className="mt-2 inline-block text-[13px] text-fg-2 underline">
            Show files from all conversations
          </Link>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 scrollbar-thin">
        {q.isLoading && <Skeleton className="h-40" />}
        {q.isError && <Banner tone="danger">{errText(q.error)}</Banner>}
        {q.data && !items.length && <EmptyState icon={<FileText className="size-5" />} title={filter ? 'No matching files' : 'No files yet'} description="Attach a file from any conversation with the paperclip button." />}
        <ul className="divide-y divide-divider overflow-hidden rounded-[20px] border border-divider empty:hidden">
          {items.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-2" aria-hidden>
                <FileText className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium">{f.name}</p>
                <p className="truncate text-[12px] text-fg-2">
                  {formatBytes(f.bytes)} · {f.uploader?.displayName ?? 'Former member'} ·{' '}
                  <Link href={`/chat/${f.conversationId}`} className="underline">
                    {f.conversationTitle}
                  </Link>{' '}
                  · {formatDateTime(f.createdAt, { dateStyle: 'medium' })}
                </p>
              </div>
              <a href={f.url} download className="inline-flex h-9 items-center rounded-full border border-divider px-3.5 text-[13px] font-medium hover:bg-surface-2">
                Download<span className="sr-only"> {f.name}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Chat search (UF-02 R1): keyword search across your conversations. */
export function ChatSearchView() {
  const [q, setQ] = React.useState('');
  const [term, setTerm] = React.useState('');
  React.useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);
  const r = useQuery({ queryKey: chatKeys.search(term), queryFn: () => api<{ results: SearchResult[] }>(`/api/chat/search?q=${encodeURIComponent(term)}`), enabled: term.length >= 2 });
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PaneHeader title="Search chats" subtitle="Searches messages and file names in conversations you’re in." />
      <form role="search" className="px-4 pt-3" onSubmit={(e) => e.preventDefault()}>
        <div className="relative max-w-lg">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-3" aria-hidden />
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search messages" aria-label="Search messages" className="pl-10" autoFocus />
        </div>
      </form>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 scrollbar-thin" aria-live="polite">
        {term.length < 2 && <p className="text-[13.5px] text-fg-2">Type at least two characters.</p>}
        {r.isFetching && <Skeleton className="h-24" />}
        {r.isError && <Banner tone="danger">{errText(r.error)}</Banner>}
        {r.data && term.length >= 2 && !r.data.results.length && <p className="text-[13.5px] text-fg-2">No messages match “{term}”.</p>}
        <ul className="flex flex-col gap-2">
          {r.data?.results.map((s) => (
            <li key={s.messageId}>
              <Link href={`/chat/${s.conversationId}`} className="block rounded-2xl border border-divider px-4 py-3 hover:bg-surface-2">
                <span className="flex items-baseline justify-between gap-2 text-[12.5px] text-fg-2">
                  <span className="truncate font-medium text-fg">{s.conversationTitle}</span>
                  <span className="shrink-0">{formatRelative(s.createdAt)}</span>
                </span>
                <span className="mt-1 block text-[14px]">
                  {s.sender && <span className="font-medium">{s.sender.displayName}: </span>}
                  <Snippet text={s.snippet} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const RETENTION_OPTIONS: { value: string; label: string }[] = [
  { value: 'keep', label: 'Keep indefinitely (default)' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
  { value: '180', label: '6 months' },
  { value: '365', label: '1 year' },
];

/** People: connections, invitations (received/sent), blocked list, and the retention setting (OQ-54 placeholder). */
export function ConnectionsView() {
  const qc = useQueryClient();
  const toast = useToast();
  const router = useRouter();
  const { openDialog } = useChatShell();
  const q = useQuery({ queryKey: chatKeys.connections, queryFn: () => api<ConnectionsResponse>('/api/chat/connections') });
  const settings = useQuery({ queryKey: chatKeys.settings, queryFn: () => api<{ retentionDays: number | null }>('/api/chat/settings') });
  const [confirm, setConfirm] = React.useState<{ kind: 'remove' | 'revoke'; id: string; name: string } | null>(null);

  async function act(fn: () => Promise<unknown>, ok: string) {
    try {
      await fn();
      qc.invalidateQueries({ queryKey: ['chat'] });
      toast(ok, 'success');
    } catch (err) {
      toast(errText(err), 'danger');
    }
  }
  async function message(userId: string) {
    try {
      const r = await post<{ id: string }>('/api/chat/conversations', { kind: 'direct', userId });
      router.push(`/chat/${r.id}`);
    } catch (err) {
      toast(errText(err), 'danger');
    }
  }

  const d = q.data;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PaneHeader
        title="People"
        subtitle="Connections are made by email invitation."
        actions={
          <Button size="sm" variant="primary" icon={<UserPlus className="size-4" aria-hidden />} onClick={() => openDialog('invite')}>
            Invite by email
          </Button>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto p-4 scrollbar-thin">
        {q.isLoading && <Skeleton className="h-48" />}
        {q.isError && <Banner tone="danger">{errText(q.error)}</Banner>}
        {d && (
          <div className="flex flex-col gap-6">
            {!d.emailVerified && (
              <Banner tone="warning" title="Confirm your email to invite people">
                Invitations can only be sent from a confirmed address. You can still accept invitations from the emailed link.
              </Banner>
            )}
            {d.invitations.received.length > 0 && (
              <InsetGroup title="Invitations for you">
                {d.invitations.received.map((inv) => (
                  <InsetRow
                    key={inv.id}
                    label={inv.inviter?.displayName ?? 'Someone'}
                    description={`${inv.inviter?.email ?? ''} · expires ${formatRelative(inv.expiresAt)}`}
                    control={
                      <div className="flex gap-2">
                        <Button size="sm" variant="primary" onClick={() => act(() => post(`/api/chat/invitations/${inv.id}`, { action: 'accept' }), 'Connected.')} disabled={!d.emailVerified} title={!d.emailVerified ? 'Use the link in the invitation email, or confirm your email first' : undefined}>
                          Accept
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => act(() => post(`/api/chat/invitations/${inv.id}`, { action: 'decline' }), 'Declined.')} disabled={!d.emailVerified}>
                          Decline
                        </Button>
                      </div>
                    }
                  />
                ))}
              </InsetGroup>
            )}
            <InsetGroup title={`Connections (${d.connections.length})`} footer={!d.connections.length ? 'No connections yet. Invite someone by email.' : undefined}>
              {d.connections.map((c) => (
                <InsetRow
                  key={c.id}
                  label={
                    <span className="flex items-center gap-2">
                      <Avatar id={c.id} name={c.displayName} size="sm" /> {c.displayName}
                    </span>
                  }
                  description={c.email}
                  control={
                    <div className="flex gap-1.5">
                      <Button size="sm" onClick={() => message(c.id)}>
                        Message
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setConfirm({ kind: 'remove', id: c.id, name: c.displayName })} aria-label={`Remove connection with ${c.displayName}`}>
                        <X className="size-4" aria-hidden />
                      </Button>
                    </div>
                  }
                />
              ))}
            </InsetGroup>
            {d.invitations.sent.length > 0 && (
              <InsetGroup title="Invitations you sent">
                {d.invitations.sent.map((inv) => (
                  <InsetRow
                    key={inv.id}
                    label={inv.email}
                    description={`Sent ${formatRelative(inv.createdAt)}`}
                    control={
                      <div className="flex items-center gap-2">
                        <InvitationStatus status={inv.status} />
                        {inv.status === 'pending' && (
                          <>
                            <Button size="sm" variant="ghost" onClick={() => act(() => post('/api/chat/invitations', { email: inv.email }), 'Invitation sent again.')}>
                              Resend
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setConfirm({ kind: 'revoke', id: inv.id, name: inv.email })}>
                              Revoke
                            </Button>
                          </>
                        )}
                      </div>
                    }
                  />
                ))}
              </InsetGroup>
            )}
            {d.blocked.length > 0 && (
              <InsetGroup title="Blocked" footer="Blocked people can’t message you or invite you. Unblocking doesn’t reconnect you.">
                {d.blocked.map((b) => (
                  <InsetRow
                    key={b.id}
                    label={b.displayName}
                    description={`Blocked ${formatRelative(b.blockedAt)}`}
                    control={
                      <Button size="sm" variant="ghost" onClick={() => act(() => del('/api/chat/blocks', { userId: b.id }), `Unblocked ${b.displayName}.`)}>
                        Unblock
                      </Button>
                    }
                  />
                ))}
              </InsetGroup>
            )}
            <InsetGroup
              title="Message retention"
              footer="Applies to messages and files you send. Removed items show as “Message deleted” for everyone, within a day of reaching the limit. The default is a placeholder until the retention policy is decided (OQ-54)."
            >
              <InsetRow
                label="Keep my messages and files"
                htmlFor="chat-retention"
                control={
                  <Select
                    id="chat-retention"
                    className="w-56"
                    value={settings.data?.retentionDays ? String(settings.data.retentionDays) : 'keep'}
                    disabled={settings.isLoading}
                    onChange={(e) =>
                      act(() => patch('/api/chat/settings', { retentionDays: e.target.value === 'keep' ? null : Number(e.target.value) }), 'Retention updated.')
                    }
                  >
                    {RETENTION_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                    {settings.data?.retentionDays && !RETENTION_OPTIONS.some((o) => o.value === String(settings.data!.retentionDays)) && (
                      <option value={String(settings.data.retentionDays)}>{settings.data.retentionDays} days</option>
                    )}
                  </Select>
                }
              />
            </InsetGroup>
            <PrivacyNote />
          </div>
        )}
      </div>
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        tone="danger"
        title={confirm?.kind === 'remove' ? `Remove ${confirm.name}?` : `Revoke the invitation to ${confirm?.name}?`}
        description={confirm?.kind === 'remove' ? 'You won’t be able to message each other directly until one of you invites the other again. Existing chats stay readable.' : 'The link in the email will stop working. Emails already sent can’t be recalled.'}
        confirmLabel={confirm?.kind === 'remove' ? 'Remove' : 'Revoke'}
        onConfirm={() => {
          const c = confirm;
          setConfirm(null);
          if (!c) return;
          if (c.kind === 'remove') void act(() => del(`/api/chat/connections/${c.id}`), 'Connection removed.');
          else void act(() => post(`/api/chat/invitations/${c.id}`, { action: 'revoke' }), 'Invitation revoked.');
        }}
      />
    </div>
  );
}
