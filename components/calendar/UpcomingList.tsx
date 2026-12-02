'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Bot, CalendarDays, Link2, Mic, MoreHorizontal, Megaphone, RefreshCw } from 'lucide-react';
import { api, patch, post, ApiClientError } from '@/lib/api';
import { Banner, Button, ButtonLink, Card, Dialog, EmptyState, Field, IconButton, Input, Menu, Pill, Skeleton, StatusBadge, Textarea, useToast } from '@/components/ui';
import type { UpcomingEvent, UpcomingPayload } from '@/server/services/cs13-calendar/view';
import { SendBotDialog, type SendBotTarget } from '@/components/bots/SendBotDialog';
import { BotConflictPrompt } from '@/components/bots/BotConflictPrompt';
import { useBots } from '@/components/bots/useBots';
import { CalendarBanner } from './CalendarBanner';
import { AnchorButton } from '@/components/booking/AnchorButton';

/**
 * APP07-F017.2 Upcoming meetings list: today + 4 days, per-meeting actions (Send bot, Record here),
 * clash awareness (a suggestion only — a clash never authorises the bot), per-meeting auto-join
 * override (APP02-F002), link override (APP02-F004), delegation focus, and the APP07-F052 invite notice.
 */
type Payload = UpcomingPayload & {
  health: { banner: { kind: 'disconnected' | 'blocked'; provider: 'google' | 'microsoft' } | null; connections: unknown[]; operator: { google: boolean; microsoft: boolean } };
};

const ACTIVE_BOT = ['scheduled', 'joining', 'waiting', 'recording'];

