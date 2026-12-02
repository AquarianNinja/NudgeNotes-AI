'use client';

/**
 * Template editor (X-08; APP01-F039 incl. merged F040/F041/F046/F047/F049/F050). Saving creates a new template
 * version (template versioning); notes keep the version they were generated with, and a running generation keeps
 * the version it started with (APP01-F039.1). Stale saves are refused (409) instead of overwriting.
 */
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, Undo2 } from 'lucide-react';
import { Banner, Button, Card, CardHeader, ConfirmDialog, EmptyState, Field, Input, Pill, Skeleton, Textarea, useToast } from '@/components/ui';
import { api, patch, ApiClientError } from '@/lib/api';
import { LIBRARY_TYPE_LABEL, type TemplateConfig } from '@/components/notes/template-config';
import type { TemplateDetailDTO } from '@/components/notes/types';
import { MindNoteConfigForm, NoteConfigForm, ReportConfigForm, ScorecardConfigForm } from './ConfigForms';
import { TemplatePreview } from './TemplatePreview';
import { VersionHistory } from './VersionHistory';
import { scoped, validateDraft } from './form';

interface Draft {
  name: string;
  description: string;
  folder: string;
  config: TemplateConfig;
}

const fromDetail = (t: TemplateDetailDTO): Draft => ({ name: t.name, description: t.description ?? '', folder: t.folder ?? '', config: t.config });
const same = (a: Draft | null, b: Draft | null) => JSON.stringify(a) === JSON.stringify(b);

