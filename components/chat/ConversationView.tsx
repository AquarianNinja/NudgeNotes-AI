'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, Download, FileText, Flag, MoreHorizontal, Pencil, Share2, Trash2, UserPlus, Users, Video, LogOut, ExternalLink, Clock, AlertTriangle } from 'lucide-react';
import { api, del, patch, post, ApiClientError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { dayGroupLabel, formatBytes, formatDateTime, formatDuration } from '@/lib/format';
import { useLive } from '@/client/live';
import { useSendQueue } from '@/client/chat/use-send-queue';
import { Banner, Button, ConfirmDialog, Dialog, EmptyState, Field, IconButton, Input, Menu, Pill, Skeleton, Spinner, useToast } from '@/components/ui';
import { Avatar, kindLabel } from './bits';
import { chatKeys, PART_LABELS, type ConversationDetail, type MessageDto, type MessagesResponse, type PersonDto } from './chat-api';
import { Composer } from './Composer';
import { AddMembersDialog, ReportDialog, ShareMeetingDialog } from './dialogs';
import { MobileBack } from './ChatShell';
import { useChatShell } from './context';

const errText = (err: unknown) => (err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');

export function ConversationView({ conversationId }: { conversationId: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const { meId } = useChatShell();
  const detail = useQuery({ queryKey: chatKeys.conversation(conversationId), queryFn: () => api<ConversationDetail>(`/api/chat/conversations/${conversationId}`), retry: false });
  const messages = useInfiniteQuery({
    queryKey: chatKeys.messages(conversationId),
    queryFn: ({ pageParam }) => api<MessagesResponse>(`/api/chat/conversations/${conversationId}/messages?limit=60${pageParam ? `&before=${pageParam}` : ''}`),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasMore ? last.messages[0]?.createdAt : undefined),
    retry: false,
  });
  const sendQ = useSendQueue(conversationId);
  const [dialog, setDialog] = React.useState<null | 'add' | 'share' | 'leave' | 'block' | 'rename' | { report: { userId: string; name: string; messageId?: string } }>(null);
  const [editing, setEditing] = React.useState<MessageDto | null>(null);
  const [deleting, setDeleting] = React.useState<MessageDto | null>(null);
  const scroller = React.useRef<HTMLDivElement>(null);
  const nearBottom = React.useRef(true);

  const pages = React.useMemo(() => messages.data?.pages ?? [], [messages.data]);
  const list = React.useMemo(() => pages.slice().reverse().flatMap((p) => p.messages), [pages]);
  const people = React.useMemo(() => Object.assign({}, ...pages.map((p) => p.people)) as Record<string, PersonDto>, [pages]);
  const lastId = list[list.length - 1]?.id;
  const sentIds = React.useMemo(() => new Set(list.map((m) => m.clientMsgId)), [list]);
  const pending = sendQ.pending.filter((p) => !sentIds.has(p.clientMsgId));

  // Mark read when the newest message changes while this conversation is open.
  React.useEffect(() => {
    if (!lastId || document.visibilityState !== 'visible') return;
    void post(`/api/chat/conversations/${conversationId}/read`).then(() => qc.invalidateQueries({ queryKey: chatKeys.conversations })).catch(() => {});
  }, [lastId, conversationId, qc]);

  // Keep the view pinned to the newest message unless the reader scrolled up.
  React.useLayoutEffect(() => {
    const el = scroller.current;
    if (el && nearBottom.current) el.scrollTop = el.scrollHeight;
  }, [lastId, pending.length]);

  useLive('chat.updated', (d) => {
    if (d.conversationId === conversationId) qc.invalidateQueries({ queryKey: chatKeys.conversation(conversationId) });
  });

  if (detail.isError) {
    const notFound = detail.error instanceof ApiClientError && detail.error.status === 404;
    return (
      <div className="flex flex-1 flex-col p-4">
        <MobileBack />
        <EmptyState
          className="m-auto"
          icon={<AlertTriangle className="size-5" />}
          title={notFound ? 'Conversation not available' : 'Couldn’t load this conversation'}
          description={notFound ? 'It may have been removed, or you’re no longer a member.' : errText(detail.error)}
          action={!notFound ? <Button onClick={() => detail.refetch()}>Retry</Button> : undefined}
        />
      </div>
    );
  }
  if (detail.isLoading || !detail.data) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-5" aria-busy>
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="ml-auto h-12 w-1/2" />
      </div>
    );
  }

  const d = detail.data;
  const other = d.kind === 'direct' ? d.members.find((m) => m.id !== meId) : undefined;
  const recipients = d.members.filter((m) => m.id !== meId).length;
  const isOwner = d.myRole === 'owner';

  async function leave() {
    try {
      await del(`/api/chat/conversations/${conversationId}/members`, { userId: meId });
      qc.invalidateQueries({ queryKey: ['chat'] });
      router.push('/chat');
    } catch (err) {
      toast(errText(err), 'danger');
    }
  }
  async function block() {
    if (!other) return;
    try {
      await post('/api/chat/blocks', { userId: other.id });
      qc.invalidateQueries({ queryKey: ['chat'] });
      toast(`Blocked ${other.displayName}.`, 'success');
      setDialog(null);
    } catch (err) {
      toast(errText(err), 'danger');
    }
  }
  async function removeMsg() {
    if (!deleting) return;
    try {
      await del(`/api/chat/messages/${deleting.id}`);
      qc.invalidateQueries({ queryKey: chatKeys.messages(conversationId) });
    } catch (err) {
      toast(errText(err), 'danger');
    } finally {
      setDeleting(null);
    }
  }

  const menuItems: Parameters<typeof Menu>[0]['items'] = [];
  if (d.kind !== 'direct' && (d.kind === 'group' || isOwner)) menuItems.push({ label: 'Add people', icon: <UserPlus className="size-4" aria-hidden />, onSelect: () => setDialog('add') });
  if (d.kind !== 'direct' && (d.kind === 'group' || isOwner)) menuItems.push({ label: 'Rename', icon: <Pencil className="size-4" aria-hidden />, onSelect: () => setDialog('rename') });
  menuItems.push({ label: 'Share meeting content', icon: <Share2 className="size-4" aria-hidden />, onSelect: () => setDialog('share'), disabled: !d.canPost });
  menuItems.push({ label: 'Files in this chat', icon: <FileText className="size-4" aria-hidden />, onSelect: () => router.push(`/chat/files?conversationId=${conversationId}`) });
  if (d.kind !== 'direct' && !(d.kind === 'room' && isOwner)) menuItems.push('separator', { label: 'Leave', icon: <LogOut className="size-4" aria-hidden />, danger: true, onSelect: () => setDialog('leave') });
  if (other) {
    menuItems.push(
      'separator',
      { label: `Block ${other.displayName}`, icon: <Ban className="size-4" aria-hidden />, danger: true, onSelect: () => setDialog('block') },
      { label: `Report ${other.displayName}`, icon: <Flag className="size-4" aria-hidden />, danger: true, onSelect: () => setDialog({ report: { userId: other.id, name: other.displayName } }) },
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-divider px-3 py-2.5 sm:px-4">
        <div className="lg:hidden">
          <MobileBack label="Chats" />
        </div>
        <Avatar id={other?.id ?? d.id} name={d.title} kind={d.kind} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-semibold">{d.title}</h2>
          <p className="truncate text-[12.5px] text-fg-2">
            {kindLabel(d.kind)}
            {d.kind !== 'direct' && ` · ${d.members.length} ${d.members.length === 1 ? 'member' : 'members'}`}
            {other?.email && ` · ${other.email}`}
          </p>
        </div>
        {d.kind !== 'direct' && (
          <MembersButton members={d.members} />
        )}
        <Menu
          trigger={(p) => (
            <IconButton label="Conversation options" variant="plain" {...p}>
              <MoreHorizontal className="size-[18px]" />
            </IconButton>
          )}
          items={menuItems}
        />
      </header>

      {d.room && <RoomCard room={d.room} onShare={() => setDialog('share')} canPost={d.canPost} />}

      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
        }}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-4 scrollbar-thin sm:px-5"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label={`Messages in ${d.title}`}
      >
        {messages.hasNextPage && (
          <div className="mb-4 flex justify-center">
            <Button size="sm" variant="ghost" loading={messages.isFetchingNextPage} onClick={() => messages.fetchNextPage()}>
              Load earlier messages
            </Button>
          </div>
        )}
        {messages.isLoading && <Spinner className="mx-auto" label="Loading messages" />}
        {messages.isError && (
          <Banner tone="danger" title="Couldn’t load messages" action={<Button size="sm" onClick={() => messages.refetch()}>Retry</Button>}>
            {errText(messages.error)}
          </Banner>
        )}
        {!messages.isLoading && !list.some((m) => m.kind !== 'system') && !pending.length && (
          <p className="py-10 text-center text-[13.5px] text-fg-2">No messages yet. Say hello.</p>
        )}
        <MessageList
          messages={list}
          people={people}
          meId={meId}
          kind={d.kind}
          onEdit={setEditing}
          onDelete={setDeleting}
          onReport={(m) => m.senderId && setDialog({ report: { userId: m.senderId, name: people[m.senderId]?.displayName ?? 'this person', messageId: m.id } })}
        />
        {pending.map((p) => (
          <div key={p.clientMsgId} className="mt-2 flex flex-col items-end">
            <div className="max-w-[80%] whitespace-pre-wrap break-words rounded-[18px] rounded-br-md bg-action/70 px-3.5 py-2 text-[14.5px] text-on-action">{p.body}</div>
            <div className="mt-1 flex items-center gap-2 text-[11.5px] text-fg-2" role="status">
              {p.state === 'failed' ? (
                <>
                  <span className="text-danger-fg">Not sent: {p.lastError}</span>
                  <button className="underline" onClick={() => void sendQ.retry(p.clientMsgId)}>
                    Retry
                  </button>
                  <button className="underline" onClick={() => void sendQ.discard(p.clientMsgId)}>
                    Discard
                  </button>
                </>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3" aria-hidden />
                  {sendQ.online && !p.lastError ? 'Sending…' : 'Waiting for connection — will send automatically'}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {d.canPost ? (
        <Composer
          conversationId={conversationId}
          members={d.members}
          meId={meId}
          online={sendQ.online}
          persistent={sendQ.persistent}
          onSend={async (body, mentions) => {
            nearBottom.current = true;
            await sendQ.send({ conversationId, body, mentions });
          }}
          onShare={() => setDialog('share')}
        />
      ) : (
        <div className="border-t border-divider p-3">
          <Banner tone="info">{d.blockedReason}</Banner>
        </div>
      )}

      <AddMembersDialog open={dialog === 'add'} conversationId={conversationId} existing={d.members.map((m) => m.id)} onClose={() => setDialog(null)} />
      <ShareMeetingDialog open={dialog === 'share'} onClose={() => setDialog(null)} conversationId={conversationId} recipients={recipients} fixedMeetingId={d.room?.viewerIsOwner ? d.room.meetingId : null} />
      <RenameDialog open={dialog === 'rename'} conversationId={conversationId} current={d.title} onClose={() => setDialog(null)} />
      <ConfirmDialog
        open={dialog === 'leave'}
        onClose={() => setDialog(null)}
        onConfirm={leave}
        tone="danger"
        title={`Leave ${d.title}?`}
        description="You’ll stop receiving messages and lose access to its history and files. Someone can add you again later."
        confirmLabel="Leave"
      />
      <ConfirmDialog
        open={dialog === 'block'}
        onClose={() => setDialog(null)}
        onConfirm={block}
        tone="danger"
        title={`Block ${other?.displayName ?? ''}?`}
        description="You won’t be able to message each other, you’ll no longer be connected, and you won’t see their messages in shared groups. They aren’t notified."
        confirmLabel="Block"
      />
      {typeof dialog === 'object' && dialog && 'report' in dialog && (
        <ReportDialog open onClose={() => setDialog(null)} userId={dialog.report.userId} name={dialog.report.name} conversationId={conversationId} messageId={dialog.report.messageId} />
      )}
      <EditMessageDialog message={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={removeMsg}
        tone="danger"
        title="Delete this message?"
        description="It’s removed for everyone in this conversation, including any attached file."
        confirmLabel="Delete"
      />
    </div>
  );
}

function MembersButton({ members }: { members: (PersonDto & { role: 'owner' | 'member' })[] }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <IconButton label={`Members (${members.length})`} variant="plain" onClick={() => setOpen(true)}>
        <Users className="size-[18px]" />
      </IconButton>
      <Dialog open={open} onClose={() => setOpen(false)} title="Members" size="sm">
        <ul className="flex flex-col gap-2">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3">
              <Avatar id={m.id} name={m.displayName} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium">{m.displayName}</span>
                {m.email && <span className="block truncate text-[12px] text-fg-2">{m.email}</span>}
              </span>
              {m.role === 'owner' && <Pill>Owner</Pill>}
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  );
}

function RoomCard({ room, onShare, canPost }: { room: NonNullable<ConversationDetail['room']>; onShare: () => void; canPost: boolean }) {
  return (
    <div className="border-b border-divider bg-surface-2/60 px-3 py-3 sm:px-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky" aria-hidden>
          <Video className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">{room.title}</p>
          <p className="text-[12.5px] text-fg-2">
            {!room.available
              ? 'This meeting is no longer available.'
              : `Meeting Room · owned by ${room.viewerIsOwner ? 'you' : room.ownerName}${room.startedAt ? ` · ${formatDateTime(room.startedAt)}` : ''}${room.durationMs ? ` · ${formatDuration(room.durationMs)}` : ''}`}
          </p>
        </div>
        {room.available && room.viewerIsOwner && room.meetingId && (
          <div className="flex flex-wrap gap-2">
            <Link href={`/meetings/${room.meetingId}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-divider bg-surface px-3.5 text-[13px] font-medium hover:bg-surface-2">
              <ExternalLink className="size-3.5" aria-hidden /> Open meeting
            </Link>
            <Button size="sm" variant="primary" icon={<Share2 className="size-3.5" aria-hidden />} onClick={onShare} disabled={!canPost}>
              Share into room
            </Button>
          </div>
        )}
      </div>
      {room.available && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12.5px] text-fg-2">
          {room.viewerIsOwner ? (
            room.sharedParts.length ? (
              <>
                Shared here: {room.sharedParts.map((p) => <Pill key={p} tone="info">{PART_LABELS[p]}</Pill>)}
              </>
            ) : (
              'Nothing from this meeting has been shared here yet. Members see only what you share.'
            )
          ) : room.access.allowed ? (
            <>
              You can view: {room.access.parts.map((p) => <Pill key={p} tone="success">{PART_LABELS[p]}</Pill>)}
              <Link href={room.href ?? '/shared'} className="ml-1 underline">
                Open shared meeting
              </Link>
            </>
          ) : room.sharedParts.length ? (
            'Content was shared here, but you don’t currently have access. Ask the owner to share it with you.'
          ) : (
            'Nothing from this meeting has been shared with you yet.'
          )}
        </div>
      )}
    </div>
  );
}

function systemText(m: MessageDto, people: Record<string, PersonDto>, meId: string) {
  const name = (id: string | null | undefined) => (id === meId ? 'You' : (id && people[id]?.displayName) || 'Someone');
  const s = m.system!;
  const targets = s.targetIds.map((t) => (t === meId ? 'you' : (people[t]?.displayName ?? 'someone'))).join(', ');
  switch (s.event) {
    case 'created':
      return `${name(s.actorId)} created this conversation${targets ? ` with ${targets}` : ''}`;
    case 'added':
      return `${name(s.actorId)} added ${targets}`;
    case 'removed':
      return `${name(s.actorId)} removed ${targets}`;
    case 'left':
      return `${name(s.actorId)} left`;
    case 'renamed':
      return `${name(s.actorId)} renamed the conversation`;
  }
}

function MessageList({
  messages,
  people,
  meId,
  kind,
  onEdit,
  onDelete,
  onReport,
}: {
  messages: MessageDto[];
  people: Record<string, PersonDto>;
  meId: string;
  kind: 'direct' | 'group' | 'room';
  onEdit: (m: MessageDto) => void;
  onDelete: (m: MessageDto) => void;
  onReport: (m: MessageDto) => void;
}) {
  const days = messages.map((m) => dayGroupLabel(m.createdAt));
  return (
    <ol className="flex flex-col gap-1.5">
      {messages.map((m, i) => {
        const day = days[i];
        const showDay = i === 0 || days[i - 1] !== day;
        const mine = m.senderId === meId;
        const prev = messages[i - 1];
        const showName = !mine && kind !== 'direct' && m.kind !== 'system' && (!prev || prev.senderId !== m.senderId || prev.kind === 'system' || showDay);
        const sender = m.senderId ? people[m.senderId] : undefined;
        return (
          <React.Fragment key={m.id}>
            {showDay && (
              <li className="my-3 text-center text-[11.5px] font-medium uppercase tracking-wide text-fg-3" aria-hidden>
                {day}
              </li>
            )}
            {m.kind === 'system' ? (
              <li className="my-1 text-center text-[12px] text-fg-2">{systemText(m, people, meId)}</li>
            ) : (
              <li className={cn('group flex flex-col', mine ? 'items-end' : 'items-start')}>
                {showName && <span className="mb-0.5 ml-3 text-[12px] font-medium text-fg-2">{sender?.displayName ?? 'Former member'}</span>}
                <div className={cn('flex max-w-[85%] items-end gap-1', mine ? 'flex-row-reverse' : 'flex-row')}>
                  <Bubble m={m} mine={mine} people={people} meId={meId} />
                  {!m.deleted && (
                    <Menu
                      align={mine ? 'end' : 'start'}
                      trigger={(p) => (
                        <IconButton label="Message options" size="sm" variant="plain" {...p}>
                          <MoreHorizontal className="size-4" />
                        </IconButton>
                      )}
                      items={
                        mine
                          ? [
                              ...(m.kind === 'text' ? [{ label: 'Edit', icon: <Pencil className="size-4" aria-hidden />, onSelect: () => onEdit(m) }] : []),
                              { label: 'Delete', icon: <Trash2 className="size-4" aria-hidden />, danger: true, onSelect: () => onDelete(m) },
                            ]
                          : [{ label: 'Report message', icon: <Flag className="size-4" aria-hidden />, danger: true, onSelect: () => onReport(m) }]
                      }
                    />
                  )}
                </div>
                <span className="mx-3 mt-0.5 text-[11px] text-fg-3">
                  <span className="sr-only">{mine ? 'You' : (sender?.displayName ?? 'Someone')}, </span>
                  {formatDateTime(m.createdAt, { timeStyle: 'short' })}
                  {m.editedAt && !m.deleted && ' · edited'}
                </span>
              </li>
            )}
          </React.Fragment>
        );
      })}
    </ol>
  );
}

function Bubble({ m, mine, people, meId }: { m: MessageDto; mine: boolean; people: Record<string, PersonDto>; meId: string }) {
  const base = cn('rounded-[18px] px-3.5 py-2 text-[14.5px]', mine ? 'rounded-br-md bg-action text-on-action' : 'rounded-bl-md bg-surface-2 text-fg');
  if (m.deleted) return <div className={cn(base, 'italic opacity-70')}>Message deleted</div>;
  if (m.kind === 'file' && m.file) {
    const isImage = m.file.mime.startsWith('image/');
    return (
      <div className={cn(base, 'flex flex-col gap-2')}>
        {isImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`${m.file.url}?inline=1`} alt={m.file.name} className="max-h-60 max-w-full rounded-xl object-contain" loading="lazy" />
        )}
        <a href={m.file.url} download className="flex items-center gap-2 underline-offset-2 hover:underline">
          <Download className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 truncate">{m.file.name}</span>
          <span className="shrink-0 opacity-75">· {formatBytes(m.file.bytes)}</span>
        </a>
      </div>
    );
  }
  if (m.kind === 'share' && m.share) {
    const owner = m.share.ownerId === meId;
    return (
      <div className={cn(base, 'flex min-w-56 flex-col gap-2')}>
        <span className="text-[12px] font-medium opacity-80">Shared meeting content</span>
        <span className="font-semibold">{m.share.meetingTitle}</span>
        <span className="flex flex-wrap gap-1">
          {m.share.parts.map((p) => (
            <span key={p} className={cn('rounded-full px-2 py-0.5 text-[11.5px] font-medium', mine ? 'bg-on-action/15' : 'bg-surface')}>
              {PART_LABELS[p]}
            </span>
          ))}
        </span>
        {m.share.href ? (
          <Link href={m.share.href} className="inline-flex items-center gap-1 text-[13px] font-medium underline">
            <ExternalLink className="size-3.5" aria-hidden /> {owner ? 'Open meeting' : 'Open shared meeting'}
          </Link>
        ) : (
          <span className="text-[12.5px] opacity-80">{owner ? 'This meeting is no longer available.' : 'You don’t currently have access to this content.'}</span>
        )}
      </div>
    );
  }
  return (
    <div className={cn(base, 'whitespace-pre-wrap break-words')}>
      <MentionText text={m.body} mentions={m.mentions} people={people} mine={mine} />
    </div>
  );
}

function MentionText({ text, mentions, people, mine }: { text: string; mentions: string[]; people: Record<string, PersonDto>; mine: boolean }) {
  const names = mentions.map((id) => people[id]?.displayName).filter((n): n is string => !!n);
  if (!names.length) return <>{text}</>;
  const escaped = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const parts = text.split(new RegExp(`(@(?:${escaped.join('|')}))`, 'g'));
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('@') && names.includes(p.slice(1)) ? (
          <span key={i} className={cn('rounded px-0.5 font-semibold', mine ? 'bg-on-action/15' : 'bg-accent-soft text-accent-fg')}>
            {p}
          </span>
        ) : (
          <React.Fragment key={i}>{p}</React.Fragment>
        ),
      )}
    </>
  );
}

function EditMessageDialog({ message, onClose }: { message: MessageDto | null; onClose: () => void }) {
  return message ? <EditMessageBody key={message.id} message={message} onClose={onClose} /> : null;
}

function EditMessageBody({ message, onClose }: { message: MessageDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [text, setText] = React.useState(message.body);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  async function save() {
    setBusy(true);
    try {
      await patch(`/api/chat/messages/${message.id}`, { body: text });
      qc.invalidateQueries({ queryKey: chatKeys.messages(message.conversationId) });
      onClose();
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Edit message"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} disabled={!text.trim()} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      {error && <Banner tone="danger" className="mb-3">{error}</Banner>}
      <label htmlFor="edit-message" className="sr-only">
        Message
      </label>
      <textarea id="edit-message" value={text} onChange={(e) => setText(e.target.value)} rows={4} className="w-full rounded-xl border border-divider bg-surface px-3.5 py-2.5 text-[15px] focus:border-accent focus:outline-none" />
    </Dialog>
  );
}

function RenameDialog(props: { open: boolean; conversationId: string; current: string; onClose: () => void }) {
  return props.open ? <RenameBody {...props} /> : null;
}

function RenameBody({ open, conversationId, current, onClose }: { open: boolean; conversationId: string; current: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [title, setTitle] = React.useState(current);
  const [error, setError] = React.useState<string | null>(null);
  async function save() {
    try {
      await patch(`/api/chat/conversations/${conversationId}`, { title });
      qc.invalidateQueries({ queryKey: ['chat'] });
      onClose();
    } catch (err) {
      setError(errText(err));
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title="Rename"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!title.trim()} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      {error && <Banner tone="danger" className="mb-3">{error}</Banner>}
      <Field label="Name" htmlFor="rename-title">
        <Input id="rename-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
      </Field>
    </Dialog>
  );
}
