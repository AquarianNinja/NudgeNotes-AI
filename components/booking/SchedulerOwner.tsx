'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Copy, Plus, Trash2 } from 'lucide-react';
import { api, del, patch, post, ApiClientError } from '@/lib/api';
import { Banner, Button, Card, CardHeader, ConfirmDialog, Dialog, EmptyState, Field, Input, InsetGroup, InsetRow, Pill, Select, Skeleton, Switch, Textarea, useToast } from '@/components/ui';
import { timeZones } from './SlotPicker';
import { useNow } from './useNow';

/**
 * Meeting scheduler owner UI (APP10-F003, ADVANCED at launch): booking pages, multiple meeting types,
 * durations, working hours, buffers, minimum notice, daily limits, time zones, custom questions,
 * approval steps, email reminders (OQ-56), video links, recording notice + bot marking, bookings list.
 * Payments stay hidden behind the `booking_payments` flag (provider pending, OQ-55).
 */
const DAYS = [
  ['mon', 'Monday'],
  ['tue', 'Tuesday'],
  ['wed', 'Wednesday'],
  ['thu', 'Thursday'],
  ['fri', 'Friday'],
  ['sat', 'Saturday'],
  ['sun', 'Sunday'],
] as const;
type Day = (typeof DAYS)[number][0];
type WorkingHours = Partial<Record<Day, { start: string; end: string }[]>>;

interface Question {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  required: boolean;
  options?: string[];
}
interface TypeView {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  requiresApproval: boolean;
  questions: Question[];
  enabled: boolean;
}
interface PageView {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  timezone: string;
  enabled: boolean;
  workingHours: WorkingHours;
  minNoticeMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  dailyLimit: number | null;
  horizonDays: number;
  slotStepMinutes: number;
  videoMode: 'personal' | 'zoom' | 'google_meet' | 'teams' | 'none';
  personalLink: string | null;
  recordingNotice: boolean;
  markForBot: boolean;
  addToCalendar: boolean;
  reminderMinutes: number[];
  types: TypeView[];
}
interface Caps {
  zoom: { operatorConfigured: boolean; connected: boolean };
  googleMeet: { operatorConfigured: boolean; connected: boolean; canWrite: boolean };
  teams: { operatorConfigured: boolean; connected: boolean; canWrite: boolean };
  calendarBusySource: boolean;
  paymentsFlag: boolean;
}
interface BookingView {
  id: string;
  pageTitle: string;
  typeName: string;
  status: 'pending_approval' | 'confirmed' | 'declined' | 'cancelled';
  startsAt: number;
  endsAt: number;
  inviteeName: string;
  inviteeEmail: string;
  answers: Record<string, string>;
  videoUrl: string | null;
  onCalendar: boolean;
  botSessionId: string | null;
  cancelledBy: string | null;
}

const useErr = () => {
  const toast = useToast();
  return (e: unknown) => toast(e instanceof ApiClientError ? e.message : 'That did not work. Try again.', 'danger');
};

