'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Mic, Bot, Monitor, Upload, Volume2, CalendarDays, Plus, Cloud, Smartphone, CheckCircle2, AlertTriangle, History } from 'lucide-react';
import { api, ApiClientError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatDateTime, formatDuration } from '@/lib/format';
import { Banner, Button, ButtonLink, Card, Field, Input, Select, SectionLabel, Skeleton } from '@/components/ui';
import { beginRecording, primeAudio } from '@/client/audio/recorder';
import { deviceLabelGuess, isPhoneLike, listMicrophones, onDeviceChange, recordingSupport, watchMicPermission, type MicDevice, type MicFailure, type MicPermission } from '@/client/audio/devices';
import { FEEDBACK_LABELS, hapticsSupported, type FeedbackProfile } from '@/client/audio/feedback';
import { useActiveEngine, useNow } from '@/client/audio/hooks';
import type { RecorderEngine } from '@/client/audio/engine';
import { newLocalId } from '@/client/offline/db';
import type { CapturePrefs } from '@/client/offline/network';
import { ConsentDialog, JoinOrSeparateDialog, MicFailurePanel, type ConsentWording } from './dialogs';
import { RecoveryNotice } from './RecoveryNotice';
import { useCapturePrefs } from './shared';

/**
 * Record start screen (/record). APP02-F039 browser microphone recording with mic choice and
 * permission guidance; online-call warning (desktop app / bot / speakerphone, APP01-F024);
 * Local Only is clearly unavailable on the web; calendar link at start (APP07-F017.1);
 * one meeting per account (APP07-F018); consent before capture (APP07-F016);
 * context-preserving retry for a failed start (APP01-F055.1); resume (APP07-F023).
 */
export interface ResumeInfo {
  meetingId: string;
  title: string;
  endedAt: number | null;
  durationMs: number;
  allowed: boolean;
  reason: string | null;
  windowDays: number;
  calendarEndsAt: number | null;
}

interface CalendarEvent {
  id: string;
  title: string;
  startsAt: number;
  endsAt: number;
}

interface ActiveMeeting {
  sessionId: string;
  meetingId: string;
  title: string;
  state: string;
}

const PENDING_KEY = 'nudge.record.pending';

interface PendingStart {
  clientRequestId: string;
  mode: 'new' | 'resume' | 'join';
  title: string;
  calendarId: string | null;
  deviceId: string | null;
  resumeMeetingId: string | null;
  joinMeetingId: string | null;
  allowConcurrent: boolean;
  at: number;
}

