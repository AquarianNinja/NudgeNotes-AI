'use client';

import * as React from 'react';
import { Cpu } from 'lucide-react';
import { Banner, Button, Dialog, Field, Input, Progress } from '@/components/ui';
import { useLocalDiarization, MAX_LOCAL_MINUTES, type DiarizationStage } from './useLocalDiarization';

const STAGE_LABEL: Record<DiarizationStage, string> = {
  idle: 'Ready',
  loading_audio: 'Loading the recording on this device…',
  loading_model: 'Loading the speaker model (first time only)…',
  segmenting: 'Listening for speaker changes…',
  clustering: 'Grouping voices…',
  applying: 'Saving the new speaker version…',
  done: 'Done',
  error: 'Stopped',
};

/** On-device speaker detection dialog (APP01-F018 local engine; re-analysis follows Local Only — APP07-F006). */
export function LocalDiarizationPanel({ meetingId, transcriptVersionId, audioAvailable, open, onClose }: { meetingId: string; transcriptVersionId: string | null; audioAvailable: boolean; open: boolean; onClose: () => void }) {
  const d = useLocalDiarization(meetingId);
  const [file, setFile] = React.useState<File | null>(null);
  const [count, setCount] = React.useState('');
  const fileId = React.useId();
  const n = Number(count);
  return (
    <Dialog
      open={open}
      onClose={() => {
        if (d.busy) d.cancel();
        onClose();
      }}
      title="Detect speakers on this device"
      description="Your browser listens for speaker changes and groups voices. The audio and voice analysis never leave this device and nothing about anyone’s voice is saved."
      footer={
        <>
          {d.busy ? (
            <Button variant="ghost" onClick={d.cancel}>
              Cancel
            </Button>
          ) : (
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
          )}
          <Button
            variant="primary"
            icon={<Cpu className="size-4" />}
            loading={d.busy}
            disabled={!transcriptVersionId || (!audioAvailable && !file)}
            onClick={() => transcriptVersionId && d.run({ transcriptVersionId, file, numSpeakers: Number.isInteger(n) && n > 0 && n <= 20 ? n : null })}
          >
            {d.stage === 'done' ? 'Run again' : 'Detect speakers'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {!transcriptVersionId && <Banner tone="warning">This meeting has no transcript yet. Detection assigns transcript lines to speakers.</Banner>}
        <Field label="Number of speakers (optional)" htmlFor="diarize-count" hint="If you know how many people spoke, detection groups voices into exactly that many.">
          <Input id="diarize-count" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value.replace(/\D/g, '').slice(0, 2))} className="w-28" />
        </Field>
        {!audioAvailable && (
          <Field label="Recording" htmlFor={fileId} hint="No audio is stored for this meeting. Choose the recording from this device.">
            <input id={fileId} type="file" accept="audio/*,video/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-[14px] text-fg file:mr-3 file:h-10 file:rounded-full file:border file:border-divider file:bg-surface file:px-4 file:text-fg" />
          </Field>
        )}
        <p className="text-[12.5px] text-fg-2">
          Works best with clear audio. Recordings up to {MAX_LOCAL_MINUTES} minutes. The result is a new transcript version — the current one is kept, and you can rename, merge or split speakers afterwards.
        </p>
        {d.stage !== 'idle' && (
          <div className="flex flex-col gap-2" aria-live="polite">
            <div className="text-[13.5px] font-medium">{STAGE_LABEL[d.stage]}</div>
            {d.busy && <Progress value={d.progress} label={STAGE_LABEL[d.stage]} />}
            {d.stage === 'done' && d.result && (
              <Banner tone="success">
                Found {d.result.speakers} speaker{d.result.speakers === 1 ? '' : 's'}. Speakers are numbered; names are suggested separately.
              </Banner>
            )}
            {d.error && <Banner tone="danger">{d.error}</Banner>}
          </div>
        )}
      </div>
    </Dialog>
  );
}
