'use client';

/**
 * Template versioning (APP01-F039 / F039.1): every saved change is an immutable version. Earlier versions are
 * read-only; "Restore these settings" saves them again as a NEW version. Notes always keep the version they
 * were generated with, so nothing already generated changes.
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { Banner, Button, Card, CardHeader, ConfirmDialog, Pill, Skeleton } from '@/components/ui';
import { api, ApiClientError } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { DETAIL_LABEL, STYLE_LABEL, TONE_LABEL, SECTION_KIND_LABEL, type TemplateConfig } from '@/components/notes/template-config';
import type { TemplateVersionDTO } from '@/components/notes/types';

interface VersionConfigDTO {
  versionId: string;
  versionNo: number;
  createdAt: number;
  config: TemplateConfig;
}

export function VersionHistory({
  templateId,
  versions,
  currentVersionId,
  dirty,
  onRestore,
}: {
  templateId: string;
  versions: TemplateVersionDTO[];
  currentVersionId: string | null;
  dirty: boolean;
  onRestore: (config: TemplateConfig, versionNo: number) => Promise<boolean>;
}) {
  const [selected, setSelected] = React.useState<string | null>(null);
  const [confirm, setConfirm] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const q = useQuery({
    queryKey: ['template-version', templateId, selected],
    queryFn: () => api<VersionConfigDTO>(`/api/templates/${templateId}/versions/${selected}`),
    enabled: !!selected && selected !== currentVersionId,
  });

  return (
    <Card as="section" aria-labelledby="template-versions-title">
      <CardHeader
        title={
          <span id="template-versions-title" className="inline-flex items-center gap-2">
            <History className="size-4 text-fg-2" aria-hidden /> Versions
          </span>
        }
        subtitle="Notes keep the version they were made with."
      />
      <div className="flex flex-col gap-3 px-5 pt-4 pb-5">
        <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto scrollbar-thin" aria-label="Template versions">
          {versions.map((v) => {
            const isCurrent = v.id === currentVersionId;
            const isSelected = v.id === selected;
            return (
              <li key={v.id}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelected(isSelected ? null : v.id)}
                  className={cn(
                    'flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors',
                    isSelected ? 'bg-surface-2' : 'hover:bg-surface-2',
                  )}
                >
                  <span className="font-medium text-fg">Version {v.versionNo}</span>
                  <span className="flex items-center gap-2 text-[12px] text-fg-2">
                    {formatDateTime(v.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}
                    {isCurrent && <Pill tone="success">Current</Pill>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {selected && selected === currentVersionId && <p className="text-[13px] text-fg-2">This is the current version — the form shows its settings.</p>}
        {selected && selected !== currentVersionId && (
          <div className="rounded-2xl border border-divider bg-surface-2 p-3" aria-live="polite">
            {q.isLoading && <Skeleton className="h-16 w-full" />}
            {q.isError && <Banner tone="danger">{q.error instanceof ApiClientError ? q.error.message : 'Could not load that version.'}</Banner>}
            {q.data && (
              <>
                <div className="mb-2 text-[13px] font-semibold text-fg">Version {q.data.versionNo} settings (read-only)</div>
                <ConfigSummary config={q.data.config} />
                <Button className="mt-3" size="sm" variant="secondary" onClick={() => setConfirm(true)}>
                  Restore these settings
                </Button>
              </>
            )}
          </div>
        )}
      </div>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        loading={busy}
        title={q.data ? `Restore version ${q.data.versionNo}?` : 'Restore version?'}
        description={`Its settings are saved as a new version.${dirty ? ' Your unsaved changes in the form will be replaced.' : ''} Past notes are unaffected.`}
        confirmLabel="Restore"
        onConfirm={async () => {
          if (!q.data) return;
          setBusy(true);
          const ok = await onRestore(q.data.config, q.data.versionNo);
          setBusy(false);
          setConfirm(false);
          if (ok) setSelected(null);
        }}
      />
    </Card>
  );
}

function ConfigSummary({ config }: { config: TemplateConfig }) {
  const rows: [string, string][] = [];
  if (config.kind === 'note') {
    rows.push(['Detail', DETAIL_LABEL[config.detail]], ['Style', STYLE_LABEL[config.style]], ['Tone', TONE_LABEL[config.tone]]);
  } else if (config.kind === 'report') {
    rows.push(['Detail', DETAIL_LABEL[config.detail]], ['Tone', TONE_LABEL[config.tone]]);
  } else if (config.kind === 'mindnote') {
    rows.push(['Focus', config.focus], ['Depth', String(config.depth)], ['Layout', config.defaultLayout], ['Theme', config.theme]);
  }
  const instructions = config.kind === 'scorecard_section' ? config.description : config.instructions;
  return (
    <div className="flex flex-col gap-2 text-[13px]">
      {!!rows.length && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-fg-2">{k}</dt>
              <dd className="text-fg">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {instructions && <p className="line-clamp-4 text-fg-2">“{instructions}”</p>}
      {(config.kind === 'note' || config.kind === 'report') && (
        <ol className="list-decimal pl-5 text-fg">
          {config.sections.map((s, i) => (
            <li key={`${s.key}-${i}`}>
              {s.title} <span className="text-fg-3">· {SECTION_KIND_LABEL[s.kind]}</span>
            </li>
          ))}
        </ol>
      )}
      {config.kind === 'scorecard_section' && (
        <ol className="list-decimal pl-5 text-fg">
          {config.items.map((i) => (
            <li key={i.key}>{i.label}</li>
          ))}
        </ol>
      )}
    </div>
  );
}