function loadPending(): PendingStart | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    const p = raw ? (JSON.parse(raw) as PendingStart) : null;
    return p && Date.now() - p.at < 30 * 60_000 ? p : null;
  } catch {
    return null;
  }
}
function savePending(p: PendingStart) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(p));
  } catch {
    /* private mode */
  }
}
function clearPending() {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

function parseEvents(data: unknown): CalendarEvent[] {
  const list = Array.isArray(data) ? data : ((data as { events?: unknown[]; items?: unknown[] } | null)?.events ?? (data as { items?: unknown[] } | null)?.items ?? []);
  return (list as Partial<CalendarEvent>[])
    .filter((e): e is CalendarEvent => typeof e?.id === 'string' && typeof e?.title === 'string' && typeof e?.startsAt === 'number' && typeof e?.endsAt === 'number')
    .slice(0, 6);
}

const noSubscribe = () => () => {};

export function RecordStart({
  ownerId,
  wording,
  initialPrefs,
  resume,
  separate,
  joinMeetingId: joinFromUrl,
  initialEventId,
}: {
  ownerId: string;
  wording: ConsentWording;
  initialPrefs: CapturePrefs;
  resume: ResumeInfo | null;
  separate: boolean;
  joinMeetingId: string | null;
  /** From "Record here" links (`/record?event=<id>`, APP07-F017.1). */
  initialEventId: string | null;
}) {
  const router = useRouter();
  // Browser capability: the server render assumes support; the real value applies after hydration (no mismatch).
  const haptics = React.useSyncExternalStore(noSubscribe, hapticsSupported, () => true);
  const { prefs, update } = useCapturePrefs(initialPrefs);
  const [activeHere] = useActiveEngine();
  const [pending, setPending] = React.useState<PendingStart | null>(null);
  const [title, setTitle] = React.useState('');
  // undefined = not chosen yet → preselect the linked event when it is starting now.
  const [chosenCalendarId, setCalendarId] = React.useState<string | null | undefined>(undefined);
  const [deviceId, setDeviceId] = React.useState<string | null>(null);
  const [mics, setMics] = React.useState<MicDevice[]>([]);
  const [permission, setPermission] = React.useState<MicPermission>('unknown');
  const [mode, setMode] = React.useState<'new' | 'resume' | 'join'>(resume ? 'resume' : joinFromUrl ? 'join' : 'new');
  const [joinMeetingId, setJoinMeetingId] = React.useState<string | null>(joinFromUrl);
  const [allowConcurrent, setAllowConcurrent] = React.useState(separate);
  const [consentOpen, setConsentOpen] = React.useState(false);
  const [joinPrompt, setJoinPrompt] = React.useState<ActiveMeeting | null>(null);
  const [starting, setStarting] = React.useState(false);
  const [failure, setFailure] = React.useState<MicFailure | null>(null);
  const [failedEngine, setFailedEngine] = React.useState<RecorderEngine | null>(null);
  const [apiError, setApiError] = React.useState<string | null>(null);
  const [support, setSupport] = React.useState<ReturnType<typeof recordingSupport>>({ ok: true });

  // APP01-F055.1: restore the context of a failed start (even after a reload).
  React.useEffect(() => {
    // Browser-only state (sessionStorage, capabilities) is read after mount to keep hydration stable.
    const t = setTimeout(() => {
      setSupport(recordingSupport());
      const p = loadPending();
      if (p && p.mode === (resume ? 'resume' : p.mode) && (!resume || p.resumeMeetingId === resume.meetingId)) {
        setPending(p);
        setTitle(p.title);
        setCalendarId(p.calendarId);
        setDeviceId(p.deviceId);
        setMode(p.mode);
        setJoinMeetingId(p.joinMeetingId);
        setAllowConcurrent(p.allowConcurrent);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [resume]);

  const refreshMics = React.useCallback(() => void listMicrophones().then(setMics).catch(() => setMics([])), []);
  React.useEffect(() => {
    refreshMics();
    const off = onDeviceChange(refreshMics);
    const offPerm = watchMicPermission((p) => {
      setPermission(p);
      if (p === 'granted') refreshMics();
    });
    return () => {
      off();
      offPerm();
    };
  }, [refreshMics]);

  const activeQ = useQuery({
    queryKey: ['recording-active'],
    queryFn: () => api<{ active: ActiveMeeting | null }>('/api/recordings?active=1'),
    refetchInterval: 15_000,
  });
  // APP07-F017.1: events starting within 5 minutes or in progress (owned by the calendar module).
  const calendarQ = useQuery({
    queryKey: ['calendar-soon'],
    enabled: mode === 'new',
    retry: false,
    queryFn: async () => {
      try {
        return parseEvents(await api('/api/calendar/soon'));
      } catch (err) {
        if (err instanceof ApiClientError && (err.status === 404 || err.status === 405 || err.status === 501)) return [];
        throw err;
      }
    },
  });
  const events = calendarQ.data ?? [];
  const now = useNow(30_000);
  const calendarId = chosenCalendarId !== undefined ? chosenCalendarId : initialEventId && events.some((e) => e.id === initialEventId) ? initialEventId : null;
  const linkedEventNotSoon = !!initialEventId && calendarQ.isSuccess && !events.some((e) => e.id === initialEventId);
  const event = events.find((e) => e.id === calendarId) ?? null;
  const active = activeQ.data?.active ?? null;

  function requestStart() {
    setApiError(null);
    setFailure(null);
    if (mode === 'new' && !allowConcurrent && active) {
      setJoinPrompt(active);
      return;
    }
    setConsentOpen(true);
  }

  async function confirmAndStart() {
    const p: PendingStart = pending ?? {
      clientRequestId: newLocalId(),
      mode,
      title,
      calendarId,
      deviceId,
      resumeMeetingId: resume?.meetingId ?? null,
      joinMeetingId,
      allowConcurrent,
      at: Date.now(),
    };
    const ctxPending = { ...p, mode, title, calendarId, deviceId, joinMeetingId, allowConcurrent, at: Date.now() };
    setPending(ctxPending);
    savePending(ctxPending);
    setStarting(true);
    const res = await beginRecording({
      mode,
      ownerId,
      clientRequestId: ctxPending.clientRequestId,
      title: title.trim() || null,
      calendar: event ? { id: event.id, title: event.title, endsAt: event.endsAt } : resume?.calendarEndsAt ? { id: '', title: '', endsAt: resume.calendarEndsAt } : null,
      resumeMeetingId: resume?.meetingId ?? null,
      joinMeetingId: mode === 'join' ? joinMeetingId : null,
      allowConcurrent,
      deviceId,
      deviceLabel: deviceLabelGuess(),
      deviceKind: isPhoneLike() ? 'phone' : 'computer',
      consentWordingVersion: wording.version,
      prefs,
      context: { templateId: prefs.defaultTemplateId, processingMode: prefs.defaultProcessing, engine: prefs.defaultEngine, feedbackProfile: prefs.feedbackProfile },
    });
    setStarting(false);
    setConsentOpen(false);
    if (res.ok) {
      clearPending();
      router.push(`/record/${res.rec.sessionId ?? res.rec.key}`);
      return;
    }
    if (res.kind === 'mic') {
      setFailure(res.failure);
      setFailedEngine(res.engine);
      return;
    }
    if (res.kind === 'unsupported') {
      setFailure(res.failure);
      return;
    }
    const e = res.error;
    if (e.code === 'active_meeting') {
      const d = e.details as { meetingId?: string; sessionId?: string; title?: string } | undefined;
      setJoinPrompt({ meetingId: d?.meetingId ?? '', sessionId: d?.sessionId ?? '', title: d?.title ?? 'A meeting', state: 'recording' });
      return;
    }
    if (e.code === 'consent_wording_changed') {
      setApiError('The consent wording was updated. Reload the page to read the new wording, then confirm again.');
      return;
    }
    if (e.code === 'already_recording' && resume) {
      setMode('join');
      setJoinMeetingId(resume.meetingId);
      setApiError('This meeting is already recording on another device. You can join it as a microphone instead.');
      return;
    }
    setApiError(e.message);
  }

  async function retry() {
    primeAudio();
    setFailure(null);
    await confirmAndStart();
  }

  async function cancelFailed() {
    await failedEngine?.cancel();
    setFailedEngine(null);
    setFailure(null);
    clearPending();
    setPending(null);
  }

  const resumeBlocked = mode === 'resume' && resume && !resume.allowed;
  const startDisabled = !support.ok || !!resumeBlocked || starting || !!activeHere;
  const titlePlaceholder = event?.title ?? (resume ? resume.title : 'Untitled — we will suggest a title');

  return (
    <div className="flex flex-col gap-6">
      <RecoveryNotice ownerId={ownerId} />
      {activeHere && (
        <Banner tone="info" title="A recording is running in this tab" action={<ButtonLink size="sm" variant="primary" href="/processing">Processing</ButtonLink>}>
          <Link className="underline underline-offset-2" href={`/record/${activeHere.getSnapshot().sessionId ?? activeHere.key}`}>
            Return to the recorder
          </Link>{' '}
          — one recording per tab.
        </Banner>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="flex flex-col gap-6 p-5 sm:p-7">
          {mode === 'resume' && resume ? (
            <section aria-labelledby="resume-h" className="flex flex-col gap-2">
              <SectionLabel>Continue a saved meeting</SectionLabel>
              <h2 id="resume-h" className="font-serif text-[22px] font-semibold">
                {resume.title}
              </h2>
              <p className="text-[13.5px] text-fg-2">
                {formatDuration(resume.durationMs)} recorded · ended {formatDateTime(resume.endedAt)}. New audio is added after it, and the break is marked in the meeting. Consent is confirmed again.
              </p>
              {!resume.allowed && <Banner tone="warning">{resume.reason}</Banner>}
            </section>
          ) : mode === 'join' ? (
            <section className="flex flex-col gap-2">
              <SectionLabel>Join as a microphone</SectionLabel>
              <p className="text-[14px] text-fg-2">This device adds its own audio channel to “{active?.title ?? 'the running meeting'}”.</p>
              <div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setMode('new');
                    setJoinMeetingId(null);
                    setAllowConcurrent(true);
                  }}
                >
                  Start a separate meeting instead
                </Button>
              </div>
            </section>
          ) : (
            <fieldset className="flex flex-col gap-2">
              <legend className="label-caps mb-2">Link to a calendar event</legend>
              {calendarQ.isLoading ? (
                <Skeleton className="h-14 w-full" />
              ) : (
                <div className="flex flex-col gap-2">
                  {events.map((e) => (
                    <ChoiceRow key={e.id} name="calendar" checked={calendarId === e.id} onChange={() => setCalendarId(e.id)} icon={<CalendarDays className="size-4" aria-hidden />} title={e.title}>
                      {e.startsAt <= now ? 'In progress' : `Starts ${formatDateTime(e.startsAt, { timeStyle: 'short' })}`} · until {formatDateTime(e.endsAt, { timeStyle: 'short' })}
                    </ChoiceRow>
                  ))}
                  <ChoiceRow name="calendar" checked={calendarId === null} onChange={() => setCalendarId(null)} icon={<Plus className="size-4" aria-hidden />} title="New meeting">
                    {events.length ? 'Not on your calendar' : 'No calendar events are starting now.'}
                  </ChoiceRow>
                  {calendarQ.isError && <p className="text-[12.5px] text-fg-2">Calendar events could not be loaded right now.</p>}
                  {linkedEventNotSoon && <p className="text-[12.5px] text-fg-2">That calendar event is not starting yet, so it can be linked from about 5 minutes before it begins.</p>}
                </div>
              )}
            </fieldset>
          )}

          {mode !== 'join' && (
            <Field label="Title (optional)" htmlFor="rec-title" hint={mode === 'resume' ? 'Leave empty to keep the current title.' : undefined}>
              <Input id="rec-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={titlePlaceholder} maxLength={200} autoComplete="off" disabled={mode === 'resume'} />
            </Field>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Microphone"
              htmlFor="rec-mic"
              hint={
                permission === 'denied'
                  ? undefined
                  : permission === 'granted'
                    ? 'Microphone access allowed.'
                    : 'Your browser asks for permission when you start. Names appear after that.'
              }
              error={permission === 'denied' ? 'Microphone access is blocked for this site. Start to see how to allow it.' : undefined}
            >
              <Select id="rec-mic" value={deviceId ?? ''} onChange={(e) => setDeviceId(e.target.value || null)}>
                <option value="">Default microphone</option>
                {mics
                  .filter((m) => m.deviceId && m.deviceId !== 'default')
                  .map((m) => (
                    <option key={m.deviceId} value={m.deviceId}>
                      {m.label}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Sounds and haptics" htmlFor="rec-feedback" hint={haptics ? 'Subtle cues after each confirmed change.' : 'Haptics are not supported in this browser; sounds still work.'}>
              <Select id="rec-feedback" value={prefs.feedbackProfile} onChange={(e) => void update({ feedbackProfile: e.target.value as FeedbackProfile })}>
                {(Object.keys(FEEDBACK_LABELS) as FeedbackProfile[]).map((k) => (
                  <option key={k} value={k}>
                    {FEEDBACK_LABELS[k]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {!support.ok && <MicFailurePanel failure={support.failure} />}
          {failure && support.ok && <MicFailurePanel failure={failure} onRetry={() => void retry()} onCancel={() => void cancelFailed()} retrying={starting} />}
          {apiError && <Banner tone="warning">{apiError}</Banner>}

          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <Button size="lg" variant="recording" className="h-14 px-8 text-[16px]" onClick={requestStart} disabled={startDisabled} loading={starting && !consentOpen} icon={<Mic className="size-5" aria-hidden />}>
              {mode === 'resume' ? 'Continue recording' : mode === 'join' ? 'Join as a microphone' : 'Start recording'}
            </Button>
            <p className="text-[12.5px] text-fg-2">You will confirm recording consent first. Nothing is recorded before that.</p>
          </div>
          {pending && failure && <p className="text-[12.5px] text-fg-3">Your meeting details and choices are kept for the retry.</p>}
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning-soft text-warning">
                <AlertTriangle className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-[15px] font-semibold">Recording an online call?</h2>
                <p className="mt-1 text-[13px] text-fg-2">The browser records only your microphone — not other people’s audio coming from your speakers or headphones.</p>
              </div>
            </div>
            <ul className="mt-4 flex flex-col gap-1">
              <CaptureOption icon={<Bot className="size-4" aria-hidden />} title="Send a meeting bot" href="/upcoming">
                Joins Zoom, Meet or Teams and records everyone.
              </CaptureOption>
              <CaptureOption icon={<Monitor className="size-4" aria-hidden />} title="Use the desktop app">
                Captures system audio on Mac and Windows (not available in a browser).
              </CaptureOption>
              <CaptureOption icon={<Volume2 className="size-4" aria-hidden />} title="Use speakerphone">
                Put the call on speakers so this microphone hears everyone.
              </CaptureOption>
              <CaptureOption icon={<Upload className="size-4" aria-hidden />} title="Import afterwards" href="/import">
                Upload the call recording when it is over.
              </CaptureOption>
            </ul>
          </Card>
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky text-accent-fg">
                <Cloud className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-[15px] font-semibold">Saved to your cloud library</h2>
                <p className="mt-1 text-[13px] text-fg-2">
                  Audio is saved on this device every few seconds, then uploaded to your private library. <strong className="font-medium text-fg">Local Only is not available on the web</strong> — use
                  the phone or desktop app for meetings that must never leave the device.
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-mint text-recording-fg">
                <Smartphone className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-[15px] font-semibold">More microphones in a big room</h2>
                <p className="mt-1 text-[13px] text-fg-2">After you start, choose “Add phone microphone” and scan the code with a phone signed in to this account.</p>
              </div>
            </div>
          </Card>
          <Link href="/processing" className="inline-flex items-center gap-2 px-1 text-[13px] text-fg-2 hover:text-fg">
            <History className="size-4" aria-hidden /> Processing and recovery
          </Link>
        </div>
      </div>

      <ConsentDialog open={consentOpen} onClose={() => !starting && setConsentOpen(false)} onConfirm={() => void confirmAndStart()} wording={wording} context={mode} loading={starting} />
      <JoinOrSeparateDialog
        open={!!joinPrompt}
        title={joinPrompt?.title ?? ''}
        onClose={() => setJoinPrompt(null)}
        onJoin={() => {
          setMode('join');
          setJoinMeetingId(joinPrompt?.meetingId ?? null);
          setJoinPrompt(null);
          setConsentOpen(true);
        }}
        onSeparate={() => {
          setAllowConcurrent(true);
          setJoinPrompt(null);
          setConsentOpen(true);
        }}
      />
    </div>
  );
}

function ChoiceRow({ name, checked, onChange, icon, title, children }: { name: string; checked: boolean; onChange: () => void; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <label className={cn('flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition-colors', checked ? 'border-action bg-surface-2' : 'border-divider hover:bg-surface-2')}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="size-4 accent-current" />
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-fg-2">{icon}</span>
      <span className="min-w-0">
        <span className="block truncate text-[14.5px] font-medium text-fg">{title}</span>
        <span className="block text-[12.5px] text-fg-2">{children}</span>
      </span>
      {checked && <CheckCircle2 className="ml-auto size-4 shrink-0 text-fg" aria-hidden />}
    </label>
  );
}

function CaptureOption({ icon, title, href, children }: { icon: React.ReactNode; title: string; href?: string; children: React.ReactNode }) {
  const inner = (
    <>
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-fg-2">{icon}</span>
      <span>
        <span className="block text-[14px] font-medium text-fg">{title}</span>
        <span className="block text-[12.5px] text-fg-2">{children}</span>
      </span>
    </>
  );
  return (
    <li>
      {href ? (
        <Link href={href} className="flex min-h-11 items-start gap-3 rounded-xl px-2 py-2 hover:bg-surface-2">
          {inner}
        </Link>
      ) : (
        <div className="flex min-h-11 items-start gap-3 px-2 py-2">{inner}</div>
      )}
    </li>
  );
}
