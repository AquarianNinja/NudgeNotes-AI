'use client';

/**
 * Report builder (APP12-F001): meetings by date / client / project / series / tag (or an explicit selection),
 * a report template from the library (X-08), an optional recurring schedule (X-03) and delivery
 * (in-app always; email only to you). Private by default; reports never rank or score people.
 */
import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, Lock } from 'lucide-react';
import { Banner, Button, Chip, Field, Input, InsetGroup, InsetRow, Pill, Select, Skeleton, Switch, useToast } from '@/components/ui';
import { api, patch, post, ApiClientError } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { buildRule, parseRule, humaniseRule, WEEKDAYS, WEEKDAY_LABEL, type ScheduleParts } from './schedule';
import type { ReportDefinitionDTO, ReportFilters, ReportPreviewDTO } from './types';
import type { TemplateSummaryDTO } from '@/components/notes/types';

const MAX_MEETINGS = 30;

function toDateInput(ms: number | null | undefined) {
  if (!ms) return '';
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function fromDateInput(s: string, endOfDay: boolean): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const t = new Date(`${s}T${endOfDay ? '23:59:59.999' : '00:00:00'}`).getTime();
  return Number.isFinite(t) ? t : null;
}

function useDebounced<T>(value: T, ms = 400) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function ReportBuilder({ initial, onSaved, onCancel }: { initial?: ReportDefinitionDTO; onSaved: (r: ReportDefinitionDTO) => void; onCancel?: () => void }) {
  const toast = useToast();
  const f0 = initial?.filters ?? {};
  const [name, setName] = React.useState(initial?.name ?? '');
  const [pickedTemplateId, setTemplateId] = React.useState<string>(initial?.templateId ?? '');
  const [from, setFrom] = React.useState(toDateInput(f0.from));
  const [to, setTo] = React.useState(toDateInput(f0.to));
  const [project, setProject] = React.useState(f0.project ?? '');
  const [client, setClient] = React.useState(f0.client ?? '');
  const [seriesKey, setSeriesKey] = React.useState(f0.seriesKey ?? '');
  const [tags, setTags] = React.useState((f0.tags ?? []).join(', '));
  const [mode, setMode] = React.useState<'filters' | 'pick'>(f0.meetingIds?.length ? 'pick' : 'filters');
  const [picked, setPicked] = React.useState<Set<string>>(new Set(f0.meetingIds ?? []));
  const [schedule, setSchedule] = React.useState<ScheduleParts>(parseRule(initial?.scheduleRule));
  const [deliverEmail, setDeliverEmail] = React.useState(initial?.deliverEmail ?? false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const templates = useQuery({
    queryKey: ['templates', 'report', 'enabled'],
    queryFn: () => api<{ templates: TemplateSummaryDTO[] }>('/api/templates?type=report&enabled=1'),
  });
  // Derived: the owner's pick, else the default (or first) report template — no effect-driven state sync.
  const templateList = templates.data?.templates ?? [];
  const templateId = pickedTemplateId || (templateList.find((t) => t.isDefault) ?? templateList[0])?.id || '';

  const filters: ReportFilters = React.useMemo(
    () => ({
      from: fromDateInput(from, false),
      to: fromDateInput(to, true),
      project: project.trim() || null,
      client: client.trim() || null,
      seriesKey: seriesKey.trim() || null,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 20),
    }),
    [from, to, project, client, seriesKey, tags],
  );
  const debounced = useDebounced(filters);
  const preview = useQuery({
    queryKey: ['reports', 'preview', JSON.stringify(debounced)],
    queryFn: () => post<ReportPreviewDTO>('/api/reports/preview', { filters: debounced }),
  });
  const meetings = preview.data?.meetings ?? [];
  const withNotes = meetings.filter((m) => m.hasNotes).length;

  function togglePick(id: string) {
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else if (n.size < MAX_MEETINGS) n.add(id);
      return n;
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError('Give the report a name.');
    if (mode === 'pick' && !picked.size) return setError('Choose at least one meeting, or use the filters.');
    const body = {
      name: name.trim(),
      templateId: templateId || null,
      filters: mode === 'pick' ? { meetingIds: [...picked] } : filters,
      scheduleRule: buildRule(schedule),
      deliverEmail,
    };
    setSaving(true);
    try {
      const r = initial ? await patch<{ report: ReportDefinitionDTO }>(`/api/reports/${initial.id}`, body) : await post<{ report: ReportDefinitionDTO }>('/api/reports', body);
      toast(initial ? 'Report settings saved' : 'Report created', 'success');
      onSaved(r.report);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not save the report');
    } finally {
      setSaving(false);
    }
  }

  const rule = buildRule(schedule);

  return (
    <form onSubmit={save} className="flex flex-col gap-6" noValidate>
      {error && (
        <Banner tone="danger" title="Check the report settings">
          {error}
        </Banner>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Report name" htmlFor="rb-name">
          <Input id="rb-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required placeholder="e.g. Weekly client digest" />
        </Field>
        <Field
          label="Report template"
          htmlFor="rb-template"
          hint={
            <Link href="/templates" className="underline underline-offset-2">
              Manage report templates
            </Link>
          }
        >
          {templates.isLoading ? (
            <Skeleton className="h-11 w-full rounded-xl" />
          ) : (
            <Select id="rb-template" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
              {(templates.data?.templates ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {t.isDefault ? ' (default)' : ''}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="label-caps mb-2 px-1">Meetings</legend>
        <div className="flex flex-wrap gap-2" role="group" aria-label="How to choose meetings">
          <Chip selected={mode === 'filters'} onClick={() => setMode('filters')}>
            All matching meetings
          </Chip>
          <Chip selected={mode === 'pick'} onClick={() => setMode('pick')}>
            Choose meetings
          </Chip>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="From date" htmlFor="rb-from">
            <Input id="rb-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="To date" htmlFor="rb-to">
            <Input id="rb-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Field label="Project" htmlFor="rb-project">
            <Input id="rb-project" value={project} onChange={(e) => setProject(e.target.value)} maxLength={80} />
          </Field>
          <Field label="Client" htmlFor="rb-client">
            <Input id="rb-client" value={client} onChange={(e) => setClient(e.target.value)} maxLength={80} />
          </Field>
          <Field label="Series" htmlFor="rb-series" hint="Meetings from the same recurring series.">
            <Input id="rb-series" value={seriesKey} onChange={(e) => setSeriesKey(e.target.value)} maxLength={120} />
          </Field>
          <Field label="Tags" htmlFor="rb-tags" hint="Comma-separated; a meeting must have all of them.">
            <Input id="rb-tags" value={tags} onChange={(e) => setTags(e.target.value)} />
          </Field>
        </div>

        <div className="rounded-[20px] border border-divider bg-surface" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-divider px-4 py-3 text-[13px]">
            <span className="font-medium text-fg">
              {preview.isLoading ? 'Finding meetings…' : `${meetings.length} meeting${meetings.length === 1 ? '' : 's'} match`}
            </span>
            {!preview.isLoading && meetings.length > 0 && (
              <span className="text-fg-2">
                {withNotes} with AI notes{meetings.length - withNotes > 0 ? ` · ${meetings.length - withNotes} skipped (no notes yet)` : ''}
                {mode === 'pick' ? ` · ${picked.size} chosen` : ''}
              </span>
            )}
          </div>
          {preview.isError ? (
            <p className="px-4 py-3 text-[13px] text-danger-fg">Could not load matching meetings.</p>
          ) : meetings.length === 0 && !preview.isLoading ? (
            <p className="px-4 py-3 text-[13px] text-fg-2">No meetings match these filters.</p>
          ) : (
            <ul className="max-h-72 divide-y divide-divider overflow-y-auto scrollbar-thin">
              {meetings.map((m) => (
                <li key={m.id}>
                  {mode === 'pick' ? (
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 text-[14px] hover:bg-surface-2">
                      <input type="checkbox" className="size-4 accent-accent" checked={picked.has(m.id)} onChange={() => togglePick(m.id)} disabled={!m.hasNotes} />
                      <span className="min-w-0 flex-1 truncate text-fg">{m.title}</span>
                      <span className="shrink-0 text-[12px] text-fg-3">{formatDateTime(m.startedAt, { dateStyle: 'medium' })}</span>
                      {!m.hasNotes && <Pill>No notes</Pill>}
                    </label>
                  ) : (
                    <div className="flex min-h-11 items-center gap-3 px-4 py-2 text-[14px]">
                      <span className="min-w-0 flex-1 truncate text-fg">{m.title}</span>
                      <span className="shrink-0 text-[12px] text-fg-3">{formatDateTime(m.startedAt, { dateStyle: 'medium' })}</span>
                      {!m.hasNotes && <Pill>Skipped · no notes</Pill>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-divider px-4 py-2.5 text-[12px] text-fg-3">Up to {MAX_MEETINGS} meetings per report. Reports use official AI notes only — never your private thoughts.</p>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="label-caps mb-2 px-1">Schedule</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Repeat" htmlFor="rb-freq">
            <Select id="rb-freq" value={schedule.freq} onChange={(e) => setSchedule((s) => ({ ...s, freq: e.target.value as ScheduleParts['freq'] }))}>
              <option value="none">Don’t repeat (run manually)</option>
              <option value="daily">Every day</option>
              <option value="weekdays">Every weekday</option>
              <option value="weekly">Every week</option>
              <option value="monthly">Every month</option>
            </Select>
          </Field>
          {schedule.freq === 'weekly' && (
            <Field label="Day" htmlFor="rb-weekday">
              <Select id="rb-weekday" value={schedule.weekday} onChange={(e) => setSchedule((s) => ({ ...s, weekday: e.target.value as ScheduleParts['weekday'] }))}>
                {WEEKDAYS.map((d) => (
                  <option key={d} value={d}>
                    {WEEKDAY_LABEL[d]}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {schedule.freq === 'monthly' && (
            <Field label="Day of month" htmlFor="rb-monthday">
              <Select id="rb-monthday" value={schedule.monthDay} onChange={(e) => setSchedule((s) => ({ ...s, monthDay: Number(e.target.value) }))}>
                {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {schedule.freq !== 'none' && (
            <Field label="Time" htmlFor="rb-time">
              <Input id="rb-time" type="time" value={schedule.time} onChange={(e) => setSchedule((s) => ({ ...s, time: e.target.value }))} />
            </Field>
          )}
        </div>
        <p className="flex items-start gap-2 text-[12.5px] text-fg-2">
          <CalendarClock className="mt-0.5 size-4 shrink-0" aria-hidden />
          {rule
            ? `${humaniseRule(rule)}, in your account time zone. Each run checks your budget first and pauses for your approval if it would go over.`
            : 'Run it whenever you like from the report page.'}
        </p>
      </fieldset>

      <InsetGroup title="Delivery" footer="Private by default — reports are never sent to anyone else.">
        <InsetRow label="In-app notification" description="Always on." control={<Switch checked onChange={() => {}} label="In-app notification (always on)" disabled />} />
        <InsetRow
          label="Also email me"
          description="Sends the finished report to your own account email."
          control={<Switch checked={deliverEmail} onChange={setDeliverEmail} label="Also email me the report" />}
        />
      </InsetGroup>

      <p className="flex items-start gap-2 text-[12.5px] text-fg-2">
        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
        Private report — only you can see it. Reports never rank or score people.
      </p>

      <div className="flex flex-wrap justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" loading={saving}>
          {initial ? 'Save settings' : 'Create report'}
        </Button>
      </div>
    </form>
  );
}
