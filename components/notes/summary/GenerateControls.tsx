'use client';

/**
 * Template picker + cost estimate + generate / regenerate (APP01-F022 global default with per-meeting override;
 * APP01-F039 preview before generation, several formats from one transcript without re-transcription;
 * APP01-F039.1 switching template shows a cost estimate and creates a new version).
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, RefreshCw, Sparkles } from 'lucide-react';
import { Button, Dialog, Field, Pill, Select, Skeleton, useToast } from '@/components/ui';
import { api, post, ApiClientError } from '@/lib/api';
import { NotesMarkdown } from '@/components/notes/NotesMarkdown';
import { EstimateLine, useEstimate } from '@/components/notes/AiStatus';
import type { NotesViewDTO, TemplatePreviewDTO, TemplateSummaryDTO } from '@/components/notes/types';
import { ConfirmGenerateDialog } from './ConfirmGenerateDialog';

export function GenerateControls({ view, onChanged, disabledReason }: { view: NotesViewDTO; onChanged: () => void; disabledReason: string | null }) {
  const toast = useToast();
  const meetingId = view.meeting.id;
  const templates = useQuery({
    queryKey: ['templates', 'note', 'enabled'],
    queryFn: () => api<{ templates: TemplateSummaryDTO[] }>('/api/templates?type=note&enabled=1'),
    staleTime: 60_000,
  });
  const applied = view.template;
  // Local choice until the server confirms it; otherwise follow the template that applies.
  const [choice, setSelected] = React.useState<string | null>(null);
  const selected = choice ?? applied?.id ?? '';
  const [saving, setSaving] = React.useState(false);
  const [confirm, setConfirm] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [preview, setPreview] = React.useState(false);

  const list = templates.data?.templates ?? [];
  const selectedName = list.find((t) => t.id === selected)?.name ?? applied?.name ?? 'the selected template';
  const currentTemplateId = view.notes?.current.content.templateId ?? null;
  const hasNotes = !!view.notes;
  const switching = hasNotes && !!selected && selected !== currentTemplateId;
  const est = useEstimate(['notes', meetingId, selected, ''], !disabledReason && selected ? `/api/meetings/${meetingId}/notes/estimate?templateId=${encodeURIComponent(selected)}` : null);

  async function changeTemplate(id: string) {
    setSelected(id);
    setSaving(true);
    try {
      await api(`/api/meetings/${meetingId}/notes/template`, { method: 'PUT', json: { templateId: id || null } });
      onChanged();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not change the template', 'danger');
    } finally {
      setSaving(false);
    }
  }

  async function generate() {
    setBusy(true);
    try {
      await post(`/api/meetings/${meetingId}/notes/generate`, { templateId: selected || null });
      toast(hasNotes ? 'Generating a new version…' : 'Generating notes…', 'success');
      setConfirm(false);
      onChanged();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not start generation', 'danger');
    } finally {
      setBusy(false);
    }
  }

  const label = !hasNotes ? 'Generate notes' : switching ? `Generate with ${selectedName}` : 'Regenerate';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <Field
            label={
              <span className="inline-flex items-center gap-2">
                Template
                {applied && <Pill tone={applied.isMeetingOverride ? 'info' : 'neutral'}>{applied.isMeetingOverride ? 'Chosen for this meeting' : 'Your default'}</Pill>}
              </span>
            }
            htmlFor="notes-template"
            hint="Changing the template creates a new version; your current notes are kept."
          >
            {templates.isLoading ? (
              <Skeleton className="h-11 w-full rounded-xl" />
            ) : (
              <Select id="notes-template" value={selected} disabled={saving || !list.length} onChange={(e) => void changeTemplate(e.target.value)}>
                {!list.some((t) => t.id === selected) && selected && <option value={selected}>{applied?.name ?? 'Current template'}</option>}
                {list.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                    {t.isDefault ? ' (default)' : ''}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<Eye className="size-4" aria-hidden />} onClick={() => setPreview(true)} disabled={!selected}>
            Preview
          </Button>
          <Button
            variant="primary"
            icon={hasNotes && !switching ? <RefreshCw className="size-4" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
            onClick={() => setConfirm(true)}
            disabled={!!disabledReason || !selected}
            title={disabledReason ?? undefined}
          >
            {label}
          </Button>
        </div>
      </div>
      {!disabledReason && <EstimateLine estimate={est.data} loading={est.isLoading && !!selected} />}
      {disabledReason && <p className="text-[13px] text-fg-2">{disabledReason}</p>}

      <ConfirmGenerateDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        meetingId={meetingId}
        templateId={selected}
        title={label}
        description={
          switching
            ? `Uses “${selectedName}” on the same transcript (no re-transcription). This creates a new version; your current notes are kept.`
            : hasNotes
              ? 'Creates a new version. If you edited these notes, your edited version stays current and you can compare and merge.'
              : `Writes AI notes from the transcript with “${selectedName}”.`
        }
        confirmLabel={hasNotes ? 'Generate new version' : 'Generate'}
        onConfirm={() => void generate()}
        busy={busy}
      />
      <TemplatePreviewDialog open={preview} onClose={() => setPreview(false)} templateId={selected} meetingId={meetingId} />
    </div>
  );
}

/** APP01-F039 preview before generation: structure and settings, no AI call. */
function TemplatePreviewDialog({ open, onClose, templateId, meetingId }: { open: boolean; onClose: () => void; templateId: string; meetingId: string }) {
  const q = useQuery({
    queryKey: ['template-preview', templateId, meetingId],
    queryFn: () => api<TemplatePreviewDTO>(`/api/templates/${templateId}/preview?meetingId=${encodeURIComponent(meetingId)}`),
    enabled: open && !!templateId,
  });
  const p = q.data;
  return (
    <Dialog open={open} onClose={onClose} size="lg" title={p ? `Preview: ${p.name}` : 'Template preview'} description="What this template will produce. Nothing is generated or charged by previewing.">
      {q.isLoading && <Skeleton className="h-40 w-full rounded-2xl" />}
      {q.isError && <p className="text-[13px] text-danger-fg">The preview could not be loaded.</p>}
      {p && (
        <div className="flex flex-col gap-5">
          <EstimateLine estimate={p.estimate} />
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            {p.settings.map((s) => (
              <div key={s.label} className="flex justify-between gap-3 border-b border-divider py-1.5 text-[13px]">
                <dt className="text-fg-2">{s.label}</dt>
                <dd className="text-right font-medium text-fg">{s.value}</dd>
              </div>
            ))}
          </dl>
          <div>
            <div className="label-caps mb-2">Sections</div>
            <ol className="flex flex-col gap-2">
              {p.outline.map((o) => (
                <li key={o.key} className="rounded-xl border border-divider px-3 py-2">
                  <div className="text-[14px] font-medium text-fg">{o.title}</div>
                  <div className="text-[12.5px] text-fg-2">{o.kind}</div>
                  {o.prompt && <p className="mt-1 text-[12.5px] text-fg-2">{o.prompt}</p>}
                  {o.checklist.length > 0 && (
                    <ul className="mt-1 list-disc pl-5 text-[12.5px] text-fg-2">
                      {o.checklist.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          </div>
          <div>
            <div className="label-caps mb-2">Skeleton</div>
            <div className="rounded-2xl border border-dashed border-divider-strong p-4">
              <NotesMarkdown markdown={p.skeletonMarkdown} />
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}
