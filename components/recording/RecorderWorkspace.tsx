'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pause, Play, Square, Bookmark, Camera, Mic, Smartphone, WifiOff, BatteryLow, HardDrive, MonitorSmartphone, ChevronDown, Loader2, LogOut, Text } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatClock } from '@/lib/format';
import { Banner, Button, ButtonLink, Card, EmptyState, Menu, SegmentedTabs, Skeleton, StatusBadge, useToast } from '@/components/ui';
import { useLive } from '@/client/live';
import { useEngine, useNetwork, useUploadAgent } from '@/client/audio/hooks';
import { findEngineBySession, getEngine, type RecorderEngine } from '@/client/audio/engine';
import { listMicrophones, permissionSteps, type MicDevice } from '@/client/audio/devices';
import { isShortRecording, type TimelineAnchor } from '@/client/audio/policy';
import { playFeedback } from '@/client/audio/feedback';
import { prepareImage, recognizeText } from '@/client/audio/ocr';
import { queueBookmark, queuePhoto, queuePhotoOcr } from '@/client/offline/actions';
import { findRecordingBySession, getRecording, type LocalRecording } from '@/client/offline/db';
import { findRecoverable, recoverRecording } from '@/client/offline/recovery';
import type { CapturePrefs } from '@/client/offline/network';
import { LevelMeter } from './LevelMeter';
import { ThoughtsPanel } from './ThoughtsPanel';
import { PhoneMicDialog, type DeviceRow } from './PhoneMicDialog';
import { InterruptionDialog, MicFailurePanel, ShortRecordingDialog, SilenceAlert, StillRecordingDialog } from './dialogs';
import { DiagnosisText, Kbd, TimelineStamp, UploadStatusPill, recordingStateFor, useCapturePrefs } from './shared';

/**
 * Recorder workspace (/record/[sessionId]) — premium minimal record sheet: large timer, live
 * waveform, pill controls (Pause / Stop / Bookmark / Photo), My Thoughts side panel.
 * Works for the host microphone and for a joined microphone channel (APP07-F018, APP01-F058).
 */
interface SessionLite {
  id: string;
  meetingId: string;
  role: 'host' | 'channel';
  state: string;
  baseSample: number;
  hostState: string | null;
  meeting: { id: string; title: string; status: string; lifecycleState: string } | null;
  devices: DeviceRow[];
  timeline: TimelineAnchor & { nowMs: number | null };
}

export function RecorderWorkspace({ ownerId, routeId, initialSession, initialPrefs }: { ownerId: string; routeId: string; initialSession: SessionLite | null; initialPrefs: CapturePrefs }) {
  // The engine registry is empty during server rendering and after a reload, so this is stable.
  const [engine] = React.useState<RecorderEngine | undefined>(() => getEngine(routeId) ?? findEngineBySession(routeId));
  const [local, setLocal] = React.useState<LocalRecording | null | undefined>(undefined);
  React.useEffect(() => {
    if (engine) return;
    let alive = true;
    void (async () => {
      const r = (await getRecording(routeId).catch(() => undefined)) ?? (await findRecordingBySession(routeId).catch(() => undefined));
      if (alive) setLocal(r ?? null);
    })();
    return () => {
      alive = false;
    };
  }, [routeId, engine]);

  if (engine) return <LiveRecorder engine={engine} initialSession={initialSession} initialPrefs={initialPrefs} />;
  if (local === undefined) {
    return (
      <Card className="p-6">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="mt-6 h-24 w-full" />
      </Card>
    );
  }
  return <DetachedRecording ownerId={ownerId} local={local} session={initialSession} />;
}

// ───────────────────────── Live recorder ─────────────────────────
type Moment = { id: string; kind: 'bookmark' | 'photo'; tMs: number; status: 'saved' | 'reading' | 'text' | 'no_text' | 'error'; preview?: string };

