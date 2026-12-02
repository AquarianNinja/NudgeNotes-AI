'use client';

import * as React from 'react';
import { Mic, ShieldCheck, Smartphone, Plus, MicOff, RefreshCw, Settings2, Clock } from 'lucide-react';
import { Banner, Button, Dialog } from '@/components/ui';
import { primeAudio } from '@/client/audio/recorder';
import type { MicFailure } from '@/client/audio/devices';
import type { IdleReason } from '@/client/audio/policy';
import { useNow } from '@/client/audio/hooks';

export interface ConsentWording {
  version: string;
  recording: string;
  legalStatus: string;
}

/**
 * APP07-F016 Rule A: consent is confirmed in this dialog before any audio is captured. It is never
 * assumed from templates, past meetings or relationships, and standing consent is not offered.
 * The confirm click also prepares audio playback/capture (browser autoplay rules need a gesture).
 */
export function ConsentDialog({
  open,
  onClose,
  onConfirm,
  wording,
  context,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  wording: ConsentWording;
  context: 'new' | 'resume' | 'join';
  loading?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={context === 'resume' ? 'Confirm consent to continue recording' : context === 'join' ? 'Confirm consent to add this microphone' : 'Confirm consent to record'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="recording"
            loading={loading}
            icon={<Mic className="size-4" aria-hidden />}
            onClick={() => {
              primeAudio();
              onConfirm();
            }}
          >
            {context === 'join' ? 'Confirm and join' : 'Confirm and record'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 rounded-2xl bg-recording-soft p-4">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-recording-fg" aria-hidden />
          <p className="text-[14.5px] leading-relaxed text-fg">{wording.recording}</p>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-[13px] text-fg-2">
          <li>Confirm this for every recording{context === 'resume' ? ' — including when you continue a saved meeting' : ''}. It is not remembered for future meetings.</li>
          <li>Nothing is recorded until you confirm.</li>
        </ul>
        <p className="text-[12px] text-fg-3">
          {wording.legalStatus} · Version {wording.version}
        </p>
      </div>
    </Dialog>
  );
}

/** APP07-F018 prompt: "Join this meeting as a microphone, or start a separate meeting?" */
export function JoinOrSeparateDialog({ open, title, onJoin, onSeparate, onClose }: { open: boolean; title: string; onJoin: () => void; onSeparate: () => void; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} size="sm" title="Join this meeting as a microphone, or start a separate meeting?" description={`“${title}” is already recording on this account.`}>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={onJoin} className="flex min-h-14 items-center gap-3 rounded-2xl border border-divider bg-surface px-4 py-3 text-left hover:bg-surface-2">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-recording-soft text-recording-fg">
            <Smartphone className="size-5" aria-hidden />
          </span>
          <span>
            <span className="block text-[14.5px] font-medium">Join as a microphone</span>
            <span className="block text-[12.5px] text-fg-2">This device adds a separate audio channel to the same meeting.</span>
          </span>
        </button>
        <button type="button" onClick={onSeparate} className="flex min-h-14 items-center gap-3 rounded-2xl border border-divider bg-surface px-4 py-3 text-left hover:bg-surface-2">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-fg-2">
            <Plus className="size-5" aria-hidden />
          </span>
          <span>
            <span className="block text-[14.5px] font-medium">Start a separate meeting</span>
            <span className="block text-[12.5px] text-fg-2">A new meeting with its own audio, transcript and notes.</span>
          </span>
        </button>
      </div>
    </Dialog>
  );
}

/** Failed start (APP01-F055.1) with permission recovery guidance (APP02-F039). */
export function MicFailurePanel({ failure, onRetry, onCancel, retrying }: { failure: MicFailure; onRetry?: () => void; onCancel?: () => void; retrying?: boolean }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-divider bg-danger-soft p-4">
      <div className="flex items-start gap-3">
        <MicOff className="mt-0.5 size-5 shrink-0 text-danger-fg" aria-hidden />
        <div>
          <p className="text-[14.5px] font-semibold text-fg">{failure.title}</p>
          <p className="mt-0.5 text-[13.5px] text-fg-2">{failure.message}</p>
        </div>
      </div>
      {failure.steps.length > 0 && (
        <ol className="ml-8 list-decimal space-y-1 text-[13px] text-fg-2">
          {failure.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      {(onRetry || onCancel) && (
        <div className="ml-8 flex flex-wrap gap-2">
          {onRetry && failure.retryable && (
            <Button variant="primary" size="sm" onClick={onRetry} loading={retrying} icon={<RefreshCw className="size-4" aria-hidden />}>
              Try again
            </Button>
          )}
          {onCancel && (
            <Button variant="ghost" size="sm" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
      )}
      {!failure.retryable && <p className="ml-8 text-[12.5px] text-fg-2">Retry is not available here for this reason.</p>}
    </div>
  );
}

const IDLE_COPY: Record<IdleReason, { title: string; body: string; keep: string }> = {
  silence: { title: 'Still recording?', body: 'It has been quiet for a while.', keep: 'Keep recording' },
  calendar_end: { title: 'Still recording?', body: 'Your calendar event has ended.', keep: 'Keep recording' },
  limit: { title: 'Recording limit reached', body: 'This recording reached its duration limit.', keep: 'Extend 30 minutes' },
};

/** APP01-F062: stops automatically only if there is no answer — and stopping always saves. */
export function StillRecordingDialog({ prompt, onKeep, onStop }: { prompt: { reason: IdleReason; deadline: number } | null; onKeep: () => void; onStop: () => void }) {
  const now = useNow(1000);
  if (!prompt) return null;
  const copy = IDLE_COPY[prompt.reason];
  const left = Math.max(0, Math.ceil((prompt.deadline - now) / 1000));
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, '0');
  return (
    <Dialog
      open
      onClose={onKeep}
      size="sm"
      title={copy.title}
      description={copy.body}
      footer={
        <>
          <Button variant="secondary" onClick={onStop}>
            Stop and save
          </Button>
          <Button variant="recording" onClick={onKeep} autoFocus>
            {copy.keep}
          </Button>
        </>
      }
    >
      <p className="flex items-center gap-2 text-[13.5px] text-fg-2">
        <Clock className="size-4" aria-hidden />
        <span>
          If there is no answer, the recording stops and is saved in <span className="tabular font-medium text-fg">{mm}:{ss}</span>.
        </span>
      </p>
    </Dialog>
  );
}

/** APP01-F061.1: silence alert in the first seconds — never stops recording. */
export function SilenceAlert({ noSignal, onSwitch, onPermissions, onContinue }: { noSignal: boolean; onSwitch: () => void; onPermissions: () => void; onContinue: () => void }) {
  return (
    <Banner
      tone="warning"
      title={noSignal ? 'Your microphone is sending no sound' : 'We can’t hear anything yet'}
      action={
        <Button size="sm" variant="ghost" onClick={onContinue}>
          Continue
        </Button>
      }
    >
      <span>{noSignal ? 'This usually means the microphone is muted, switched off or blocked — not that the room is quiet.' : 'The room may just be quiet. Recording continues either way.'}</span>
      <span className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={onSwitch} icon={<Mic className="size-4" aria-hidden />}>
          Switch microphone
        </Button>
        <Button size="sm" variant="secondary" onClick={onPermissions} icon={<Settings2 className="size-4" aria-hidden />}>
          Check permissions
        </Button>
      </span>
    </Banner>
  );
}

/** APP01-F007.6 long interruption: ask to continue, save or end — never shown as continuous. */
export function InterruptionDialog({
  interruption,
  onContinue,
  onSave,
  onEnd,
  failure,
}: {
  interruption: { since: number; reason: string; long: boolean; autoResuming: boolean } | null;
  onContinue: () => void;
  onSave: () => void;
  onEnd: () => void;
  failure: MicFailure | null;
}) {
  const now = useNow(1000);
  if (!interruption?.long) return null;
  const secs = Math.round((now - interruption.since) / 1000);
  return (
    <Dialog
      open
      onClose={onContinue}
      size="sm"
      title="Recording was interrupted"
      description={`${interruption.reason === 'mic_disconnected' ? 'The microphone disconnected' : 'Another app or call paused audio'} ${secs < 120 ? `${secs} seconds` : `${Math.round(secs / 60)} minutes`} ago. Everything before that is saved; the gap will be marked in the meeting.`}
      footer={
        <>
          <Button variant="ghost" onClick={onEnd}>
            End meeting
          </Button>
          <Button variant="secondary" onClick={onSave}>
            Save for now
          </Button>
          <Button variant="recording" onClick={onContinue} autoFocus>
            Continue recording
          </Button>
        </>
      }
    >
      {failure ? <MicFailurePanel failure={failure} /> : <p className="text-[13.5px] text-fg-2">“Save for now” keeps the meeting so you can resume it later.</p>}
    </Dialog>
  );
}

/** APP01-F060.1: very short recordings ask Keep (default) or Discard. */
export function ShortRecordingDialog({ open, seconds, segment, onKeep, onDiscard, busy }: { open: boolean; seconds: number; segment: boolean; onKeep: () => void; onDiscard: () => void; busy?: boolean }) {
  return (
    <Dialog
      open={open}
      onClose={onKeep}
      size="sm"
      title="Keep this short recording?"
      description={`It is only ${seconds} second${seconds === 1 ? '' : 's'} long.`}
      footer={
        <>
          <Button variant="ghost" onClick={onDiscard} loading={busy}>
            Discard
          </Button>
          <Button variant="primary" onClick={onKeep} autoFocus>
            Keep
          </Button>
        </>
      }
    >
      <p className="text-[13.5px] text-fg-2">
        {segment
          ? 'Discard removes only this resumed part; the rest of the meeting stays.'
          : 'Discard moves it to Recently Discarded, where you can restore it.'}{' '}
        Thoughts you typed are kept.
      </p>
    </Dialog>
  );
}
