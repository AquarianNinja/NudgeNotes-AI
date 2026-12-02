'use client';

import * as React from 'react';
import { Mic, Square } from 'lucide-react';
import { Button } from '@/components/ui';
import { startDictation, type Dictation } from '@/client/transcription/dictate';

/**
 * Voice dictation into My Thoughts (APP07-F024, fulfils CF-02). Uses the CS-07 `startDictation()`
 * interface; when it returns null the browser can't dictate and we say so plainly. Dictation produces
 * text only — no audio is kept, and nothing is mixed with meeting audio.
 */
export function DictationButton({ onText, onActive, disabled }: { onText: (text: string) => void; onActive?: (active: boolean) => void; disabled?: boolean }) {
  const [state, setState] = React.useState<'idle' | 'starting' | 'listening' | 'stopping' | 'unavailable' | 'error'>('idle');
  const [partial, setPartial] = React.useState('');
  const [status, setStatus] = React.useState<string | null>(null);
  const ref = React.useRef<Dictation | null>(null);

  React.useEffect(() => () => void ref.current?.stop().catch(() => {}), []);

  async function start() {
    setState('starting');
    setPartial('');
    setStatus(null);
    try {
      const d = await startDictation({ onPartial: setPartial, onStatus: setStatus });
      if (!d) {
        setState('unavailable');
        return;
      }
      ref.current = d;
      setState('listening');
      onActive?.(true);
    } catch {
      setState('error');
    }
  }

  async function stop() {
    const d = ref.current;
    if (!d) return;
    setState('stopping');
    try {
      const text = await d.stop();
      if (text.trim()) onText(text);
      setState('idle');
    } catch {
      setState('error');
    } finally {
      ref.current = null;
      setPartial('');
      onActive?.(false);
    }
  }

  const listening = state === 'listening' || state === 'stopping';
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      {listening ? (
        <Button type="button" size="sm" variant="recording" onClick={stop} loading={state === 'stopping'} icon={<Square className="size-3.5" aria-hidden />}>
          Stop dictation
        </Button>
      ) : (
        <Button type="button" size="sm" variant="secondary" onClick={start} loading={state === 'starting'} disabled={disabled || state === 'unavailable'} icon={<Mic className="size-4" aria-hidden />}>
          Dictate
        </Button>
      )}
      <span className="min-w-0 text-[12.5px] text-fg-2" role="status" aria-live="polite">
        {state === 'unavailable' && 'Dictation unavailable in this browser. You can still type.'}
        {state === 'error' && 'Dictation stopped unexpectedly. Nothing was saved from it; try again or type.'}
        {listening && (
          <span className="inline-flex items-center gap-1.5">
            <span className="recording-dot inline-block size-2 rounded-full bg-recording" aria-hidden />
            {partial ? <span className="italic">“{partial}”</span> : (status ?? 'Listening… no audio is saved.')}
          </span>
        )}
      </span>
    </div>
  );
}
