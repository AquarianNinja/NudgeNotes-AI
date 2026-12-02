'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, ShieldCheck } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Banner, Button, Dialog, EmptyState, Field, Input, Select, Skeleton, useToast } from '@/components/ui';
import { newClientMsgId } from '@/client/chat/send-queue';
import { Avatar } from './bits';
import { chatKeys, PART_LABELS, type ConnectionsResponse } from './chat-api';

const errText = (err: unknown) => (err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');

/** Mount a dialog's body only while it is open, so its form state starts fresh every time. */
function whenOpen<P extends { open: boolean }>(Body: React.ComponentType<P>) {
  function Gated(props: P) {
    return props.open ? <Body {...props} /> : null;
  }
  return Gated;
}

function useConnections(enabled = true) {
  return useQuery({ queryKey: chatKeys.connections, queryFn: () => api<ConnectionsResponse>('/api/chat/connections'), enabled });
}

/** Pick connected people (single for a DM, multiple for groups/rooms). Only connections can be added (UF-02 email-based connections). */
function PeoplePicker({ multiple, value, onChange, exclude = [] }: { multiple: boolean; value: string[]; onChange: (ids: string[]) => void; exclude?: string[] }) {
  const q = useConnections();
  const [filter, setFilter] = React.useState('');
  const id = React.useId();
  if (q.isLoading) return <Skeleton className="h-32 w-full" />;
  if (q.isError) return <Banner tone="danger">Couldn’t load your connections. {errText(q.error)}</Banner>;
  const people = (q.data?.connections ?? []).filter((p) => !exclude.includes(p.id));
  if (!people.length) {
    return <EmptyState title="No connections to add" description="Invite people by email first. They appear here once they accept." className="py-8" />;
  }
  const shown = people.filter((p) => !filter || p.displayName.toLowerCase().includes(filter.toLowerCase()) || p.email?.toLowerCase().includes(filter.toLowerCase()));
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-3" aria-hidden />
        <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter people" aria-label="Filter people" className="pl-10" />
      </div>
      <fieldset className="max-h-64 overflow-y-auto rounded-2xl border border-divider scrollbar-thin">
        <legend className="sr-only">{multiple ? 'Choose people' : 'Choose a person'}</legend>
        {shown.map((p) => {
          const checked = value.includes(p.id);
          return (
            <label key={p.id} htmlFor={`${id}-${p.id}`} className="flex min-h-14 cursor-pointer items-center gap-3 border-b border-divider px-3 py-2 last:border-b-0 hover:bg-surface-2">
              <input
                id={`${id}-${p.id}`}
                type={multiple ? 'checkbox' : 'radio'}
                name={`${id}-people`}
                checked={checked}
                onChange={() => onChange(multiple ? (checked ? value.filter((v) => v !== p.id) : [...value, p.id]) : [p.id])}
                className="size-5 accent-accent"
              />
              <Avatar id={p.id} name={p.displayName} size="sm" />
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-medium">{p.displayName}</span>
                {p.email && <span className="block truncate text-[12px] text-fg-2">{p.email}</span>}
              </span>
            </label>
          );
        })}
        {!shown.length && <p className="px-3 py-4 text-[13px] text-fg-2">No one matches “{filter}”.</p>}
      </fieldset>
    </div>
  );
}

export const NewChatDialog = whenOpen(NewChatDialogBody);
function NewChatDialogBody({ open, group, onClose }: { open: boolean; group: boolean; onClose: () => void }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [selected, setSelected] = React.useState<string[]>([]);
  const [title, setTitle] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const r = await post<{ id: string }>('/api/chat/conversations', group ? { kind: 'group', title, memberIds: selected } : { kind: 'direct', userId: selected[0] });
      qc.invalidateQueries({ queryKey: chatKeys.conversations });
      onClose();
      router.push(`/chat/${r.id}`);
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={group ? 'New group' : 'New message'}
      description={group ? 'Groups are for people you’re connected with.' : 'Message someone you’re connected with.'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} disabled={!selected.length || (group && !title.trim())} onClick={create}>
            {group ? 'Create group' : 'Open chat'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <Banner tone="danger">{error}</Banner>}
        {group && (
          <Field label="Group name" htmlFor="group-name">
            <Input id="group-name" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="e.g. Launch team" />
          </Field>
        )}
        <PeoplePicker multiple={group} value={selected} onChange={setSelected} />
      </div>
    </Dialog>
  );
}

