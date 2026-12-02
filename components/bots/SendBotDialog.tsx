'use client';

import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bot, Link2, ShieldCheck } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { Banner, Button, Dialog, Field, Input, Pill, Textarea, useToast } from '@/components/ui';
import type { BotCenterData } from './useBots';

/**
 * Send the bot (APP07-F017.2 manual delegation) or Paste Meeting Link (APP02-F003) for meetings not
 * on the calendar. The user's explicit confirmation of the recording notice is the consent step
 * (APP02-F002). Delegation instructions guide the briefing's focus only — they never authorise action.
 */
export interface SendBotTarget {
  eventId: string;
  title: string;
  startsAt: number;
  endsAt: number;
  platformLabel: string | null;
  linkUrl: string | null;
  instructions?: string | null;
}

interface Detect {
  chosen: { url: string; platformLabel: string; passcode: string | null } | null;
  rejected: { url: string; reason: string }[];
  reason: string | null;
}

interface SendBotDialogProps {
  open: boolean;
  onClose: () => void;
  /** Calendar event, or null for Paste Meeting Link. */
  target: SendBotTarget | null;
  center: BotCenterData | undefined;
  timezone?: string;
}

/** Remounted for every opening so the form always starts fresh (no setState-in-effect resets). */
export function SendBotDialog(props: SendBotDialogProps) {
  return <SendBotDialogInner key={props.open ? `open:${props.target?.eventId ?? 'paste'}` : 'closed'} {...props} />;
}

