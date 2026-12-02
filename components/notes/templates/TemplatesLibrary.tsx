'use client';

/**
 * Template and Prompt Library list (X-08; APP01-F039): create, edit, duplicate, rename, organise (folders),
 * enable, disable, delete, and the global default per type (APP01-F022). A new default applies to NEW
 * meetings only, and editing or deleting a template never changes past notes (APP01-F039.1).
 * Templates are personal in R1 (OQ-23).
 */
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, FolderInput, MoreHorizontal, Pencil, Plus, Star, Trash2, Type, LayoutTemplate } from 'lucide-react';
import {
  Banner,
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  Menu,
  PageHeader,
  Pill,
  SegmentedTabs,
  Select,
  Skeleton,
  Switch,
  useToast,
} from '@/components/ui';
import { api, del, patch, post, ApiClientError } from '@/lib/api';
import { formatRelative } from '@/lib/format';
import { LIBRARY_TYPES, LIBRARY_TYPE_LABEL, type LibraryType } from '@/components/notes/template-config';
import type { TemplateDetailDTO, TemplateSummaryDTO } from '@/components/notes/types';

const TYPE_SINGULAR: Record<LibraryType, string> = {
  note: 'Note template',
  mindnote: 'MindNote template',
  report: 'Report template',
  scorecard_section: 'Checklist scorecard',
};

const TYPE_HINT: Record<LibraryType, string> = {
  note: 'Each note template bundles AI instructions, sections, level of detail, writing style, output format, structured extraction, clean-up mode and tone.',
  mindnote: 'MindNote templates decide how the mind map is organised, how deep it goes and which nodes it shows.',
  report: 'Report templates shape multi-meeting and recurring reports. Reports always cite their meetings.',
  scorecard_section: 'Checklist scorecards grade how well a meeting covered its topics — never people.',
};

/** Types that have a global default (scorecards are chosen per run). */
const HAS_DEFAULT: Record<LibraryType, boolean> = { note: true, mindnote: true, report: true, scorecard_section: false };

type Action =
  | { kind: 'rename'; t: TemplateSummaryDTO }
  | { kind: 'folder'; t: TemplateSummaryDTO }
  | { kind: 'default'; t: TemplateSummaryDTO }
  | { kind: 'delete'; t: TemplateSummaryDTO }
  | { kind: 'new' }
  | null;