function LiveRecorder({ engine, initialSession, initialPrefs }: { engine: RecorderEngine; initialSession: SessionLite | null; initialPrefs: CapturePrefs }) {
  const snap = useEngine(engine)!;
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const net = useNetwork();
  const agent = useUploadAgent();
  const { prefs } = useCapturePrefs(initialPrefs);
  const status = agent.statuses[engine.key];
  const sessionId = snap.sessionId;
  const meetingId = snap.meetingId;
  const isHost = engine.role === 'host';

  const sessionQ = useQuery({
    queryKey: ['recording', sessionId],
    enabled: !!sessionId,
    queryFn: async () => (await api<{ session: SessionLite }>(`/api/recordings/${sessionId}`)).session,
    initialData: initialSession && initialSession.id === sessionId ? initialSession : undefined,
    refetchInterval: 15_000,
  });
  const session = sessionQ.data;

  useLive('recording.updated', (d) => {
    if (!meetingId || d.meetingId !== meetingId) return;
    void qc.invalidateQueries({ queryKey: ['recording', sessionId] });
    if (!isHost) engine.onHostUpdate({ hostState: (d.hostState as string | null) ?? null, timeline: (d.timeline as TimelineAnchor | null) ?? null });
  });

  React.useEffect(() => {
    engine.updatePrefs({
      feedbackProfile: prefs.feedbackProfile,
      autoResumeShortInterruptions: prefs.autoResumeShortInterruptions,
      autoResumeThresholdSeconds: prefs.autoResumeThresholdSeconds,
      silencePromptMinutes: prefs.silencePromptMinutes,
      stillRecordingTimeoutSeconds: prefs.stillRecordingTimeoutSeconds,
    });
  }, [engine, prefs]);

  // Devices for "switch microphone".
  const [mics, setMics] = React.useState<MicDevice[]>([]);
  const refreshMics = React.useCallback(() => void listMicrophones().then(setMics).catch(() => setMics([])), []);
  React.useEffect(() => {
    refreshMics();
    navigator.mediaDevices?.addEventListener?.('devicechange', refreshMics);
    return () => navigator.mediaDevices?.removeEventListener?.('devicechange', refreshMics);
  }, [refreshMics]);

  // Moments (bookmarks + photos) added in this session.
  const [moments, setMoments] = React.useState<Moment[]>([]);
  const [panel, setPanel] = React.useState<'thoughts' | 'moments' | 'live'>('thoughts');
  const [phoneOpen, setPhoneOpen] = React.useState(false);
  const [showPermHelp, setShowPermHelp] = React.useState(false);
  const [shortPrompt, setShortPrompt] = React.useState<{ seconds: number; segment: boolean } | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);
  const photoInput = React.useRef<HTMLInputElement>(null);
  const photoAt = React.useRef<number>(0);
  const micMenuRef = React.useRef<HTMLDivElement>(null);
  const live = snap.state === 'recording' || snap.state === 'paused' || snap.state === 'interrupted';

  const bookmark = React.useCallback(async () => {
    if (!live) return;
    const tMs = snap.timelineMs;
    await queueBookmark(engine.key, tMs);
    playFeedback('bookmark', prefs.feedbackProfile);
    setMoments((m) => [...m, { id: `b-${Date.now()}`, kind: 'bookmark', tMs, status: 'saved' }]);
    toast(`Bookmark added at ${formatClock(tMs)}`);
  }, [engine, live, snap.timelineMs, prefs.feedbackProfile, toast]);

  // APP01-F059: `B` key bookmarks (not while typing).
  React.useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== 'b' && e.key !== 'B') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
      e.preventDefault();
      void bookmark();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [bookmark]);

  async function onPhoto(file: File) {
    const tMs = photoAt.current;
    const id = `p-${Date.now()}`;
    try {
      const img = await prepareImage(file);
      const preview = URL.createObjectURL(img.blob);
      const itemId = await queuePhoto(engine.key, img.blob, { tMs, width: img.width, height: img.height });
      playFeedback('photo', prefs.feedbackProfile);
      setMoments((m) => [...m, { id, kind: 'photo', tMs, status: 'reading', preview }]);
      toast(`Photo pinned at ${formatClock(tMs)}`);
      // On-device OCR (APP13-F001); text becomes searchable once uploaded.
      try {
        const text = await recognizeText(img.blob);
        await queuePhotoOcr(engine.key, itemId, text);
        setMoments((m) => m.map((x) => (x.id === id ? { ...x, status: text ? 'text' : 'no_text' } : x)));
      } catch {
        await queuePhotoOcr(engine.key, itemId, '');
        setMoments((m) => m.map((x) => (x.id === id ? { ...x, status: 'error' } : x)));
      }
    } catch {
      toast('That photo could not be read. Try another one.', 'danger');
    }
  }

  async function stop(reason = 'user_stopped') {
    setBusy('stop');
    try {
      const segment = (session?.baseSample ?? 0) > 0;
      const short = isHost && isShortRecording(snap.recordedMs, prefs.shortRecordingSeconds);
      await engine.stop(reason, { deferSave: short && segment });
      if (short) setShortPrompt({ seconds: Math.max(1, Math.round(snap.recordedMs / 1000)), segment });
    } finally {
      setBusy(null);
    }
  }

  async function discardShort() {
    if (!shortPrompt) return;
    setBusy('discard');
    try {
      if (shortPrompt.segment) {
        if (sessionId) await post(`/api/recordings/${sessionId}/segment`, { action: 'discard' });
        await engine.commitSave();
        toast('That part was discarded. The rest of the meeting is kept.');
      } else {
        if (!meetingId) throw new ApiClientError(0, 'offline', 'Discard is available once the recording reaches the server.');
        await post(`/api/meetings/${meetingId}/discard`);
        toast('Moved to Recently Discarded');
      }
      setShortPrompt(null);
      router.push(shortPrompt.segment && meetingId ? `/meetings/${meetingId}` : '/record');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not discard. The recording was kept.', 'danger');
      await engine.commitSave();
      setShortPrompt(null);
    } finally {
      setBusy(null);
    }
  }

  const title = session?.meeting?.title ?? 'New meeting';
  const devices = session?.devices ?? [];
  const joined = devices.filter((d) => d.role === 'channel' && d.connected);
  const stopped = snap.state === 'stopped';
  const thisPartMs = snap.recordedMs;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="label-caps mb-1.5">{isHost ? 'Recording in the browser' : 'Microphone channel'}</div>
          <h1 className="truncate font-serif text-[26px] font-semibold leading-tight tracking-tight sm:text-[30px]">{title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge machine="recording" state={recordingStateFor(snap.state)} />
          <UploadStatusPill status={status} online={net.online} />
        </div>
      </div>

      {/* Honest banners */}
      <div className="flex flex-col gap-2" aria-live="polite">
        {!net.online && live && (
          <Banner tone="info" title="You are offline">
            Recording continues and every few seconds is saved on this device. It uploads when you are back online.
          </Banner>
        )}
        {snap.warnings.storageError && (
          <Banner tone="danger" title="This device could not save the latest audio">
            Storage may be full. Free some space; recording continues and saving is retried.
          </Banner>
        )}
        {snap.warnings.storageLow && !snap.warnings.storageError && <Banner tone="warning" title="Storage is running low">Free some space so the rest of this recording can be saved on this device.</Banner>}
        {snap.warnings.batteryLow && (
          <Banner tone="warning" title="Battery is low">
            <BatteryLow className="mr-1 inline size-4 align-[-3px]" aria-hidden />
            Plug in to avoid losing the end of the recording.
          </Banner>
        )}
        {live && (snap.wakeLock === 'unsupported' || snap.wakeLock === 'error') && (
          <Banner tone="info">This browser cannot keep the screen awake. Keep this page open and the screen on — some phones stop recording when the screen locks.</Banner>
        )}
        {snap.limitSoon && isHost && <Banner tone="warning">This recording reaches its duration limit in under 5 minutes. You can extend it when asked.</Banner>}
        {!isHost && snap.hostHold && live && <Banner tone="info" title="Paused by the main recorder">This microphone resumes automatically when the meeting resumes.</Banner>}
        {snap.silenceAlert && live && (
          <SilenceAlert
            noSignal={snap.health === 'no_signal' || snap.health === 'muted'}
            onSwitch={() => {
              engine.dismissSilenceAlert();
              micMenuRef.current?.querySelector('button')?.click();
            }}
            onPermissions={() => setShowPermHelp(true)}
            onContinue={() => engine.dismissSilenceAlert()}
          />
        )}
        {snap.failure && live && !snap.interruption?.long && <MicFailurePanel failure={snap.failure} />}
        {showPermHelp && (
          <Banner tone="info" title="Check microphone permissions" action={<Button size="sm" variant="ghost" onClick={() => setShowPermHelp(false)}>Done</Button>}>
            <ol className="mt-1 list-decimal space-y-1 pl-5">
              {permissionSteps().map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </Banner>
        )}
      </div>

      {stopped ? (
        <SavedPanel meetingId={meetingId} recordedMs={thisPartMs} status={status} online={net.online} isHost={isHost} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Card className="flex flex-col items-center gap-6 px-4 py-8 sm:px-8 sm:py-10">
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center gap-2 text-[13px] font-medium text-fg-2">
                <span className={cn('block size-2.5 rounded-full', snap.state === 'recording' && !snap.hostHold ? 'recording-dot bg-recording-fg' : 'bg-divider-strong')} aria-hidden />
                {snap.state === 'recording' ? (snap.hostHold ? 'Waiting for the meeting' : 'Recording') : snap.state === 'paused' ? 'Paused' : snap.state === 'interrupted' ? (snap.interruption?.autoResuming ? 'Reconnecting the microphone…' : 'Interrupted') : snap.state === 'stopping' ? 'Saving…' : 'Starting…'}
              </div>
              <div className="tabular font-light text-recording-fg text-[56px] leading-none tracking-tight sm:text-[76px]" role="timer" aria-live="off" aria-label={`Elapsed ${formatClock(snap.timelineMs)}`}>
                {formatClock(snap.timelineMs)}
              </div>
              {(session?.baseSample ?? 0) > 0 && <p className="text-[12.5px] text-fg-2">This part: {formatClock(thisPartMs)}</p>}
            </div>
            <LevelMeter levels={snap.levels} level={snap.level} active={snap.state === 'recording' && !snap.hostHold} health={snap.health} className="max-w-xl" />
            <p className="text-center text-[12.5px] text-fg-2">
              <Mic className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />
              {snap.deviceLabel ?? 'Microphone'}
              {joined.length > 0 && isHost && (
                <span>
                  {' '}
                  · <Smartphone className="mx-0.5 inline size-3.5 align-[-2px]" aria-hidden />
                  {joined.length} more microphone{joined.length === 1 ? '' : 's'}
                </span>
              )}
            </p>

            {/* Pill controls */}
            <div className="flex flex-wrap items-center justify-center gap-2.5" role="group" aria-label="Recording controls">
              {isHost &&
                (snap.state === 'paused' ? (
                  <Button size="lg" variant="secondary" onClick={() => void engine.resume()} icon={<Play className="size-5" aria-hidden />}>
                    Resume
                  </Button>
                ) : (
                  <Button size="lg" variant="secondary" onClick={() => void engine.pause()} disabled={snap.state !== 'recording'} icon={<Pause className="size-5" aria-hidden />}>
                    Pause
                  </Button>
                ))}
              <Button size="lg" variant="recording" onClick={() => void stop()} loading={busy === 'stop'} disabled={!live} icon={isHost ? <Square className="size-4 fill-current" aria-hidden /> : <LogOut className="size-5" aria-hidden />}>
                {isHost ? 'Stop' : 'Leave'}
              </Button>
              <Button size="lg" variant="secondary" onClick={() => void bookmark()} disabled={!live} icon={<Bookmark className="size-5" aria-hidden />} aria-keyshortcuts="B">
                Bookmark
              </Button>
              <Button
                size="lg"
                variant="secondary"
                disabled={!live}
                icon={<Camera className="size-5" aria-hidden />}
                onClick={() => {
                  photoAt.current = snap.timelineMs;
                  photoInput.current?.click();
                }}
              >
                Photo
              </Button>
              <input
                ref={photoInput}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void onPhoto(f);
                }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div ref={micMenuRef}>
                <Menu
                  align="start"
                  trigger={(p) => (
                    <Button size="sm" variant="ghost" icon={<Mic className="size-4" aria-hidden />} {...p} onClick={() => { refreshMics(); p.onClick(); }}>
                      Switch microphone <ChevronDown className="size-3.5" aria-hidden />
                    </Button>
                  )}
                  items={
                    mics.length
                      ? mics.map((m) => ({
                          label: m.label + (m.deviceId === snap.deviceId ? ' (in use)' : ''),
                          onSelect: () => void engine.switchDevice(m.deviceId).then((ok) => ok && toast(`Using ${m.label}`)),
                        }))
                      : [{ label: 'No other microphones found', onSelect: () => {}, disabled: true }]
                  }
                />
              </div>
              {isHost && (
                <Button size="sm" variant="ghost" icon={<MonitorSmartphone className="size-4" aria-hidden />} onClick={() => setPhoneOpen(true)} disabled={!sessionId}>
                  Add phone microphone
                </Button>
              )}
              <span className="hidden text-[12px] text-fg-3 sm:inline">
                Press <Kbd>B</Kbd> to bookmark
              </span>
            </div>
          </Card>

          <Card className="flex min-h-[320px] flex-col p-4 sm:p-5">
            <SegmentedTabs
              ariaLabel="Recorder side panel"
              value={panel}
              onChange={setPanel}
              tabs={[
                { value: 'thoughts', label: 'My thoughts' },
                { value: 'moments', label: 'Moments', count: moments.length || undefined },
                ...(isHost ? [{ value: 'live' as const, label: 'Live transcript' }] : []),
              ]}
            />
            <div className="pt-4" role="tabpanel">
              {panel === 'thoughts' && <ThoughtsPanel recKey={engine.key} sessionId={sessionId} nowMs={() => engine.getSnapshot().timelineMs} />}
              {panel === 'moments' && <MomentsList moments={moments} />}
              {panel === 'live' && <LiveTranscript live={snap.live} />}
            </div>
          </Card>
        </div>
      )}

      <StillRecordingDialog prompt={snap.idlePrompt} onKeep={() => engine.answerIdlePrompt()} onStop={() => void stop('user_stopped_after_prompt')} />
      <InterruptionDialog
        interruption={snap.interruption}
        failure={snap.failure}
        onContinue={() => void engine.resumeAfterInterruption(false)}
        onSave={() => void stop('saved_after_interruption')}
        onEnd={() => void stop('ended_after_interruption').then(() => meetingId && router.push(`/meetings/${meetingId}`))}
      />
      <ShortRecordingDialog
        open={!!shortPrompt}
        seconds={shortPrompt?.seconds ?? 0}
        segment={!!shortPrompt?.segment}
        busy={busy === 'discard'}
        onKeep={() => {
          void engine.commitSave();
          setShortPrompt(null);
        }}
        onDiscard={() => void discardShort()}
      />
      {isHost && <PhoneMicDialog open={phoneOpen} onClose={() => setPhoneOpen(false)} sessionId={sessionId} devices={devices} />}
    </div>
  );
}