export function UpcomingList() {
  const qc = useQueryClient();
  const toast = useToast();
  const bots = useBots();
  const q = useQuery({ queryKey: ['upcoming'], queryFn: () => api<Payload>('/api/calendar/upcoming'), refetchInterval: 60_000 });
  const [sendTarget, setSendTarget] = React.useState<SendBotTarget | null | undefined>(undefined);
  const sync = useMutation({
    mutationFn: () => post('/api/calendar/sync'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['upcoming'] });
      qc.invalidateQueries({ queryKey: ['calendar', 'status'] });
    },
    onError: (e) => toast(e instanceof ApiClientError ? e.message : 'Sync failed.', 'danger'),
  });

  const data = q.data;
  const tz = data?.timezone;
  const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz });
  const groups = React.useMemo(() => {
    const out = new Map<string, UpcomingEvent[]>();
    for (const e of data?.events ?? []) {
      const k = dayFmt.format(new Date(e.startsAt));
      out.set(k, [...(out.get(k) ?? []), e]);
    }
    return [...out.entries()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, tz]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button size="sm" icon={<Link2 className="size-4" aria-hidden />} onClick={() => setSendTarget(null)}>
          Paste meeting link
        </Button>
        {!!data?.health.connections.length && (
          <Button size="sm" variant="ghost" icon={<RefreshCw className="size-4" aria-hidden />} loading={sync.isPending} onClick={() => sync.mutate()}>
            Sync now
          </Button>
        )}
      </div>
      {data && <CalendarBanner health={data.health} />}
      {q.isLoading ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : q.isError || !data ? (
        <Banner tone="danger" title="Upcoming meetings could not load">
          Try again in a moment.
        </Banner>
      ) : !data.health.connections.length ? (
        <EmptyState
          icon={<CalendarDays className="size-5" aria-hidden />}
          title="Connect your calendar"
          description={
            data.health.operator.google || data.health.operator.microsoft
              ? 'See today and the next 4 days, send your bot, and start recordings linked to the right meeting.'
              : 'Calendar connections are not configured by the operator yet. You can still paste a meeting link for the bot.'
          }
          action={
            <ButtonLink href="/settings/calendar" variant="primary">
              Calendar settings
            </ButtonLink>
          }
        />
      ) : data.events.length === 0 ? (
        <EmptyState icon={<CalendarDays className="size-5" aria-hidden />} title="Nothing in the next 5 days" description="Meetings from your connected calendars appear here." />
      ) : (
        groups.map(([day, events]) => (
          <section key={day} aria-label={day} className="flex flex-col gap-2">
            <h3 className="label-caps px-1">{day}</h3>
            <ul className="flex flex-col gap-2">
              {events.map((e) => (
                <li key={e.id}>
                  <EventCard event={e} timezone={tz} onSend={(t) => setSendTarget(t)} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      <SendBotDialog open={sendTarget !== undefined} onClose={() => setSendTarget(undefined)} target={sendTarget ?? null} center={bots.data} timezone={tz} />
    </div>
  );
}

function EventCard({ event: e, timezone, onSend }: { event: UpcomingEvent; timezone?: string; onSend: (t: SendBotTarget) => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [linkOpen, setLinkOpen] = React.useState(false);
  const [focusOpen, setFocusOpen] = React.useState(false);
  const [conflictOpen, setConflictOpen] = React.useState(false);
  const [writeNeeded, setWriteNeeded] = React.useState<string | null>(null);
  const timeFmt = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', timeZone: timezone });
  const update = useMutation({
    mutationFn: (body: Record<string, unknown>) => patch(`/api/calendar/events/${e.id}`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['upcoming'] });
      qc.invalidateQueries({ queryKey: ['bots'] });
    },
    onError: (err) => toast(err instanceof ApiClientError ? err.message : 'Not saved.', 'danger'),
  });
  const notice = useMutation({
    mutationFn: () => post(`/api/calendar/events/${e.id}/notice`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['upcoming'] });
      toast('Recording notice added to the invite.', 'success');
    },
    onError: (err) => {
      if (err instanceof ApiClientError && err.code === 'calendar_write_required') setWriteNeeded(String(err.details?.connectUrl ?? '/settings/calendar'));
      else toast(err instanceof ApiClientError ? err.message : 'The notice could not be added.', 'danger');
    },
  });
  const bot = e.bot;
  const botActive = !!bot && ACTIVE_BOT.includes(bot.state);
  const target: SendBotTarget = { eventId: e.id, title: e.title, startsAt: e.startsAt, endsAt: e.endsAt, platformLabel: e.link?.platformLabel ?? null, linkUrl: e.link?.url ?? null, instructions: e.delegationInstructions };
  const recordHref = `/record?event=${encodeURIComponent(e.id)}`;

  return (
    <Card className="px-4 py-3.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-fg-2">
            <span className="tabular font-medium text-fg">
              {timeFmt.format(new Date(e.startsAt))}–{timeFmt.format(new Date(e.endsAt))}
            </span>
            {e.inProgress && <Pill tone="progress">In progress</Pill>}
            {e.link ? <Pill tone="info">{e.link.platformLabel}</Pill> : <Pill>No meeting link</Pill>}
            {e.selfResponse === 'tentative' && <Pill>Tentative</Pill>}
            {e.isOrganizer && <span>You organise</span>}
          </div>
          <div className="mt-1 font-medium">{e.title}</div>
          {e.conflictsWith.length > 0 && (
            <p className="mt-1.5 flex items-start gap-1.5 text-[13px] text-warning">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                Clashes with {e.conflictsWith.map((c) => c.title).join(', ')}. Can’t attend both? You could send your bot to one of them.
              </span>
            </p>
          )}
          {!e.link && e.linkReason && <p className="mt-1.5 text-[13px] text-fg-2">{e.linkReason}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
            {bot ? (
              <>
                <StatusBadge machine="bot" state={bot.state} />
                {bot.failure && <span className="text-danger-fg">{bot.failure.title}</span>}
                {bot.state === 'scheduled' && bot.consentState === 'needs_confirmation' && <span className="text-warning">Confirm the notice in the Bot Center</span>}
              </>
            ) : (
              <span className="text-fg-2">
                {e.botMode === 'send' ? 'Bot: always for this meeting. ' : e.botMode === 'skip' ? 'Bot: never for this meeting. ' : ''}
                {e.autoJoin.join ? 'Your bot will be scheduled for this meeting.' : e.autoJoin.detail}
              </span>
            )}
            {e.noticeAddedAt && <Pill tone="success">Notice in invite</Pill>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {!botActive && (
            <Button size="sm" variant="primary" icon={<Bot className="size-4" aria-hidden />} disabled={!e.link} onClick={() => onSend(target)}>
              Send bot
            </Button>
          )}
          {botActive ? (
            <Button size="sm" icon={<Mic className="size-4" aria-hidden />} onClick={() => setConflictOpen(true)}>
              Record here
            </Button>
          ) : (
            <ButtonLink size="sm" href={recordHref} icon={<Mic className="size-4" aria-hidden />}>
              Record here
            </ButtonLink>
          )}
          <Menu
            trigger={(p) => (
              <IconButton label={`More options for ${e.title}`} size="sm" variant="plain" {...p}>
                <MoreHorizontal className="size-4" />
              </IconButton>
            )}
            items={[
              { label: 'Bot: follow my auto-join rules', onSelect: () => update.mutate({ botMode: 'default' }), disabled: e.botMode === 'default' },
              { label: 'Bot: always join this meeting', onSelect: () => update.mutate({ botMode: 'send' }), disabled: e.botMode === 'send' },
              { label: 'Bot: never join this meeting', onSelect: () => update.mutate({ botMode: 'skip' }), disabled: e.botMode === 'skip' },
              'separator',
              { label: 'Choose the meeting link…', icon: <Link2 className="size-4" aria-hidden />, onSelect: () => setLinkOpen(true) },
              { label: 'Briefing focus…', onSelect: () => setFocusOpen(true) },
              ...(e.isOrganizer && !e.noticeAddedAt ? [{ label: 'Add recording notice to invite', icon: <Megaphone className="size-4" aria-hidden />, onSelect: () => notice.mutate() } as const] : []),
            ]}
          />
        </div>
      </div>
      <LinkDialog open={linkOpen} onClose={() => setLinkOpen(false)} event={e} onSave={(v) => update.mutate({ linkOverride: v })} />
      <FocusDialog open={focusOpen} onClose={() => setFocusOpen(false)} initial={e.delegationInstructions ?? ''} onSave={(v) => update.mutate({ delegationInstructions: v || null })} />
      {bot && botActive && <BotConflictPrompt open={conflictOpen} onClose={() => setConflictOpen(false)} bot={{ id: bot.id, state: bot.state, meetingId: bot.meetingId }} eventId={e.id} />}
      <Dialog
        open={!!writeNeeded}
        onClose={() => setWriteNeeded(null)}
        size="sm"
        title="Allow calendar editing"
        description="Adding a recording notice edits the invite. We ask for calendar edit access only now, when you first use it."
        footer={
          <>
            <Button variant="ghost" onClick={() => setWriteNeeded(null)}>
              Not now
            </Button>
            <AnchorButton href={writeNeeded ?? '/settings/calendar'} variant="primary">
              Grant access
            </AnchorButton>
          </>
        }
      />
    </Card>
  );
}

type LinkDialogProps = { open: boolean; onClose: () => void; event: UpcomingEvent; onSave: (v: string | null) => void };

/** Remount on open so the form starts from the current values (no setState-in-effect). */
function LinkDialog(props: LinkDialogProps) {
  return <LinkDialogInner key={props.open ? 'open' : 'closed'} {...props} />;
}

function LinkDialogInner({ open, onClose, event: e, onSave }: LinkDialogProps) {
  const [v, setV] = React.useState(e.linkOverride ?? '');
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Meeting link for the bot"
      description="Real meeting links in the invite are preferred over the calendar's default link. Only supported services are followed."
      footer={
        <>
          {e.linkOverride && (
            <Button
              variant="ghost"
              onClick={() => {
                onSave(null);
                onClose();
              }}
            >
              Use detected link
            </Button>
          )}
          <Button
            variant="primary"
            disabled={!v.trim()}
            onClick={() => {
              onSave(v.trim());
              onClose();
            }}
          >
            Use this link
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 text-[13.5px]">
        {e.link && (
          <p>
            Current: <span className="font-medium">{e.link.platformLabel}</span> <span className="break-all text-fg-2">{e.link.url}</span>
            {e.link.passcode ? ` · passcode ${e.link.passcode}` : ''}
          </p>
        )}
        {e.otherLinks.length > 0 && (
          <div>
            <div className="label-caps mb-1">Other meeting links in the invite</div>
            <ul className="flex flex-col gap-1">
              {e.otherLinks.map((l) => (
                <li key={l.url}>
                  <button type="button" className="min-h-11 break-all text-left text-accent-fg underline" onClick={() => setV(l.url)}>
                    {l.platformLabel}: {l.url}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {e.rejectedLinks.length > 0 && (
          <div>
            <div className="label-caps mb-1">Links the bot will not follow</div>
            <ul className="flex flex-col gap-1 text-fg-2">
              {e.rejectedLinks.map((r) => (
                <li key={r.url} className="break-all">
                  {r.url} — {r.reason}
                </li>
              ))}
            </ul>
          </div>
        )}
        <Field label="Meeting link" htmlFor={`link-${e.id}`}>
          <Input id={`link-${e.id}`} inputMode="url" value={v} onChange={(ev) => setV(ev.target.value)} placeholder="https://…" />
        </Field>
      </div>
    </Dialog>
  );
}

type FocusDialogProps = { open: boolean; onClose: () => void; initial: string; onSave: (v: string) => void };

function FocusDialog(props: FocusDialogProps) {
  return <FocusDialogInner key={props.open ? 'open' : 'closed'} {...props} />;
}

function FocusDialogInner({ open, onClose, initial, onSave }: FocusDialogProps) {
  const [v, setV] = React.useState(initial);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Briefing focus"
      description="Tell your briefing what to look out for (for example: budget questions, anything about the launch date). It never authorises the bot to act or answer."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onSave(v.trim());
              onClose();
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <Field label="Focus instructions" htmlFor="focus-text">
        <Textarea id="focus-text" rows={4} maxLength={2000} value={v} onChange={(ev) => setV(ev.target.value)} />
      </Field>
    </Dialog>
  );
}
