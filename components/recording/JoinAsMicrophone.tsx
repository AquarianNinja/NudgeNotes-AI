'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Smartphone, Plus, KeyRound } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { Banner, Button, ButtonLink, Card, Field, Input, Spinner } from '@/components/ui';
import { beginRecording, primeAudio } from '@/client/audio/recorder';
import { deviceLabelGuess, isPhoneLike, recordingSupport, type MicFailure } from '@/client/audio/devices';
import type { RecorderEngine } from '@/client/audio/engine';
import { newLocalId } from '@/client/offline/db';
import type { CapturePrefs } from '@/client/offline/network';
import { ConsentDialog, MicFailurePanel, type ConsentWording } from './dialogs';
import { useCapturePrefs } from './shared';

/**
 * Join the running meeting as a microphone (APP01-F058 web equivalent, APP07-F018). The phone must
 * be signed in to the same account; it confirms consent itself (APP07-F016) and records its own
 * channel, aligned to the meeting timeline with an NTP-style clock offset (R-05).
 */
interface Found {
  hostSessionId: string;
  meetingId: string;
  title: string;
  code: string | null;
}

export function JoinAsMicrophone({
  ownerId,
  initialCode,
  initialMeetingId,
  initialPrefs,
  wording,
}: {
  ownerId: string;
  initialCode: string;
  initialMeetingId: string | null;
  initialPrefs: CapturePrefs;
  wording: ConsentWording;
}) {
  const router = useRouter();
  const { prefs } = useCapturePrefs(initialPrefs);
  const [code, setCode] = React.useState(initialCode.toUpperCase());
  const [found, setFound] = React.useState<Found | null>(null);
  const [looking, setLooking] = React.useState(!!initialCode || !!initialMeetingId);
  const [error, setError] = React.useState<string | null>(null);
  const [consentOpen, setConsentOpen] = React.useState(false);
  const [starting, setStarting] = React.useState(false);
  const [failure, setFailure] = React.useState<MicFailure | null>(null);
  const [failedEngine, setFailedEngine] = React.useState<RecorderEngine | null>(null);
  const requestId = React.useRef(newLocalId());
  const support = React.useMemo(() => (typeof window === 'undefined' ? ({ ok: true } as const) : recordingSupport()), []);

  const lookup = React.useCallback(async (c: string) => {
    try {
      const r = await post<{ hostSessionId: string; meetingId: string; title: string }>('/api/recordings/join', { code: c });
      setFound({ ...r, code: c });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'You seem to be offline. Joining needs a connection.');
    } finally {
      setLooking(false);
    }
  }, []);

  React.useEffect(() => {
    if (initialCode) {
      const t = setTimeout(() => void lookup(initialCode), 0);
      return () => clearTimeout(t);
    }
    if (initialMeetingId) {
      void api<{ active: { meetingId: string; sessionId: string; title: string } | null }>('/api/recordings?active=1')
        .then((r) => {
          if (r.active && r.active.meetingId === initialMeetingId) setFound({ hostSessionId: r.active.sessionId, meetingId: r.active.meetingId, title: r.active.title, code: null });
          else setError('That meeting is not recording right now.');
        })
        .catch(() => setError('Could not check the meeting. Are you online?'))
        .finally(() => setLooking(false));
    }
  }, [initialCode, initialMeetingId, lookup]);

  async function join() {
    if (!found) return;
    setStarting(true);
    const res = await beginRecording({
      mode: 'join',
      ownerId,
      clientRequestId: requestId.current,
      title: null,
      calendar: null,
      joinCode: found.code,
      joinMeetingId: found.code ? null : found.meetingId,
      deviceId: null,
      deviceLabel: deviceLabelGuess(),
      deviceKind: isPhoneLike() ? 'phone' : 'computer',
      consentWordingVersion: wording.version,
      prefs,
      context: { joinedFrom: found.code ? 'code' : 'same_account' },
    });
    setStarting(false);
    setConsentOpen(false);
    if (res.ok) {
      router.replace(`/record/${res.rec.sessionId ?? res.rec.key}`);
      return;
    }
    if (res.kind === 'mic') {
      setFailure(res.failure);
      setFailedEngine(res.engine);
    } else if (res.kind === 'unsupported') setFailure(res.failure);
    else setError(res.error.message);
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5 py-2">
      <div className="text-center">
        <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-recording-soft text-recording-fg">
          <Smartphone className="size-5" aria-hidden />
        </span>
        <h1 className="font-serif text-[26px] font-semibold tracking-tight">Join as a microphone</h1>
        <p className="mt-1 text-[14px] text-fg-2">Add this device’s microphone to a meeting that is recording on your account.</p>
      </div>

      {!support.ok && <MicFailurePanel failure={support.failure} />}

      {!found ? (
        <Card className="p-5">
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!code.trim()) return;
              setLooking(true);
              setError(null);
              void lookup(code.trim());
            }}
          >
            <Field label="Join code" htmlFor="join-code" hint="Shown on the recording device under “Add phone microphone”.">
              <Input
                id="join-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="one-time-code"
                spellCheck={false}
                className="text-center font-mono text-[22px] tracking-[0.3em]"
                placeholder="ABC234"
                aria-describedby={error ? 'join-error' : undefined}
              />
            </Field>
            {error && (
              <p id="join-error" role="alert" className="text-[13px] text-danger-fg">
                {error}
              </p>
            )}
            <Button type="submit" variant="primary" size="lg" disabled={code.length !== 6} loading={looking} icon={<KeyRound className="size-4" aria-hidden />}>
              Continue
            </Button>
          </form>
        </Card>
      ) : (
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-[16px] font-semibold">Join this meeting as a microphone, or start a separate meeting?</h2>
          <p className="text-[14px] text-fg-2">“{found.title}” is recording on your account.</p>
          {failure ? (
            <MicFailurePanel
              failure={failure}
              retrying={starting}
              onRetry={() => {
                primeAudio();
                setFailure(null);
                void join();
              }}
              onCancel={() => {
                void failedEngine?.cancel();
                setFailure(null);
              }}
            />
          ) : (
            <div className="flex flex-col gap-2">
              <Button variant="recording" size="lg" className="h-14" disabled={!support.ok} onClick={() => setConsentOpen(true)} icon={<Smartphone className="size-5" aria-hidden />}>
                Join as a microphone
              </Button>
              <ButtonLink href="/record?separate=1" variant="secondary" size="lg" icon={<Plus className="size-5" aria-hidden />}>
                Start a separate meeting
              </ButtonLink>
            </div>
          )}
          {error && <Banner tone="warning">{error}</Banner>}
          <p className="text-[12.5px] text-fg-3">Keep this page open with the screen on while it records. It pauses and stops together with the meeting.</p>
        </Card>
      )}
      {looking && !found && <Spinner className="mx-auto" label="Looking up the code" />}

      <ConsentDialog open={consentOpen} onClose={() => !starting && setConsentOpen(false)} onConfirm={() => void join()} wording={wording} context="join" loading={starting} />
    </div>
  );
}