export function TemplateEditor({ templateId }: { templateId: string }) {
  const router = useRouter();
  const toast = useToast();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['template', templateId],
    queryFn: () => api<{ template: TemplateDetailDTO }>(`/api/templates/${templateId}`),
    refetchOnWindowFocus: false,
  });
  const detail = q.data?.template ?? null;

  const [original, setOriginal] = React.useState<Draft | null>(null);
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [conflict, setConflict] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [leaveTo, setLeaveTo] = React.useState<string | null>(null);
  const [loadedVersion, setLoadedVersion] = React.useState<string | null | undefined>(undefined);

  const dirty = !!draft && !same(draft, original);

  // Load (or reload after an external change) only when the form has no unsaved edits —
  // derived during render, so no effect cascade.
  if (detail && detail.currentVersionId !== loadedVersion && !dirty) {
    const d = fromDetail(detail);
    setLoadedVersion(detail.currentVersionId);
    setOriginal(d);
    setDraft(d);
  }

  // Unsaved-changes guard for reloads / closing the tab.
  React.useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const errors = React.useMemo(() => (draft ? validateDraft(draft.config, { name: draft.name }) : {}), [draft]);
  const hasErrors = Object.keys(errors).length > 0;
  const shownErrors = submitted ? errors : {};

  async function save(override?: { config: TemplateConfig; label: string }) {
    if (!draft || !detail) return false;
    const body = override ? { ...draft, config: override.config } : draft;
    if (!override) {
      setSubmitted(true);
      if (hasErrors) {
        setSaveError('Fix the highlighted fields before saving.');
        return false;
      }
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await patch<{ template: TemplateDetailDTO }>(`/api/templates/${templateId}`, {
        name: body.name.trim(),
        description: body.description.trim() || null,
        folder: body.folder.trim() || null,
        config: body.config,
        expectedVersionId: detail.currentVersionId,
      });
      const t = res.template;
      qc.setQueryData(['template', templateId], { template: t });
      void qc.invalidateQueries({ queryKey: ['templates'] });
      const d = fromDetail(t);
      setLoadedVersion(t.currentVersionId);
      setOriginal(d);
      setDraft(d);
      setSubmitted(false);
      setConflict(false);
      toast(
        t.versionNo !== detail.versionNo
          ? `${override ? override.label : 'Saved'} as version ${t.versionNo} — past notes are unaffected`
          : 'Saved — settings unchanged, so no new version was needed',
        'success',
      );
      return true;
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) setConflict(true);
      else setSaveError(err instanceof ApiClientError ? err.message : 'Could not save. Please try again.');
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function reload() {
    const r = await q.refetch();
    if (r.data) {
      const d = fromDetail(r.data.template);
      setLoadedVersion(r.data.template.currentVersionId);
      setOriginal(d);
      setDraft(d);
      setConflict(false);
      setSubmitted(false);
      setSaveError(null);
    }
  }

  function leave(href: string) {
    if (dirty) setLeaveTo(href);
    else router.push(href);
  }

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading template">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 rounded-[20px]" />
        <Skeleton className="h-64 rounded-[20px]" />
      </div>
    );
  }
  if (q.isError || !detail) {
    return (
      <EmptyState
        title="Template not found"
        description={q.error instanceof ApiClientError ? q.error.message : 'It may have been deleted.'}
        action={
          <Link href="/templates" className="text-[14px] font-medium text-accent-fg underline">
            Back to templates
          </Link>
        }
      />
    );
  }
  if (!draft) return null;

  const setConfig = (config: TemplateConfig) => setDraft({ ...draft, config });
  const cfgErrors = scoped(shownErrors, 'config');

  return (
    <div className="pb-24">
      <button type="button" onClick={() => leave(`/templates?type=${detail.type}`)} className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-[13px] text-fg-2 hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden /> Templates
      </button>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="label-caps mb-2">{LIBRARY_TYPE_LABEL[detail.type]}</div>
          <h1 className="truncate text-[26px] font-semibold leading-tight tracking-tight text-fg sm:text-[28px]">{draft.name.trim() || 'Untitled template'}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Pill>Version {detail.versionNo}</Pill>
            {detail.isDefault && <Pill tone="success">Default</Pill>}
            {detail.builtinKey && <Pill tone="info">Built-in copy</Pill>}
            {!detail.enabled && <Pill tone="warning">Disabled</Pill>}
            {dirty && <Pill tone="warning">Unsaved changes</Pill>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" icon={<Undo2 className="size-4" aria-hidden />} disabled={!dirty || saving} onClick={() => original && (setDraft(original), setSubmitted(false), setSaveError(null))}>
            Discard changes
          </Button>
          <Button variant="primary" icon={<Save className="size-4" aria-hidden />} loading={saving} disabled={!dirty} onClick={() => void save()}>
            Save new version
          </Button>
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3">
        {conflict && (
          <Banner
            tone="danger"
            title="This template changed elsewhere"
            action={
              <Button size="sm" variant="secondary" onClick={() => void reload()}>
                Reload latest
              </Button>
            }
          >
            Someone (or another tab) saved a newer version. Reload to see it — your unsaved changes in this form will be replaced.
          </Banner>
        )}
        {saveError && (
          <Banner tone="danger" title="Not saved">
            {saveError}
          </Banner>
        )}
        <p className="text-[13px] text-fg-2">
          Saving creates a new version. Notes already generated keep the version they were made with, and a generation that is running keeps the version it started with.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <form
          className="flex min-w-0 flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
          noValidate
        >
          <DetailsPanel draft={draft} onChange={setDraft} errors={shownErrors} />
          {draft.config.kind === 'note' && <NoteConfigForm config={draft.config} onChange={setConfig} errors={cfgErrors} />}
          {draft.config.kind === 'mindnote' && <MindNoteConfigForm config={draft.config} onChange={setConfig} errors={cfgErrors} />}
          {draft.config.kind === 'report' && <ReportConfigForm config={draft.config} onChange={setConfig} errors={cfgErrors} />}
          {draft.config.kind === 'scorecard_section' && <ScorecardConfigForm config={draft.config} onChange={setConfig} errors={cfgErrors} />}
          {submitted && hasErrors && (
            <p className="text-[13px] text-danger-fg" role="alert">
              Some fields need attention — they are highlighted above.
            </p>
          )}
        </form>
        <aside className="flex min-w-0 flex-col gap-6" aria-label="Preview and versions">
          <TemplatePreview templateId={detail.id} versionId={detail.currentVersionId} versionNo={detail.versionNo} dirty={dirty} />
          <VersionHistory
            templateId={detail.id}
            versions={detail.versions}
            currentVersionId={detail.currentVersionId}
            dirty={dirty}
            onRestore={(config, versionNo) => save({ config, label: `Version ${versionNo} restored` })}
          />
        </aside>
      </div>

      {/* Sticky save bar on small screens */}
      {dirty && (
        <div className="fixed inset-x-0 bottom-16 z-40 border-t border-divider bg-surface px-4 py-3 shadow-[var(--shadow-soft)] lg:hidden">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <span className="text-[13px] text-fg-2">Unsaved changes</span>
            <Button variant="primary" size="md" loading={saving} onClick={() => void save()}>
              Save new version
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!leaveTo}
        onClose={() => setLeaveTo(null)}
        tone="danger"
        title="Discard unsaved changes?"
        description="Your edits to this template have not been saved."
        confirmLabel="Discard and leave"
        onConfirm={() => {
          const to = leaveTo;
          setLeaveTo(null);
          if (to) router.push(to);
        }}
      />
    </div>
  );
}

function DetailsPanel({ draft, onChange, errors }: { draft: Draft; onChange: (d: Draft) => void; errors: Record<string, string> }) {
  const id = React.useId();
  return (
    <Card as="section">
      <CardHeader title="Details" subtitle="Name, description and folder (folders organise your library)." />
      <div className="grid gap-4 px-5 pt-4 pb-5 sm:grid-cols-2">
        <Field label="Name" htmlFor={`${id}-name`} error={errors.name}>
          <Input id={`${id}-name`} value={draft.name} maxLength={120} onChange={(e) => onChange({ ...draft, name: e.target.value })} aria-invalid={!!errors.name || undefined} />
        </Field>
        <Field label="Folder (optional)" htmlFor={`${id}-folder`}>
          <Input id={`${id}-folder`} value={draft.folder} maxLength={60} placeholder="e.g. Client work" onChange={(e) => onChange({ ...draft, folder: e.target.value })} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description (optional)" htmlFor={`${id}-desc`}>
            <Textarea id={`${id}-desc`} rows={2} maxLength={400} value={draft.description} onChange={(e) => onChange({ ...draft, description: e.target.value })} />
          </Field>
        </div>
      </div>
    </Card>
  );
}