interface MeetingOption {
  id: string;
  title: string;
  startedAt: number | null;
}

/** UF-02 Meeting Room: one per meeting, created by the owner, members chosen by the owner. */
export const NewRoomDialog = whenOpen(NewRoomDialogBody);
function NewRoomDialogBody({ open, meetingId: initialMeeting, onClose }: { open: boolean; meetingId?: string; onClose: () => void }) {
  const router = useRouter();
  const qc = useQueryClient();
  const meetings = useQuery({ queryKey: ['meetings', 'room-picker'], queryFn: () => api<{ items: MeetingOption[] }>('/api/meetings?limit=100'), enabled: open });
  const [meetingId, setMeetingId] = React.useState(initialMeeting ?? '');
  // null = use the meeting title as the default room name.
  const [titleInput, setTitle] = React.useState<string | null>(null);
  const [members, setMembers] = React.useState<string[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const existing = useQuery({
    queryKey: ['chat', 'room-for', meetingId],
    queryFn: () => api<{ room: { id: string; title: string | null } | null }>(`/api/chat/rooms?meetingId=${encodeURIComponent(meetingId)}`),
    enabled: open && !!meetingId,
  });
  const title = titleInput ?? meetings.data?.items.find((x) => x.id === meetingId)?.title ?? '';

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const r = await post<{ id: string }>('/api/chat/rooms', { meetingId, title, memberIds: members });
      qc.invalidateQueries({ queryKey: chatKeys.conversations });
      onClose();
      router.push(`/chat/${r.id}`);
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }

  const room = existing.data?.room;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title="New Meeting Room"
      description="A room is linked to one of your meetings. Only people you add can join. Adding someone does not share any meeting content — you share parts separately, with confirmation."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          {room ? (
            <Button
              variant="primary"
              onClick={() => {
                onClose();
                router.push(`/chat/${room.id}`);
              }}
            >
              Open existing room
            </Button>
          ) : (
            <Button variant="primary" loading={busy} disabled={!meetingId || !title.trim()} onClick={create}>
              Create room
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <Banner tone="danger">{error}</Banner>}
        <Field label="Meeting" htmlFor="room-meeting" hint={meetings.isError ? 'Couldn’t load your meetings.' : undefined}>
          <Select
            id="room-meeting"
            value={meetingId}
            onChange={(e) => {
              setMeetingId(e.target.value);
              setTitle(null);
            }}
            disabled={meetings.isLoading}
          >
            <option value="">{meetings.isLoading ? 'Loading meetings…' : 'Choose a meeting'}</option>
            {meetings.data?.items.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
                {m.startedAt ? ` — ${formatDateTime(m.startedAt, { dateStyle: 'medium' })}` : ''}
              </option>
            ))}
          </Select>
        </Field>
        {room ? (
          <Banner tone="info" title="This meeting already has a room">
            Each meeting has one Meeting Room. Open it to add people or share content.
          </Banner>
        ) : (
          <>
            <Field label="Room name" htmlFor="room-title" hint="Members see this name. It defaults to the meeting title — change it if the title is sensitive.">
              <Input id="room-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
            </Field>
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium">Members (optional)</span>
              <PeoplePicker multiple value={members} onChange={setMembers} />
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}

export const InviteDialog = whenOpen(InviteDialogBody);
function InviteDialogBody({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const conns = useConnections(open);
  const [email, setEmail] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await post<{ status: 'sent' | 'connected' }>('/api/chat/invitations', { email });
      qc.invalidateQueries({ queryKey: ['chat'] });
      toast(r.status === 'connected' ? 'They had already invited you — you’re now connected.' : 'Invitation sent.', 'success');
      onClose();
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }

  const unverified = conns.data && !conns.data.emailVerified;
  return (
    <Dialog open={open} onClose={onClose} title="Invite by email" description="They get an email with a link to accept or decline. People without an account create one first, with this address.">
      <form onSubmit={send} className="flex flex-col gap-4" noValidate>
        {unverified && (
          <Banner tone="warning" title="Confirm your email first">
            To prevent spam, only people with a confirmed email address can send invitations.
          </Banner>
        )}
        {error && <Banner tone="danger">{error}</Banner>}
        <Field label="Email address" htmlFor="invite-email">
          <Input id="invite-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <p className="text-[12.5px] text-fg-2">The email shows your name and email address. If they don’t want to connect, they can decline or ignore it.</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy} disabled={!email.includes('@') || !!unverified}>
            Send invitation
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export const AddMembersDialog = whenOpen(AddMembersDialogBody);
function AddMembersDialogBody({ open, conversationId, existing, onClose }: { open: boolean; conversationId: string; existing: string[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [selected, setSelected] = React.useState<string[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  async function add() {
    setBusy(true);
    setError(null);
    try {
      await post(`/api/chat/conversations/${conversationId}/members`, { userIds: selected });
      qc.invalidateQueries({ queryKey: ['chat'] });
      onClose();
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add people"
      description="New members can read earlier messages here. Adding someone does not share any meeting content with them."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} disabled={!selected.length} onClick={add}>
            Add {selected.length || ''}
          </Button>
        </>
      }
    >
      {error && <Banner tone="danger" className="mb-3">{error}</Banner>}
      <PeoplePicker multiple value={selected} onChange={setSelected} exclude={existing} />
    </Dialog>
  );
}

const PARTS = ['summary', 'notes', 'actions', 'transcript', 'audio'] as const;

/**
 * Share meeting content into chat (UF-02 → APP07-F032/F033): owner-only, per part, summary-only suggested,
 * explicit confirmation step, always through the access policy on the server.
 */
export const ShareMeetingDialog = whenOpen(ShareMeetingDialogBody);
function ShareMeetingDialogBody({
  open,
  onClose,
  conversationId,
  recipients,
  fixedMeetingId,
}: {
  open: boolean;
  onClose: () => void;
  conversationId: string;
  recipients: number;
  fixedMeetingId?: string | null;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const meetings = useQuery({ queryKey: ['meetings', 'share-picker'], queryFn: () => api<{ items: MeetingOption[] }>('/api/meetings?limit=100'), enabled: open });
  const [meetingId, setMeetingId] = React.useState(fixedMeetingId ?? '');
  // Summary-only is suggested (APP07-F032).
  const [parts, setParts] = React.useState<string[]>(['summary']);
  const [step, setStep] = React.useState<'choose' | 'confirm'>('choose');
  const [error, setError] = React.useState<{ title: string; text: string } | null>(null);
  const [busy, setBusy] = React.useState(false);
  // One id per dialog session: a retried confirm never posts the share twice.
  const [clientMsgId] = React.useState(() => newClientMsgId());

  const meeting = meetings.data?.items.find((m) => m.id === meetingId);
  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      const r = await post<{ deferredParts?: string[] }>(`/api/chat/conversations/${conversationId}/share`, { meetingId, parts, confirmed: true, clientMsgId });
      qc.invalidateQueries({ queryKey: ['chat'] });
      const deferred = r.deferredParts ?? [];
      // OQ-46: parts that weren't ready were not shared; say so instead of implying they were.
      toast(deferred.length ? `Shared. Not ready yet, so not shared: ${deferred.map((p) => PART_LABELS[p] ?? p).join(', ')}.` : 'Shared.', 'success');
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'sharing_unavailable') setError({ title: 'Sharing is not available yet', text: `${err.message}` });
      else setError({ title: 'Nothing was shared', text: errText(err) });
      setStep('choose');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={step === 'choose' ? 'Share meeting content' : 'Confirm what you’re sharing'}
      description={step === 'choose' ? 'Choose a meeting and the parts to share. Sharing one part never exposes another.' : undefined}
      footer={
        step === 'choose' ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" disabled={!meetingId || !parts.length} onClick={() => setStep('confirm')}>
              Review
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={() => setStep('choose')}>
              Back
            </Button>
            <Button variant="primary" loading={busy} onClick={confirm}>
              Share with {recipients} {recipients === 1 ? 'person' : 'people'}
            </Button>
          </>
        )
      }
    >
      {error && (
        <Banner tone={error.title.startsWith('Sharing is not') ? 'warning' : 'danger'} title={error.title} className="mb-4">
          {error.text}
        </Banner>
      )}
      {step === 'choose' ? (
        <div className="flex flex-col gap-4">
          <Field label="Meeting" htmlFor="share-meeting" hint="Only meetings you own can be shared.">
            <Select id="share-meeting" value={meetingId} onChange={(e) => setMeetingId(e.target.value)} disabled={!!fixedMeetingId || meetings.isLoading}>
              <option value="">{meetings.isLoading ? 'Loading meetings…' : 'Choose a meeting'}</option>
              {meetings.data?.items.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-[13px] font-medium">Parts to share</legend>
            {PARTS.map((p) => (
              <label key={p} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-divider px-3 py-2 hover:bg-surface-2">
                <input type="checkbox" className="size-5 accent-accent" checked={parts.includes(p)} onChange={() => setParts((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]))} />
                <span className="flex-1 text-[14px]">{PART_LABELS[p]}</span>
                {p === 'summary' && <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11.5px] font-medium text-success">Suggested</span>}
              </label>
            ))}
          </fieldset>
          {parts.some((p) => p !== 'summary') && (
            <Banner tone="warning">You’re sharing more than the summary. Transcripts and audio can contain sensitive details — check before sharing.</Banner>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3 text-[14px]">
          <div className="flex items-start gap-3 rounded-2xl bg-surface-2 p-4">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
            <div>
              <p className="font-medium">{meeting?.title ?? 'Selected meeting'}</p>
              <p className="mt-1 text-fg-2">
                {parts.map((p) => PART_LABELS[p]).join(', ')} — for the {recipients} other {recipients === 1 ? 'member' : 'members'} of this conversation.
              </p>
            </div>
          </div>
          <ul className="list-disc pl-5 text-[13px] text-fg-2">
            <li>Recipients see published versions only.</li>
            <li>People added to this conversation later don’t get access automatically.</li>
            <li>If someone leaves or is removed, their access through this conversation ends.</li>
            <li>Parts that are still processing aren’t shared until you share them again.</li>
            <li>The meeting title will be visible in this conversation.</li>
            <li>You can review or revoke access from the meeting’s Share tab.</li>
          </ul>
        </div>
      )}
    </Dialog>
  );
}

const REASONS = [
  { value: 'spam', label: 'Spam or unwanted invitations' },
  { value: 'harassment', label: 'Harassment or abuse' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'other', label: 'Something else' },
] as const;

/** OQ-53 placeholder: reports are stored for review; optional block at the same time. */
export function ReportDialog({ open, onClose, userId, name, conversationId, messageId }: { open: boolean; onClose: () => void; userId: string; name: string; conversationId?: string; messageId?: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [reason, setReason] = React.useState<string>('spam');
  const [block, setBlock] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await post('/api/chat/reports', { userId, reason, conversationId, messageId, block });
      qc.invalidateQueries({ queryKey: ['chat'] });
      toast(block ? `Reported and blocked ${name}.` : 'Report sent.', 'success');
      onClose();
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={`Report ${name}`}
      description="Reports are kept for review. They aren’t shared with the person you report."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" loading={busy} onClick={submit}>
            Report
          </Button>
        </>
      }
    >
      {error && <Banner tone="danger" className="mb-3">{error}</Banner>}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-[13px] font-medium">Reason</legend>
        {REASONS.map((r) => (
          <label key={r.value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2 hover:bg-surface-2">
            <input type="radio" name="report-reason" className="size-5 accent-accent" checked={reason === r.value} onChange={() => setReason(r.value)} />
            <span className="text-[14px]">{r.label}</span>
          </label>
        ))}
      </fieldset>
      <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2 hover:bg-surface-2">
        <input type="checkbox" className="size-5 accent-accent" checked={block} onChange={(e) => setBlock(e.target.checked)} />
        <span className="text-[14px]">Also block {name}</span>
      </label>
    </Dialog>
  );
}