export function SchedulerOwner() {
  const q = useQuery({ queryKey: ['booking-pages'], queryFn: () => api<{ pages: PageView[]; capabilities: Caps }>('/api/booking/pages') });
  const [creating, setCreating] = React.useState(false);
  if (q.isLoading) return <Skeleton className="h-64" />;
  if (!q.data) return <Banner tone="danger" title="The scheduler could not load">Try again in a moment.</Banner>;
  const { pages, capabilities } = q.data;
  return (
    <div className="flex flex-col gap-8">
      {!capabilities.calendarBusySource && (
        <Banner tone="info" title="No calendar connected">
          Booking pages still work, but they can’t see when you are busy. Connect a calendar in Settings → Calendar & integrations.
        </Banner>
      )}
      <Bookings />
      <section className="flex flex-col gap-4" aria-labelledby="pages-h">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="pages-h" className="text-[18px] font-semibold">
            Booking pages
          </h2>
          <Button variant="primary" size="sm" icon={<Plus className="size-4" aria-hidden />} onClick={() => setCreating(true)}>
            New booking page
          </Button>
        </div>
        {pages.length === 0 ? (
          <EmptyState icon={<CalendarClock className="size-5" aria-hidden />} title="No booking pages yet" description="Share a link so people can pick a time that suits you. Only your free and busy times are shown." />
        ) : (
          pages.map((p) => <PageCard key={p.id} page={p} caps={capabilities} />)
        )}
      </section>
      <CreatePageDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}

function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** Dialogs remount on open (key) so their forms start from current values without setState-in-effect. */
function CreatePageDialog(props: { open: boolean; onClose: () => void }) {
  return <CreatePageDialogInner key={props.open ? 'open' : 'closed'} {...props} />;
}

function CreatePageDialogInner({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const onErr = useErr();
  const [slug, setSlug] = React.useState('');
  const [title, setTitle] = React.useState('');
  // Content only renders while open (client-side), so reading the browser zone here is hydration-safe.
  const [tz, setTz] = React.useState(() => (open ? browserTimeZone() : 'UTC'));
  const create = useMutation({
    mutationFn: () => post('/api/booking/pages', { slug: slug.trim().toLowerCase(), title: title.trim(), timezone: tz }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['booking-pages'] });
      onClose();
    },
    onError: onErr,
  });
  const zones = React.useMemo(() => timeZones(), []);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New booking page"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!slug.trim() || !title.trim()} loading={create.isPending} onClick={() => create.mutate()}>
            Create
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Page title" htmlFor="np-title">
          <Input id="np-title" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Meet with me" />
        </Field>
        <Field label="Link" htmlFor="np-slug" hint="3–48 lowercase letters, numbers and hyphens. People visit /book/your-link.">
          <Input id="np-slug" maxLength={48} value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} placeholder="your-name" />
        </Field>
        <Field label="Your time zone" htmlFor="np-tz">
          <Select id="np-tz" value={tz} onChange={(e) => setTz(e.target.value)}>
            {(zones.includes(tz) ? zones : [tz, ...zones]).map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, ' ')}
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </Dialog>
  );
}

function PageCard({ page, caps }: { page: PageView; caps: Caps }) {
  const qc = useQueryClient();
  const toast = useToast();
  const onErr = useErr();
  const [editing, setEditing] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [addingType, setAddingType] = React.useState(false);
  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) => patch(`/api/booking/pages/${page.id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['booking-pages'] }),
    onError: onErr,
  });
  const remove = useMutation({ mutationFn: () => del(`/api/booking/pages/${page.id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['booking-pages'] }), onError: onErr });
  const url = typeof window !== 'undefined' ? `${window.location.origin}/book/${page.slug}` : `/book/${page.slug}`;
  return (
    <Card>
      <CardHeader
        title={page.title}
        subtitle={
          <span className="break-all">
            {url} · {page.timezone.replace(/_/g, ' ')}
          </span>
        }
        actions={<Switch label={`Booking page ${page.enabled ? 'on' : 'off'}`} checked={page.enabled} onChange={(v) => save.mutate({ enabled: v })} />}
      />
      <div className="flex flex-wrap gap-2 px-5 pt-3">
        <Button
          size="sm"
          icon={<Copy className="size-4" aria-hidden />}
          onClick={() => {
            void navigator.clipboard?.writeText(url).then(() => toast('Link copied', 'success'));
          }}
        >
          Copy link
        </Button>
        <Button size="sm" onClick={() => setEditing(true)}>
          Availability & options
        </Button>
        <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" aria-hidden />} onClick={() => setConfirmDelete(true)}>
          Delete
        </Button>
      </div>
      <div className="flex flex-col gap-2 px-5 py-4">
        <div className="flex items-center justify-between">
          <h3 className="label-caps">Meeting types</h3>
          <Button size="sm" variant="ghost" icon={<Plus className="size-4" aria-hidden />} onClick={() => setAddingType(true)}>
            Add type
          </Button>
        </div>
        <ul className="flex flex-col divide-y divide-divider rounded-2xl border border-divider">
          {page.types.map((t) => (
            <TypeRow key={t.id} type={t} />
          ))}
        </ul>
      </div>
      <PageSettingsDialog open={editing} onClose={() => setEditing(false)} page={page} caps={caps} onSave={(b) => save.mutate(b)} />
      <TypeDialog open={addingType} onClose={() => setAddingType(false)} pageId={page.id} />
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          remove.mutate();
        }}
        title="Delete this booking page?"
        description="The link stops working. Existing bookings are removed from this list; calendar events already created stay in your calendar."
        confirmLabel="Delete"
        tone="danger"
        requireText={page.slug}
      />
    </Card>
  );
}

