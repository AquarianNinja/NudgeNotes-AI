'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bot, LogOut, RotateCcw, ShieldAlert, X } from 'lucide-react';
import { post, ApiClientError } from '@/lib/api';
import { formatDuration } from '@/lib/format';
import { Banner, Button, ButtonLink, Card, ConfirmDialog, Dialog, EmptyState, Field, Pill, Skeleton, StatusBadge, Textarea, useToast } from '@/components/ui';
import { useBots, type BotCenterData, type BotView } from './useBots';
import { useNow } from '@/components/booking/useNow';

/**
 * Bot Center (APP07-F017.2): scheduled, joining, waiting, recording, processing, completed, failed,
 * cancelled (bot machine, X-05). Leaving reasons (APP02-F008) and failure causes (APP07-F017.4) are
 * shown per bot; "Leave now" always saves what was recorded. Extra minutes beyond the credit hold
 * wait for the user's decision (APP02-F009).
 */
const IN_CALL = ['joining', 'waiting', 'recording'];

export function BotCenter({ timezone }: { timezone?: string }) {
  const q = useBots();
  const data = q.data;
  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
      </div>
    );
  }
  if (q.isError || !data) return <Banner tone="danger" title="The Bot Center could not load">Try again in a moment.</Banner>;
  const active = data.bots.filter((b) => IN_CALL.includes(b.state) || b.state === 'processing');
  const scheduled = data.bots.filter((b) => b.state === 'scheduled');
  const recent = data.bots.filter((b) => ['completed', 'failed', 'cancelled'].includes(b.state));
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-fg-2">
        <Pill tone={data.activeCount >= data.limit ? 'warning' : 'neutral'}>
          {data.activeCount} of {data.limit} bots in meetings
        </Pill>
        {!data.webhooks && data.available && <span>Status updates refresh every minute.</span>}
      </div>
      {!data.available && (
        <Banner tone="warning" title="Meeting bots are not available">
          {data.unavailableHint}
        </Banner>
      )}
      {data.pendingCharges.length > 0 && <PendingCharges data={data} />}
      {data.bots.length === 0 ? (
        <EmptyState icon={<Bot className="size-5" aria-hidden />} title="No bots yet" description="Send your bot to a meeting from the list above, or paste a meeting link." />
      ) : (
        <>
          <BotGroup title="In meetings" bots={active} data={data} timezone={timezone} />
          <BotGroup title="Scheduled" bots={scheduled} data={data} timezone={timezone} />
          <BotGroup title="Recent" bots={recent} data={data} timezone={timezone} />
        </>
      )}
    </div>
  );
}