function SendBotDialogInner({ open, onClose, target, center, timezone }: SendBotDialogProps) {
  const qc = useQueryClient();
  const toast = useToast();
  const paste = !target;
  const [url, setUrl] = React.useState('');
  const [title, setTitle] = React.useState('');
  const [when, setWhen] = React.useState<'now' | 'later'>('now');
  const [startLocal, setStartLocal] = React.useState('');
  const [duration, setDuration] = React.useState('60');
  const [botNameInput, setBotName] = React.useState<string | null>(null);
  const botName = botNameInput ?? center?.defaultBotName ?? '';
  const [instructions, setInstructions] = React.useState(target?.instructions ?? '');
  const [consent, setConsent] = React.useState(false);
  const [detected, setDetected] = React.useState<{ url: string; result: Detect | null } | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const trimmedUrl = url.trim();
  const detect = detected && detected.url === trimmedUrl ? detected.result : null;

  // APP02-F004 live preview of which link the bot will follow (state is set only in the async callback).
  React.useEffect(() => {
    if (!open || !trimmedUrl) return;
    const t = setTimeout(() => {
      api<Detect>('/api/bots/detect', { method: 'POST', json: { url: trimmedUrl } })
        .then((result) => setDetected({ url: trimmedUrl, result }))
        .catch(() => setDetected({ url: trimmedUrl, result: null }));
    }, 300);
    return () => clearTimeout(t);
  }, [trimmedUrl, open]);

  const send = useMutation({
    mutationFn: () =>
      post('/api/bots', {
        eventId: target?.eventId,
        meetingUrl: url.trim() || undefined,
        title: paste ? title.trim() || undefined : undefined,
        startsAt: paste && when === 'later' && startLocal ? new Date(startLocal).getTime() : undefined,
        durationMinutes: paste ? Number(duration) || undefined : undefined,
        botName: botName.trim() || undefined,
        instructions: instructions.trim() || undefined,
        consentConfirmed: consent,
        wordingVersion: center?.consent.version ?? '',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bots'] });
      qc.invalidateQueries({ queryKey: ['upcoming'] });
      toast('Bot scheduled. It joins when the meeting starts.', 'success');
      onClose();
    },
    onError: (e) => setError(e instanceof ApiClientError ? e.message : 'The bot could not be scheduled.'),
  });

  const nameLen = botName.trim().length;
  const linkProblem = url.trim() && detect && !detect.chosen ? detect.reason : null;
  const canSend = consent && nameLen > 0 && nameLen <= 50 && (!paste || (!!url.trim() && !!detect?.chosen)) && !linkProblem;
  const fmt = (t: number) => new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: timezone }).format(new Date(t));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={paste ? 'Paste a meeting link' : 'Send your notetaker bot'}
      description={paste ? 'For meetings that are not on your calendar.' : target ? `${target.title} · ${fmt(target.startsAt)}` : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" icon={<Bot className="size-4" aria-hidden />} disabled={!canSend || !center?.available} loading={send.isPending} onClick={() => send.mutate()}>
            Send bot
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {center && !center.available && (
          <Banner tone="warning" title="Meeting bots are not available">
            {center.unavailableHint}
          </Banner>
        )}
        {error && (
          <Banner tone="danger" title="Not scheduled">
            {error}
          </Banner>
        )}
        {paste ? (
          <>
            <Field label="Meeting link" htmlFor="bot-url" hint="Zoom, Google Meet, Microsoft Teams, Webex or GoTo Meeting.">
              <Input id="bot-url" inputMode="url" autoComplete="off" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
            </Field>
            <LinkPreview detect={detect} />
            <Field label="Title (optional)" htmlFor="bot-title">
              <Input id="bot-title" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <fieldset className="flex flex-col gap-2">
              <legend className="text-[13px] font-medium text-fg">When should the bot join?</legend>
              <div className="flex flex-wrap gap-4 text-[14px]">
                <label className="inline-flex min-h-11 items-center gap-2">
                  <input type="radio" name="bot-when" checked={when === 'now'} onChange={() => setWhen('now')} className="size-4 accent-[var(--accent)]" />
                  Now
                </label>
                <label className="inline-flex min-h-11 items-center gap-2">
                  <input type="radio" name="bot-when" checked={when === 'later'} onChange={() => setWhen('later')} className="size-4 accent-[var(--accent)]" />
                  Later
                </label>
              </div>
              {when === 'later' && (
                <Field label="Start time" htmlFor="bot-start">
                  <Input id="bot-start" type="datetime-local" value={startLocal} onChange={(e) => setStartLocal(e.target.value)} />
                </Field>
              )}
            </fieldset>
            <Field label="Expected length (minutes)" htmlFor="bot-duration" hint="Credits are held for this length before the bot joins (60 minutes if unknown). The bot is never cut off mid-meeting.">
              <Input id="bot-duration" type="number" min={5} max={600} value={duration} onChange={(e) => setDuration(e.target.value)} />
            </Field>
          </>
        ) : (
          <div className="rounded-2xl border border-divider bg-surface-2 px-4 py-3 text-[13.5px]">
            <div className="flex flex-wrap items-center gap-2">
              {target?.platformLabel && <Pill tone="info">{target.platformLabel}</Pill>}
              <span className="break-all text-fg-2">{target?.linkUrl ?? 'No supported link detected'}</span>
            </div>
            <Field label="Use a different link (optional)" htmlFor="bot-url-override">
              <Input id="bot-url-override" inputMode="url" autoComplete="off" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
            </Field>
            {url.trim() && <LinkPreview detect={detect} />}
          </div>
        )}
        <Field label={`Bot name (${nameLen}/50)`} htmlFor="bot-name" hint="Shown to everyone in the meeting." error={nameLen > 50 ? 'Up to 50 characters.' : undefined}>
          <Input id="bot-name" maxLength={60} value={botName} onChange={(e) => setBotName(e.target.value)} />
        </Field>
        <Field label="What should your briefing focus on? (optional)" htmlFor="bot-instructions" hint="Guides your Absence Briefing only. The bot never speaks, votes, approves or commits for you.">
          <Textarea id="bot-instructions" rows={3} maxLength={2000} value={instructions} onChange={(e) => setInstructions(e.target.value)} />
        </Field>
        <div className="rounded-2xl border border-divider px-4 py-3">
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[14px]">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-4 shrink-0 accent-[var(--accent)]" aria-describedby="bot-notice" />
            <span>
              <span className="font-medium">I confirm:</span> {center?.consent.recording}
            </span>
          </label>
          <p id="bot-notice" className="mt-2 flex items-start gap-2 text-[12.5px] text-fg-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              When it joins, the bot posts this notice in the meeting chat: “{center?.consent.botNotice}” <span className="text-fg-3">({center?.consent.legalStatus})</span>
            </span>
          </p>
        </div>
      </div>
    </Dialog>
  );
}

export function LinkPreview({ detect }: { detect: Detect | null }) {
  if (!detect) return null;
  if (detect.chosen) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-[13px]" role="status">
        <Link2 className="size-4 text-success" aria-hidden />
        <span className="font-medium">{detect.chosen.platformLabel} link found</span>
        {detect.chosen.passcode && <Pill>Passcode found</Pill>}
      </div>
    );
  }
  return (
    <p role="alert" className="text-[13px] text-danger-fg">
      {detect.reason}
    </p>
  );
}