function MomentsList({ moments }: { moments: Moment[] }) {
  if (!moments.length) {
    return <p className="text-[13.5px] text-fg-2">Bookmarks and photos you add appear here, pinned to the moment. Photos of whiteboards or slides become searchable text.</p>;
  }
  const label: Record<Moment['status'], string> = { saved: 'Saved', reading: 'Reading text on this device…', text: 'Text found', no_text: 'No text found', error: 'Text could not be read' };
  return (
    <ul className="flex flex-col gap-2">
      {[...moments].reverse().map((m) => (
        <li key={m.id} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-3 py-2.5">
          {m.kind === 'photo' && m.preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={m.preview} alt="" className="size-11 shrink-0 rounded-xl object-cover" />
          ) : (
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-fg-2">
              <Bookmark className="size-4" aria-hidden />
            </span>
          )}
          <div className="min-w-0">
            <div className="text-[14px] font-medium">{m.kind === 'photo' ? 'Photo moment' : 'Bookmark'}</div>
            <div className="flex items-center gap-2 text-[12px] text-fg-2">
              <TimelineStamp ms={m.tMs} />
              {m.kind === 'photo' && (
                <span className="inline-flex items-center gap-1">
                  {m.status === 'reading' && <Loader2 className="size-3 animate-spin" aria-hidden />}
                  {label[m.status]}
                </span>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function LiveTranscript({ live }: { live: { status: string; message?: string; progress?: number; segments: { segKey: string; startMs: number; text: string; final: boolean }[] } }) {
  if (live.status === 'unavailable' || live.status === 'off') {
    return (
      <EmptyState
        icon={<Text className="size-5" aria-hidden />}
        title="Live transcript unavailable for this engine"
        description="Your recording is not affected. The full transcript is created after you stop."
      />
    );
  }
  if (live.status === 'loading') return <p className="text-[13.5px] text-fg-2">Preparing live transcription{live.progress != null ? ` (${Math.round(live.progress * 100)}%)` : ''}…</p>;
  if (live.status === 'error') return <Banner tone="warning">{live.message ?? 'Live transcription stopped. Recording continues.'}</Banner>;
  if (!live.segments.length) return <p className="text-[13.5px] text-fg-2">Listening…</p>;
  return (
    <ol className="flex max-h-[420px] flex-col gap-2 overflow-y-auto pr-1 scrollbar-thin" aria-live="polite">
      {live.segments.map((s) => (
        <li key={s.segKey} className={cn('text-[14px]', !s.final && 'text-fg-2')}>
          <TimelineStamp ms={s.startMs} className="mr-2" />
          {s.text}
        </li>
      ))}
    </ol>
  );
}

function SavedPanel({ meetingId, recordedMs, status, online, isHost }: { meetingId: string | null; recordedMs: number; status: ReturnType<typeof useUploadAgent>['statuses'][string] | undefined; online: boolean; isHost: boolean }) {
  return (
    <Card className="flex flex-col items-center gap-4 px-6 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-recording-soft text-recording-fg">
        <HardDrive className="size-5" aria-hidden />
      </span>
      <div>
        <h2 className="font-serif text-[22px] font-semibold">{isHost ? 'Recording saved' : 'This microphone has left the meeting'}</h2>
        <p className="mt-1 text-[14px] text-fg-2">
          {formatClock(recordedMs)} saved on this device{status?.state === 'verified' ? ' and verified in your cloud library.' : '. It stays here until the upload is verified.'}
        </p>
      </div>
      <UploadStatusPill status={status} online={online} />
      <DiagnosisText status={status} />
      <div className="flex flex-wrap justify-center gap-2">
        {meetingId && isHost && (
          <ButtonLink href={`/meetings/${meetingId}`} variant="primary">
            Open meeting
          </ButtonLink>
        )}
        <ButtonLink href="/processing" variant="secondary">
          Processing Center
        </ButtonLink>
        <ButtonLink href="/record" variant="ghost">
          New recording
        </ButtonLink>
      </div>
      <p className="max-w-md text-[12.5px] text-fg-3">Keep this tab or the Processing Center open until the upload finishes. Leaving early is safe — it continues the next time you open Nudge Notes here.</p>
    </Card>
  );
}

// ───────────────────────── No engine in this tab ─────────────────────────
function DetachedRecording({ ownerId, local, session }: { ownerId: string; local: LocalRecording | null; session: SessionLite | null }) {
  const router = useRouter();
  const toast = useToast();
  const agent = useUploadAgent();
  const net = useNetwork();
  const [working, setWorking] = React.useState(false);
  const [recoverable, setRecoverable] = React.useState<Awaited<ReturnType<typeof findRecoverable>>[number] | null | undefined>(local ? undefined : null);
  React.useEffect(() => {
    if (!local) return;
    void findRecoverable(ownerId, new Set()).then((list) => setRecoverable(list.find((r) => r.rec.key === local.key) ?? null));
  }, [local, ownerId]);

  if (local && recoverable) {
    return (
      <Card className="flex flex-col gap-4 p-6">
        <div className="flex items-center gap-2">
          <StatusBadge machine="recovery" state={recoverable.unavailable ? 'recovery_unavailable' : 'recovery_available'} />
        </div>
        <h1 className="font-serif text-[24px] font-semibold">{local.title}</h1>
        <p className="text-[14px] text-fg-2">
          This recording stopped unexpectedly (the page closed or the browser crashed). {formatClock(recoverable.recordedMs)} of audio is safe on this device
          {recoverable.missingChunks ? `; ${recoverable.missingChunks} part(s) are missing and will be marked as a gap` : ''}. The microphone was not turned back on.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            loading={working}
            disabled={recoverable.unavailable}
            onClick={async () => {
              setWorking(true);
              await recoverRecording(recoverable);
              setWorking(false);
              toast('Recovered and saving');
              setRecoverable(null);
              router.refresh();
            }}
          >
            Recover and save
          </Button>
          {local.meetingId && local.role === 'host' && (
            <Button
              variant="secondary"
              onClick={async () => {
                await recoverRecording(recoverable);
                router.push(`/record?resume=${local.meetingId}`);
              }}
            >
              Save, then continue recording
            </Button>
          )}
        </div>
      </Card>
    );
  }
  if (local && (local.state === 'stopped' || local.state === 'recovering')) {
    return <SavedPanel meetingId={local.meetingId} recordedMs={Math.round(local.totalSamples / 16)} status={agent.statuses[local.key]} online={net.online} isHost={local.role === 'host'} />;
  }
  if (session) {
    const liveElsewhere = ['recording', 'paused', 'interrupted'].includes(session.state);
    return (
      <Card className="flex flex-col gap-4 p-6">
        <StatusBadge machine="recording" state={session.state} />
        <h1 className="font-serif text-[24px] font-semibold">{session.meeting?.title ?? 'Meeting'}</h1>
        {liveElsewhere ? (
          <>
            <p className="text-[14px] text-fg-2">This meeting is recording on another device or tab. You can add this device as an extra microphone.</p>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href={`/join?meeting=${session.meetingId}`} variant="primary" icon={<Smartphone className="size-4" aria-hidden />}>
                Join as a microphone
              </ButtonLink>
              <ButtonLink href="/processing" variant="secondary">
                Processing Center
              </ButtonLink>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={`/meetings/${session.meetingId}`} variant="primary">
              Open meeting
            </ButtonLink>
            <ButtonLink href="/processing" variant="secondary">
              Processing Center
            </ButtonLink>
          </div>
        )}
      </Card>
    );
  }
  return (
    <EmptyState
      icon={<WifiOff className="size-5" aria-hidden />}
      title="Recording not found on this device"
      description="It may have been recorded on another device, or already uploaded and cleared from this browser."
      action={
        <div className="flex gap-2">
          <ButtonLink href="/record" variant="primary">
            New recording
          </ButtonLink>
          <ButtonLink href="/processing" variant="secondary">
            Processing Center
          </ButtonLink>
        </div>
      }
    />
  );
}