function BotGroup({ title, bots, data, timezone }: { title: string; bots: BotView[]; data: BotCenterData; timezone?: string }) {
  if (!bots.length) return null;
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h3 className="label-caps px-1">{title}</h3>
      <ul className="flex flex-col gap-2">
        {bots.map((b) => (
          <li key={b.id}>
            <BotCard bot={b} data={data} timezone={timezone} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function BotCard({ bot, data, timezone }: { bot: BotView; data: BotCenterData; timezone?: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [confirmLeave, setConfirmLeave] = React.useState(false);
  const [consentOpen, setConsentOpen] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const now = useNow();
  const act = useMutation({
    mutationFn: (body: Record<string, unknown>) => post(`/api/bots/${bot.id}`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bots'] });
      qc.invalidateQueries({ queryKey: ['upcoming'] });
    },
    onError: (e) => toast(e instanceof ApiClientError ? e.message : 'That did not work. Try again.', 'danger'),
  });
  const fmt = (t: number) => new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: timezone }).format(new Date(t));
  const inCall = IN_CALL.includes(bot.state);
  return (
    <Card className="px-4 py-3.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge machine="bot" state={bot.state} />
            <span className="text-[12.5px] text-fg-2">{bot.platformLabel}</span>
            {bot.origin === 'auto' && <Pill>Auto-join</Pill>}
            {bot.origin === 'booking' && <Pill>Booking</Pill>}
          </div>
          <div className="mt-1.5 truncate font-medium">{bot.title}</div>
          <div className="text-[13px] text-fg-2">
            {fmt(bot.joinAt)} · joins as “{bot.botName}”
            {bot.recordedMs ? ` · ${formatDuration(bot.recordedMs)} recorded` : ''}
          </div>
          {bot.state === 'scheduled' && bot.consentState === 'needs_confirmation' && (
            <p className="mt-2 flex items-start gap-1.5 text-[13px] text-warning">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              Waiting for you to confirm the recording notice. The bot will not join without it.
            </p>
          )}
          {bot.failure && (
            <div className="mt-2 text-[13px]">
              <div className="font-medium text-danger-fg">{bot.failure.title}</div>
              <div className="text-fg-2">{bot.failure.body}</div>
            </div>
          )}
          {!bot.failure && bot.exitText && bot.state !== 'scheduled' && <p className="mt-2 text-[13px] text-fg-2">Left: {bot.exitText}</p>}
          {bot.state === 'completed' && bot.briefingStatus && <BriefingStatus bot={bot} />}
          {bot.instructions && bot.state === 'scheduled' && <p className="mt-2 line-clamp-2 text-[12.5px] text-fg-2">Focus: {bot.instructions}</p>}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {bot.state === 'scheduled' && bot.consentState === 'needs_confirmation' && (
            <Button size="sm" variant="primary" onClick={() => setConsentOpen(true)}>
              Confirm notice
            </Button>
          )}
          {bot.state === 'scheduled' && (
            <>
              <Button size="sm" variant="ghost" onClick={() => setEditOpen(true)}>
                Focus
              </Button>
              <Button size="sm" icon={<X className="size-4" aria-hidden />} loading={act.isPending} onClick={() => act.mutate({ action: 'cancel' })}>
                Cancel
              </Button>
            </>
          )}
          {inCall && (
            <Button size="sm" variant="danger" icon={<LogOut className="size-4" aria-hidden />} onClick={() => setConfirmLeave(true)}>
              Leave now
            </Button>
          )}
          {(bot.state === 'failed' || bot.state === 'cancelled') && bot.expectedEndAt > now && (
            <Button size="sm" icon={<RotateCcw className="size-4" aria-hidden />} loading={act.isPending} onClick={() => act.mutate({ action: 'retry' })}>
              Retry
            </Button>
          )}
          {bot.meetingId && (
            <ButtonLink size="sm" href={`/meetings/${bot.meetingId}`}>
              Open meeting
            </ButtonLink>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={confirmLeave}
        onClose={() => setConfirmLeave(false)}
        onConfirm={() => {
          setConfirmLeave(false);
          act.mutate({ action: 'leave' });
        }}
        title="Ask the bot to leave now?"
        description="The bot leaves the meeting. Everything recorded so far is saved and processed."
        confirmLabel="Leave now"
        tone="danger"
      />
      <ConfirmDialog
        open={consentOpen}
        onClose={() => setConsentOpen(false)}
        onConfirm={() => {
          setConsentOpen(false);
          act.mutate({ action: 'confirm_consent', wordingVersion: data.consent.version });
        }}
        title="Confirm the recording notice"
        confirmLabel="I confirm"
      >
        <p className="text-[14px]">{data.consent.recording}</p>
        <p className="mt-2 text-[12.5px] text-fg-2">
          The bot posts in the meeting chat: “{data.consent.botNotice}” ({data.consent.legalStatus})
        </p>
      </ConfirmDialog>
      <InstructionsDialog open={editOpen} onClose={() => setEditOpen(false)} initial={bot.instructions ?? ''} onSave={(v) => act.mutate({ action: 'instructions', instructions: v || null })} />
    </Card>
  );
}

function BriefingStatus({ bot }: { bot: BotView }) {
  const s = bot.briefingStatus ?? '';
  if (s === 'ready')
    return (
      <p className="mt-2 text-[13px]">
        Your Absence Briefing and Questions for Me are ready in the{' '}
        <Link className="font-medium text-accent-fg underline" href="/actions">
          Action Center
        </Link>
        .
      </p>
    );
  const copy: Record<string, string> = {
    waiting_for_transcript: 'Your Absence Briefing is prepared once the transcript is ready.',
    queued: 'Preparing your Absence Briefing…',
    awaiting_charge_decision: 'Decide on the extra minutes above to continue processing.',
    no_speech: 'No speech was found, so there is no briefing.',
    not_applicable: 'Nothing was recorded.',
    failed: 'The briefing could not be prepared.',
  };
  const text = copy[s] ?? (s.startsWith('unavailable:') ? 'The briefing needs AI access (add a key or check your credits).' : null);
  return text ? <p className="mt-2 text-[13px] text-fg-2">{text}</p> : null;
}

type InstructionsProps = { open: boolean; onClose: () => void; initial: string; onSave: (v: string) => void };

/** Remount on open so the form starts from the current value. */
function InstructionsDialog(props: InstructionsProps) {
  return <InstructionsDialogInner key={props.open ? 'open' : 'closed'} {...props} />;
}

function InstructionsDialogInner({ open, onClose, initial, onSave }: InstructionsProps) {
  const [v, setV] = React.useState(initial);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Briefing focus"
      description="Guides what your Absence Briefing pays attention to. It never authorises the bot to act."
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
      <Field label="Instructions" htmlFor="bot-focus">
        <Textarea id="bot-focus" rows={4} maxLength={2000} value={v} onChange={(e) => setV(e.target.value)} />
      </Field>
    </Dialog>
  );
}

function PendingCharges({ data }: { data: BotCenterData }) {
  const qc = useQueryClient();
  const toast = useToast();
  const decide = useMutation({
    mutationFn: ({ botId, decision }: { botId: string; decision: 'approve' | 'on_device' }) => post(`/api/bots/${botId}/overage`, { decision }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bots'] }),
    onError: (e) => toast(e instanceof ApiClientError ? e.message : 'That did not work.', 'danger'),
  });
  return (
    <div className="flex flex-col gap-2">
      {data.pendingCharges.map((c) => {
        const bot = data.bots.find((b) => b.pendingChargeId === c.id);
        if (!bot) return null;
        return (
          <Banner
            key={c.id}
            tone="warning"
            title={`${bot.title} ran ${c.minutes} min past the credit hold`}
            action={
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="primary" loading={decide.isPending} onClick={() => decide.mutate({ botId: bot.id, decision: 'approve' })}>
                  Approve {c.amount} {c.unit}
                </Button>
                <Button size="sm" loading={decide.isPending} onClick={() => decide.mutate({ botId: bot.id, decision: 'on_device' })}>
                  Process on my device
                </Button>
              </div>
            }
          >
            The recording is saved. Approve the extra minutes, or transcribe this meeting on your device instead.
          </Banner>
        );
      })}
    </div>
  );
}
