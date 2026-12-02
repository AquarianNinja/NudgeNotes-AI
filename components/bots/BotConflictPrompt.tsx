'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Mic, LogOut } from 'lucide-react';
import { post, ApiClientError } from '@/lib/api';
import { Button, Dialog, useToast } from '@/components/ui';

/**
 * APP02-F012: the user also wants to record a meeting their bot is covering. Offer to add this device
 * as an extra channel (APP07-F018 — the recorder joins the bot's meeting) or to stop the bot.
 * Exported for the recorder (CS-04): pass the active bot from GET /api/bots/active or /api/calendar/soon.
 */
export function BotConflictPrompt({
  open,
  onClose,
  bot,
  eventId,
  onAddDevice,
  onStoppedBot,
}: {
  open: boolean;
  onClose: () => void;
  bot: { id: string; state: string; meetingId: string | null };
  eventId?: string | null;
  /** Recorder-provided handler; defaults to opening the recorder joined to the bot's meeting. */
  onAddDevice?: () => void;
  /** Called after the bot was asked to leave; defaults to opening the recorder for this event. */
  onStoppedBot?: () => void;
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const stop = useMutation({
    mutationFn: () => post(`/api/bots/${bot.id}`, { action: bot.state === 'scheduled' ? 'cancel' : 'leave' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bots'] });
      onClose();
      if (onStoppedBot) onStoppedBot();
      else router.push(eventId ? `/record?event=${encodeURIComponent(eventId)}` : '/record');
    },
    onError: (e) => toast(e instanceof ApiClientError ? e.message : 'The bot could not be stopped.', 'danger'),
  });
  const addDevice = () => {
    onClose();
    if (onAddDevice) return onAddDevice();
    const qs = new URLSearchParams();
    if (eventId) qs.set('event', eventId);
    if (bot.meetingId) qs.set('meeting', bot.meetingId);
    qs.set('join', 'channel');
    router.push(`/record?${qs.toString()}`);
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title="Your bot is covering this meeting"
      description="One bot per meeting. You can add this device as another microphone, or stop the bot and record here instead."
      footer={
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      }
    >
      <div className="flex flex-col gap-2">
        <Button variant="primary" size="lg" icon={<Mic className="size-4" aria-hidden />} onClick={addDevice} disabled={!bot.meetingId}>
          Add this device as a channel
        </Button>
        <Button size="lg" icon={<LogOut className="size-4" aria-hidden />} loading={stop.isPending} onClick={() => stop.mutate()}>
          Stop the bot and record here
        </Button>
        {!bot.meetingId && <p className="text-[12.5px] text-fg-2">You can add a device once the bot has started recording.</p>}
      </div>
    </Dialog>
  );
}