function TypeRow({ type }: { type: TypeView }) {
  const qc = useQueryClient();
  const onErr = useErr();
  const [edit, setEdit] = React.useState(false);
  const save = useMutation({ mutationFn: (b: Record<string, unknown>) => patch(`/api/booking/types/${type.id}`, b), onSuccess: () => qc.invalidateQueries({ queryKey: ['booking-pages'] }), onError: onErr });
  const remove = useMutation({ mutationFn: () => del(`/api/booking/types/${type.id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['booking-pages'] }), onError: onErr });
  return (
    <li className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="font-medium">{type.name}</div>
        <div className="text-[13px] text-fg-2">
          {type.durationMinutes} min{type.requiresApproval ? ' · needs your approval' : ''}
          {type.questions.length ? ` · ${type.questions.length} question${type.questions.length > 1 ? 's' : ''}` : ''}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Switch label={`${type.name} ${type.enabled ? 'on' : 'off'}`} checked={type.enabled} onChange={(v) => save.mutate({ enabled: v })} />
        <Button size="sm" onClick={() => setEdit(true)}>
          Edit
        </Button>
        <Button size="sm" variant="ghost" onClick={() => remove.mutate()} aria-label={`Delete ${type.name}`}>
          <Trash2 className="size-4" aria-hidden />
        </Button>
      </div>
      <TypeDialog open={edit} onClose={() => setEdit(false)} type={type} />
    </li>
  );
}

type TypeDialogProps = { open: boolean; onClose: () => void; pageId?: string; type?: TypeView };

function TypeDialog(props: TypeDialogProps) {
  return <TypeDialogInner key={props.open ? 'open' : 'closed'} {...props} />;
}

function TypeDialogInner({ open, onClose, pageId, type }: TypeDialogProps) {
  const qc = useQueryClient();
  const onErr = useErr();
  const [name, setName] = React.useState(type?.name ?? '');
  const [slug, setSlug] = React.useState(type?.slug ?? '');
  const [duration, setDuration] = React.useState(String(type?.durationMinutes ?? 30));
  const [description, setDescription] = React.useState(type?.description ?? '');
  const [approval, setApproval] = React.useState(type?.requiresApproval ?? false);
  const [questions, setQuestions] = React.useState<Question[]>(type?.questions ?? []);
  const save = useMutation({
    mutationFn: () => {
      const body = {
        name: name.trim(),
        slug: slug.trim(),
        durationMinutes: Number(duration),
        description: description.trim() || null,
        requiresApproval: approval,
        questions: questions.map((q) => ({ ...q, options: q.type === 'select' ? (q.options ?? []).filter(Boolean) : undefined })),
      };
      return type ? patch(`/api/booking/types/${type.id}`, body) : post(`/api/booking/pages/${pageId}/types`, body);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['booking-pages'] });
      onClose();
    },
    onError: onErr,
  });
  const setQ = (i: number, p: Partial<Question>) => setQuestions(questions.map((q, j) => (j === i ? { ...q, ...p } : q)));
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={type ? 'Edit meeting type' : 'New meeting type'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!name.trim() || slug.trim().length < 3} loading={save.isPending} onClick={() => save.mutate()}>
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="mt-name">
            <Input id="mt-name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Intro call" />
          </Field>
          <Field label="Link part" htmlFor="mt-slug" hint="e.g. intro-call">
            <Input id="mt-slug" maxLength={48} value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} />
          </Field>
          <Field label="Duration" htmlFor="mt-duration">
            <Select id="mt-duration" value={duration} onChange={(e) => setDuration(e.target.value)}>
              {[15, 20, 30, 45, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m} minutes
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex items-end">
            <label className="flex min-h-11 items-center gap-3 text-[14px]">
              <Switch label="Require my approval" checked={approval} onChange={setApproval} />
              Require my approval
            </label>
          </div>
        </div>
        <Field label="Description (optional)" htmlFor="mt-desc">
          <Textarea id="mt-desc" rows={2} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="label-caps">Questions for the person booking</h3>
            <Button
              size="sm"
              variant="ghost"
              icon={<Plus className="size-4" aria-hidden />}
              disabled={questions.length >= 10}
              onClick={() => setQuestions([...questions, { id: `q${Date.now().toString(36)}`, label: '', type: 'text', required: false }])}
            >
              Add question
            </Button>
          </div>
          {questions.map((q, i) => (
            <div key={q.id} className="grid gap-2 rounded-2xl border border-divider p-3 sm:grid-cols-[1fr_10rem_auto_auto] sm:items-end">
              <Field label="Question" htmlFor={`q-label-${q.id}`}>
                <Input id={`q-label-${q.id}`} maxLength={200} value={q.label} onChange={(e) => setQ(i, { label: e.target.value })} />
              </Field>
              <Field label="Answer type" htmlFor={`q-type-${q.id}`}>
                <Select id={`q-type-${q.id}`} value={q.type} onChange={(e) => setQ(i, { type: e.target.value as Question['type'] })}>
                  <option value="text">Short text</option>
                  <option value="textarea">Long text</option>
                  <option value="select">Choice</option>
                </Select>
              </Field>
              <label className="flex min-h-11 items-center gap-2 text-[13px]">
                <input type="checkbox" checked={q.required} onChange={(e) => setQ(i, { required: e.target.checked })} className="size-4 accent-[var(--accent)]" />
                Required
              </label>
              <Button size="sm" variant="ghost" aria-label="Remove question" onClick={() => setQuestions(questions.filter((_, j) => j !== i))}>
                <Trash2 className="size-4" aria-hidden />
              </Button>
              {q.type === 'select' && (
                <div className="sm:col-span-4">
                  <Field label="Choices (one per line)" htmlFor={`q-opts-${q.id}`}>
                    <Textarea id={`q-opts-${q.id}`} rows={3} value={(q.options ?? []).join('\n')} onChange={(e) => setQ(i, { options: e.target.value.split('\n').map((s) => s.trim()).slice(0, 20) })} />
                  </Field>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </Dialog>
  );
}

type PageSettingsProps = { open: boolean; onClose: () => void; page: PageView; caps: Caps; onSave: (b: Record<string, unknown>) => void };

function PageSettingsDialog(props: PageSettingsProps) {
  return <PageSettingsDialogInner key={props.open ? 'open' : 'closed'} {...props} />;
}

function PageSettingsDialogInner({ open, onClose, page, caps, onSave }: PageSettingsProps) {
  const [d, setD] = React.useState(page);
  const zones = React.useMemo(() => timeZones(), []);
  const setDay = (day: Day, on: boolean) => setD({ ...d, workingHours: { ...d.workingHours, [day]: on ? [{ start: '09:00', end: '17:00' }] : [] } });
  const setHours = (day: Day, k: 'start' | 'end', v: string) => setD({ ...d, workingHours: { ...d.workingHours, [day]: [{ ...(d.workingHours[day]?.[0] ?? { start: '09:00', end: '17:00' }), [k]: v }] } });
  const toggleReminder = (m: number) => setD({ ...d, reminderMinutes: d.reminderMinutes.includes(m) ? d.reminderMinutes.filter((x) => x !== m) : [...d.reminderMinutes, m].slice(0, 3) });
  const videoNote: Record<PageView['videoMode'], string | null> = {
    personal: d.personalLink ? null : 'Add your personal meeting link below.',
    zoom: caps.zoom.connected ? null : caps.zoom.operatorConfigured ? 'Connect Zoom in Settings → Calendar & integrations.' : 'Zoom is not configured by the operator.',
    google_meet: caps.googleMeet.canWrite ? null : 'Needs Google Calendar edit access (Settings → Calendar & integrations).',
    teams: caps.teams.canWrite ? null : 'Needs Outlook calendar edit access and a work account.',
    none: null,
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      title="Availability & options"
      description={page.title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onSave({
                title: d.title,
                description: d.description,
                timezone: d.timezone,
                workingHours: d.workingHours,
                minNoticeMinutes: d.minNoticeMinutes,
                bufferBeforeMinutes: d.bufferBeforeMinutes,
                bufferAfterMinutes: d.bufferAfterMinutes,
                dailyLimit: d.dailyLimit,
                horizonDays: d.horizonDays,
                slotStepMinutes: d.slotStepMinutes,
                videoMode: d.videoMode,
                personalLink: d.personalLink?.trim() || null,
                recordingNotice: d.recordingNotice,
                markForBot: d.markForBot,
                addToCalendar: d.addToCalendar,
                reminderMinutes: d.reminderMinutes,
              });
              onClose();
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="ps-title">
            <Input id="ps-title" maxLength={120} value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
          </Field>
          <Field label="Time zone" htmlFor="ps-tz">
            <Select id="ps-tz" value={d.timezone} onChange={(e) => setD({ ...d, timezone: e.target.value })}>
              {(zones.includes(d.timezone) ? zones : [d.timezone, ...zones]).map((z) => (
                <option key={z} value={z}>
                  {z.replace(/_/g, ' ')}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Description (optional)" htmlFor="ps-desc">
          <Textarea id="ps-desc" rows={2} maxLength={1000} value={d.description ?? ''} onChange={(e) => setD({ ...d, description: e.target.value })} />
        </Field>
        <fieldset className="flex flex-col gap-2">
          <legend className="label-caps mb-1">Working hours ({d.timezone.replace(/_/g, ' ')})</legend>
          {DAYS.map(([day, label]) => {
            const w = d.workingHours[day]?.[0];
            return (
              <div key={day} className="flex flex-wrap items-center gap-3">
                <label className="flex min-h-11 w-36 items-center gap-2 text-[14px]">
                  <input type="checkbox" checked={!!w} onChange={(e) => setDay(day, e.target.checked)} className="size-4 accent-[var(--accent)]" />
                  {label}
                </label>
                {w ? (
                  <>
                    <Input aria-label={`${label} start`} type="time" className="w-32" value={w.start} onChange={(e) => setHours(day, 'start', e.target.value)} />
                    <span aria-hidden>–</span>
                    <Input aria-label={`${label} end`} type="time" className="w-32" value={w.end} onChange={(e) => setHours(day, 'end', e.target.value)} />
                  </>
                ) : (
                  <span className="text-[13px] text-fg-2">Unavailable</span>
                )}
              </div>
            );
          })}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Minimum notice (hours)" htmlFor="ps-notice">
            <Input id="ps-notice" type="number" min={0} max={720} value={Math.round(d.minNoticeMinutes / 60)} onChange={(e) => setD({ ...d, minNoticeMinutes: Math.max(0, Number(e.target.value) || 0) * 60 })} />
          </Field>
          <Field label="Buffer before (minutes)" htmlFor="ps-bb">
            <Input id="ps-bb" type="number" min={0} max={240} value={d.bufferBeforeMinutes} onChange={(e) => setD({ ...d, bufferBeforeMinutes: Math.max(0, Number(e.target.value) || 0) })} />
          </Field>
          <Field label="Buffer after (minutes)" htmlFor="ps-ba">
            <Input id="ps-ba" type="number" min={0} max={240} value={d.bufferAfterMinutes} onChange={(e) => setD({ ...d, bufferAfterMinutes: Math.max(0, Number(e.target.value) || 0) })} />
          </Field>
          <Field label="Daily limit (meetings)" htmlFor="ps-limit" hint="Leave empty for no limit.">
            <Input id="ps-limit" type="number" min={1} max={50} value={d.dailyLimit ?? ''} onChange={(e) => setD({ ...d, dailyLimit: e.target.value ? Math.max(1, Number(e.target.value)) : null })} />
          </Field>
          <Field label="Bookable up to (days ahead)" htmlFor="ps-horizon">
            <Input id="ps-horizon" type="number" min={1} max={365} value={d.horizonDays} onChange={(e) => setD({ ...d, horizonDays: Math.max(1, Number(e.target.value) || 1) })} />
          </Field>
          <Field label="Start times every" htmlFor="ps-step">
            <Select id="ps-step" value={String(d.slotStepMinutes)} onChange={(e) => setD({ ...d, slotStepMinutes: Number(e.target.value) })}>
              {[15, 30, 60].map((m) => (
                <option key={m} value={m}>
                  {m} minutes
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Video link" htmlFor="ps-video" hint={videoNote[d.videoMode] ?? 'Created automatically for each booking.'}>
            <Select id="ps-video" value={d.videoMode} onChange={(e) => setD({ ...d, videoMode: e.target.value as PageView['videoMode'] })}>
              <option value="personal">My personal meeting link</option>
              <option value="zoom">New Zoom meeting</option>
              <option value="google_meet">New Google Meet</option>
              <option value="teams">New Microsoft Teams meeting</option>
              <option value="none">No video link</option>
            </Select>
          </Field>
          <Field label="Personal meeting link (fallback)" htmlFor="ps-plink" hint="Used when an automatic link can’t be created.">
            <Input id="ps-plink" inputMode="url" value={d.personalLink ?? ''} onChange={(e) => setD({ ...d, personalLink: e.target.value })} placeholder="https://zoom.us/my/…" />
          </Field>
        </div>
        <InsetGroup title="For each booking">
          <InsetRow label="Add to my calendar" description="Needs calendar edit access." control={<Switch label="Add to my calendar" checked={d.addToCalendar} onChange={(v) => setD({ ...d, addToCalendar: v })} />} />
          <InsetRow
            label="Include the recording notice"
            description="Shown on the booking page, in emails and in the invite."
            control={<Switch label="Include the recording notice" checked={d.recordingNotice} onChange={(v) => setD({ ...d, recordingNotice: v })} />}
          />
          <InsetRow
            label="Mark for my notetaker bot"
            description="A bot is scheduled; you still confirm the recording notice before it joins."
            control={<Switch label="Mark for my notetaker bot" checked={d.markForBot} onChange={(v) => setD({ ...d, markForBot: v })} />}
          />
        </InsetGroup>
        <fieldset className="flex flex-col gap-2">
          <legend className="label-caps mb-1">Email reminders to the person booking</legend>
          <div className="flex flex-wrap gap-4 text-[14px]">
            {[
              [1440, '1 day before'],
              [60, '1 hour before'],
              [15, '15 minutes before'],
            ].map(([m, label]) => (
              <label key={m} className="flex min-h-11 items-center gap-2">
                <input type="checkbox" checked={d.reminderMinutes.includes(Number(m))} onChange={() => toggleReminder(Number(m))} className="size-4 accent-[var(--accent)]" />
                {label}
              </label>
            ))}
          </div>
          <p className="text-[12px] text-fg-2">Email only for now (other reminder channels are an open question).</p>
        </fieldset>
        {!caps.paymentsFlag && <p className="text-[12.5px] text-fg-2">Paid bookings are not available yet — the payment provider has not been chosen.</p>}
        <Pill className="self-start">Only free/busy times are shown on your page</Pill>
      </div>
    </Dialog>
  );
}

function Bookings() {
  const qc = useQueryClient();
  const onErr = useErr();
  const q = useQuery({ queryKey: ['bookings'], queryFn: () => api<{ bookings: BookingView[] }>('/api/booking/bookings') });
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'approve' | 'decline' | 'cancel' }) => post(`/api/booking/bookings/${id}`, { action }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
    onError: onErr,
  });
  const [cancelId, setCancelId] = React.useState<string | null>(null);
  const now = useNow();
  const list = (q.data?.bookings ?? []).filter((b) => b.status === 'pending_approval' || (b.status === 'confirmed' && b.endsAt > now));
  const fmt = (t: number) => new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(t));
  return (
    <section className="flex flex-col gap-3" aria-labelledby="bookings-h">
      <h2 id="bookings-h" className="text-[18px] font-semibold">
        Upcoming bookings
      </h2>
      {q.isLoading ? (
        <Skeleton className="h-20" />
      ) : list.length === 0 ? (
        <p className="text-[14px] text-fg-2">No upcoming bookings.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.map((b) => (
            <li key={b.id}>
              <Card className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 text-[13.5px]">
                  <div className="flex flex-wrap items-center gap-2">
                    {b.status === 'pending_approval' ? <Pill tone="warning">Needs your approval</Pill> : <Pill tone="success">Confirmed</Pill>}
                    <span className="tabular font-medium">{fmt(b.startsAt)}</span>
                  </div>
                  <div className="mt-1 font-medium">
                    {b.typeName} · {b.inviteeName}
                  </div>
                  <div className="break-all text-fg-2">{b.inviteeEmail}</div>
                  {Object.entries(b.answers).length > 0 && (
                    <dl className="mt-1 text-fg-2">
                      {Object.entries(b.answers).map(([k, v]) => (
                        <div key={k} className="line-clamp-2">
                          <dt className="sr-only">{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {b.videoUrl && <div className="mt-1 break-all text-fg-2">Link: {b.videoUrl}</div>}
                  {b.status === 'confirmed' && !b.onCalendar && <div className="text-fg-3">Not on your calendar</div>}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {b.status === 'pending_approval' ? (
                    <>
                      <Button size="sm" variant="primary" loading={act.isPending} onClick={() => act.mutate({ id: b.id, action: 'approve' })}>
                        Approve
                      </Button>
                      <Button size="sm" loading={act.isPending} onClick={() => act.mutate({ id: b.id, action: 'decline' })}>
                        Decline
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => setCancelId(b.id)}>
                      Cancel
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={!!cancelId}
        onClose={() => setCancelId(null)}
        onConfirm={() => {
          if (cancelId) act.mutate({ id: cancelId, action: 'cancel' });
          setCancelId(null);
        }}
        title="Cancel this booking?"
        description="The person who booked gets an email, and the calendar event and meeting link are removed where possible."
        confirmLabel="Cancel booking"
        tone="danger"
      />
    </section>
  );
}
