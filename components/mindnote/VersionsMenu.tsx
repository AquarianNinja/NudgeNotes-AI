'use client';

/**
 * MindNote versions (APP07-F043 non-destructive editing): list, use a pending regenerated version, restore
 * an earlier one (as a new version) and publish one for read-only sharing. Private by default.
 */
import * as React from 'react';
import { History } from 'lucide-react';
import { Button, Dialog, Pill } from '@/components/ui';
import { post } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { MindNoteViewDTO } from './types';

type Run = <T>(key: string, fn: () => Promise<T>, ok?: string) => Promise<T | undefined>;

const ORIGIN: Record<string, string> = {
  generate: 'Generated',
  regenerate: 'Regenerated',
  edit: 'Edited by you',
  restore: 'Restored',
  merge: 'Merged',
  section_regen: 'Regenerated part',
};

export function VersionsMenu({ meetingId, view, run, busy, open, onOpenChange }: { meetingId: string; view: MindNoteViewDTO; run: Run; busy: string | null; open: boolean; onOpenChange: (v: boolean) => void }) {
  const mn = view.mindnote;
  if (!mn) return null;
  const base = `/api/meetings/${meetingId}/mindnote`;
  return (
    <>
      <Button size="sm" variant="secondary" icon={<History className="size-4" aria-hidden />} onClick={() => onOpenChange(true)}>
        Versions
      </Button>
      <Dialog open={open} onClose={() => onOpenChange(false)} size="lg" title="MindNote versions" description="Private by default — only the published version can be shared, read-only. Edits and regenerations never overwrite earlier versions.">
        <ul className="divide-y divide-divider">
          {mn.versions.map((v) => {
            const isPending = mn.pending?.id === v.id;
            return (
              <li key={v.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-fg">v{v.versionNo}</span>
                    <span className="text-[13px] text-fg-2">{v.label ?? ORIGIN[v.origin] ?? v.origin}</span>
                    {v.isCurrent && <Pill tone="info">Current</Pill>}
                    {v.isPublished && <Pill tone="success">Published</Pill>}
                    {isPending && <Pill tone="warning">Regenerated, not applied</Pill>}
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-fg-3">
                    {formatDateTime(v.createdAt)}
                    {v.templateName ? ` · ${v.templateName}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {isPending && (
                    <Button size="sm" variant="primary" loading={busy === `use-${v.id}`} onClick={() => run(`use-${v.id}`, () => post(`${base}/versions/${v.id}/use`, { expectedCurrentVersionId: mn.current.meta.id }), 'Switched to the regenerated version')}>
                      Use this version
                    </Button>
                  )}
                  {!v.isCurrent && !isPending && (
                    <Button size="sm" variant="secondary" loading={busy === `restore-${v.id}`} onClick={() => run(`restore-${v.id}`, () => post(`${base}/versions/${v.id}/restore`), `Restored v${v.versionNo} as a new version`)}>
                      Restore
                    </Button>
                  )}
                  {!v.isPublished && (
                    <Button size="sm" variant="ghost" loading={busy === `publish-${v.id}`} onClick={() => run(`publish-${v.id}`, () => post(`${base}/publish`, { versionId: v.id }), `v${v.versionNo} published for read-only sharing`)}>
                      Publish
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Dialog>
    </>
  );
}