export function TemplatesLibrary({ initialType = 'note' }: { initialType?: LibraryType }) {
  const router = useRouter();
  const toast = useToast();
  const qc = useQueryClient();
  const [type, setType] = React.useState<LibraryType>(initialType);
  const [action, setAction] = React.useState<Action>(null);
  const [busy, setBusy] = React.useState(false);

  const q = useQuery({
    queryKey: ['templates', type],
    queryFn: () => api<{ templates: TemplateSummaryDTO[] }>(`/api/templates?type=${type}`),
  });
  const templates = React.useMemo(() => q.data?.templates ?? [], [q.data]);

  const groups = React.useMemo(() => {
    const map = new Map<string, TemplateSummaryDTO[]>();
    for (const t of templates) {
      const key = t.folder?.trim() || '';
      map.set(key, [...(map.get(key) ?? []), t]);
    }
    return [...map.entries()].sort(([a], [b]) => (a === '' ? -1 : b === '' ? 1 : a.localeCompare(b)));
  }, [templates]);
  const folders = React.useMemo(() => [...new Set(templates.map((t) => t.folder?.trim()).filter((f): f is string => !!f))].sort(), [templates]);

  function changeType(next: LibraryType) {
    setType(next);
    router.replace(`/templates?type=${next}`, { scroll: false });
  }

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try {
      await fn();
      toast(ok, 'success');
      setAction(null);
      await qc.invalidateQueries({ queryKey: ['templates'] });
      return true;
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.', 'danger');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function toggle(t: TemplateSummaryDTO, enabled: boolean) {
    // Disabling the current default is refused by the server with an explanation (shown as a toast).
    await run(() => patch(`/api/templates/${t.id}`, { enabled }), enabled ? `${t.name} enabled` : `${t.name} disabled`);
  }

  async function duplicate(t: TemplateSummaryDTO) {
    setBusy(true);
    try {
      const res = await post<{ template: TemplateDetailDTO }>(`/api/templates/${t.id}/duplicate`, {});
      toast(`Duplicated as “${res.template.name}”`, 'success');
      await qc.invalidateQueries({ queryKey: ['templates'] });
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not duplicate', 'danger');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Templates"
        subtitle="One library for note templates, MindNote templates, report templates and checklist scorecards. Every change is saved as a new version — notes you already have keep the version they were made with."
        actions={
          <Button variant="primary" icon={<Plus className="size-4" aria-hidden />} onClick={() => setAction({ kind: 'new' })}>
            New template
          </Button>
        }
      />

      <SegmentedTabs<LibraryType>
        ariaLabel="Template types"
        value={type}
        onChange={changeType}
        tabs={LIBRARY_TYPES.map((t) => ({ value: t, label: LIBRARY_TYPE_LABEL[t], count: t === type && q.data ? templates.length : undefined }))}
      />

      <div role="tabpanel" aria-label={LIBRARY_TYPE_LABEL[type]} className="mt-5 flex flex-col gap-6">
        <p className="max-w-3xl text-[13.5px] text-fg-2">{TYPE_HINT[type]}</p>

        {q.isError && (
          <Banner tone="danger" title="Could not load templates" action={<Button size="sm" onClick={() => void q.refetch()}>Retry</Button>}>
            {q.error instanceof ApiClientError ? q.error.message : 'Please try again.'}
          </Banner>
        )}

        {q.isLoading && (
          <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading templates">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 rounded-[20px]" />
            ))}
          </div>
        )}

        {q.data && !templates.length && (
          <EmptyState
            icon={<LayoutTemplate className="size-5" aria-hidden />}
            title={`No ${LIBRARY_TYPE_LABEL[type].toLowerCase()} yet`}
            description="Create one from scratch, or duplicate a built-in one from another type."
            action={
              <Button variant="primary" icon={<Plus className="size-4" aria-hidden />} onClick={() => setAction({ kind: 'new' })}>
                New {TYPE_SINGULAR[type].toLowerCase()}
              </Button>
            }
          />
        )}

        {groups.map(([folder, items]) => (
          <section key={folder || '__none'} aria-labelledby={`folder-${folder || 'none'}`} className="flex flex-col gap-2">
            <h2 id={`folder-${folder || 'none'}`} className="label-caps px-1">
              {folder || 'Not in a folder'} <span className="font-normal normal-case tracking-normal text-fg-3">· {items.length}</span>
            </h2>
            <ul className="divide-y divide-divider overflow-hidden rounded-[20px] border border-divider bg-surface">
              {items.map((t) => (
                <TemplateRow
                  key={t.id}
                  t={t}
                  busy={busy}
                  onToggle={(v) => void toggle(t, v)}
                  onDuplicate={() => void duplicate(t)}
                  onAction={setAction}
                  onEdit={() => router.push(`/templates/${t.id}`)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <NewTemplateDialog
        key={action?.kind === 'new' ? `new-${type}` : 'new-closed'}
        open={action?.kind === 'new'}
        defaultType={type}
        onClose={() => setAction(null)}
        onCreated={(t) => {
          void qc.invalidateQueries({ queryKey: ['templates'] });
          router.push(`/templates/${t.id}`);
        }}
      />

      <TextDialog
        key={action?.kind === 'rename' ? `rename-${action.t.id}` : 'rename-closed'}
        open={action?.kind === 'rename'}
        title="Rename template"
        label="Name"
        initial={action?.kind === 'rename' ? action.t.name : ''}
        maxLength={120}
        required
        submitLabel="Rename"
        busy={busy}
        onClose={() => setAction(null)}
        onSubmit={(name) => action?.kind === 'rename' && void run(() => patch(`/api/templates/${action.t.id}`, { name }), 'Renamed')}
      />

      <TextDialog
        key={action?.kind === 'folder' ? `folder-${action.t.id}` : 'folder-closed'}
        open={action?.kind === 'folder'}
        title="Move to folder"
        description="Folders keep your library organised. Leave empty to remove it from its folder."
        label="Folder"
        initial={action?.kind === 'folder' ? (action.t.folder ?? '') : ''}
        maxLength={60}
        suggestions={folders}
        submitLabel="Move"
        busy={busy}
        onClose={() => setAction(null)}
        onSubmit={(folder) => action?.kind === 'folder' && void run(() => patch(`/api/templates/${action.t.id}`, { folder: folder || null }), folder ? `Moved to ${folder}` : 'Removed from folder')}
      />

      <ConfirmDialog
        open={action?.kind === 'default'}
        onClose={() => setAction(null)}
        loading={busy}
        title={action?.kind === 'default' ? `Make “${action.t.name}” the default?` : 'Make default?'}
        description="The new default applies to meetings you record or import from now on. Meetings that already exist keep the template they started with, and their notes are not changed."
        confirmLabel="Make default"
        onConfirm={() =>
          action?.kind === 'default' &&
          void run(() => api('/api/templates/default', { method: 'PUT', json: { type: action.t.type, templateId: action.t.id } }), `${action.t.name} is now the default`)
        }
      />

      <ConfirmDialog
        open={action?.kind === 'delete'}
        onClose={() => setAction(null)}
        loading={busy}
        tone="danger"
        title={action?.kind === 'delete' ? `Delete “${action.t.name}”?` : 'Delete template?'}
        description="It disappears from your library and template pickers. Past notes keep the version they were made with — nothing already generated changes."
        confirmLabel="Delete"
        onConfirm={() => action?.kind === 'delete' && void run(() => del(`/api/templates/${action.t.id}`), 'Template deleted')}
      />
    </div>
  );
}

function TemplateRow({
  t,
  busy,
  onToggle,
  onDuplicate,
  onAction,
  onEdit,
}: {
  t: TemplateSummaryDTO;
  busy: boolean;
  onToggle: (v: boolean) => void;
  onDuplicate: () => void;
  onAction: (a: Action) => void;
  onEdit: () => void;
}) {
  return (
    <li className="flex items-center gap-3 px-4 py-3.5 sm:gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/templates/${t.id}`} className="truncate text-[15px] font-semibold text-fg hover:underline">
            {t.name}
          </Link>
          <Pill>v{t.versionNo}</Pill>
          {t.isDefault && (
            <Pill tone="success" icon={<Star className="size-3" aria-hidden />}>
              Default
            </Pill>
          )}
          {t.builtinKey && <Pill tone="info">Built-in</Pill>}
          {!t.enabled && <Pill tone="warning">Disabled</Pill>}
        </div>
        {t.description && <p className="mt-0.5 line-clamp-2 text-[13px] text-fg-2">{t.description}</p>}
        <p className="mt-0.5 text-[12px] text-fg-3">Updated {formatRelative(t.updatedAt)}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Switch checked={t.enabled} disabled={busy} onChange={onToggle} label={t.enabled ? `Disable ${t.name}` : `Enable ${t.name}`} />
        <Menu
          trigger={(p) => (
            <IconButton label={`More actions for ${t.name}`} {...p}>
              <MoreHorizontal className="size-4" aria-hidden />
            </IconButton>
          )}
          items={[
            { label: 'Edit', icon: <Pencil className="size-4" aria-hidden />, onSelect: onEdit },
            { label: 'Duplicate', icon: <Copy className="size-4" aria-hidden />, onSelect: onDuplicate },
            { label: 'Rename', icon: <Type className="size-4" aria-hidden />, onSelect: () => onAction({ kind: 'rename', t }) },
            { label: 'Move to folder', icon: <FolderInput className="size-4" aria-hidden />, onSelect: () => onAction({ kind: 'folder', t }) },
            ...(HAS_DEFAULT[t.type]
              ? [{ label: 'Make default', icon: <Star className="size-4" aria-hidden />, disabled: t.isDefault || !t.enabled, onSelect: () => onAction({ kind: 'default', t }) }]
              : []),
            'separator' as const,
            { label: 'Delete', icon: <Trash2 className="size-4" aria-hidden />, danger: true, onSelect: () => onAction({ kind: 'delete', t }) },
          ]}
        />
      </div>
    </li>
  );
}

function TextDialog({
  open,
  title,
  description,
  label,
  initial,
  maxLength,
  required,
  suggestions,
  submitLabel,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  title: string;
  description?: string;
  label: string;
  initial: string;
  maxLength: number;
  required?: boolean;
  suggestions?: string[];
  submitLabel: string;
  busy: boolean;
  onClose: () => void;
  onSubmit: (value: string) => void;
}) {
  // Parent remounts this dialog (key) each time it opens, so state starts from `initial`.
  const [value, setValue] = React.useState(initial);
  const id = React.useId();
  const listId = React.useId();
  const invalid = required && !value.trim();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={`${id}-form`} loading={busy} disabled={invalid}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <form
        id={`${id}-form`}
        onSubmit={(e) => {
          e.preventDefault();
          if (!invalid) onSubmit(value.trim());
        }}
      >
        <Field label={label} htmlFor={id} error={invalid ? `${label} is required` : undefined}>
          <Input id={id} value={value} maxLength={maxLength} onChange={(e) => setValue(e.target.value)} list={suggestions?.length ? listId : undefined} autoFocus />
        </Field>
        {!!suggestions?.length && (
          <datalist id={listId}>
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        )}
      </form>
    </Dialog>
  );
}

function NewTemplateDialog({ open, defaultType, onClose, onCreated }: { open: boolean; defaultType: LibraryType; onClose: () => void; onCreated: (t: TemplateDetailDTO) => void }) {
  const toast = useToast();
  const [type, setType] = React.useState<LibraryType>(defaultType);
  const [name, setName] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const typeId = React.useId();
  const nameId = React.useId();

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    setBusy(true);
    try {
      const res = await post<{ template: TemplateDetailDTO }>('/api/templates', { type, name: name.trim() });
      toast('Template created', 'success');
      onCreated(res.template);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not create the template');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New template"
      description="Starts from a simple structure you can edit next."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="new-template-form" loading={busy}>
            Create and edit
          </Button>
        </>
      }
    >
      <form id="new-template-form" className="flex flex-col gap-4" onSubmit={create}>
        <Field label="Type" htmlFor={typeId}>
          <Select id={typeId} value={type} onChange={(e) => setType(e.target.value as LibraryType)}>
            {LIBRARY_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_SINGULAR[t]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Name" htmlFor={nameId} error={error ?? undefined}>
          <Input id={nameId} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="e.g. Weekly team sync" autoFocus />
        </Field>
        <p className="text-[12.5px] text-fg-2">{TYPE_HINT[type]}</p>
      </form>
    </Dialog>
  );
}
