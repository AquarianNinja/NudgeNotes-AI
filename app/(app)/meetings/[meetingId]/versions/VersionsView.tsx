'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { History, RotateCcw } from 'lucide-react';
import { api, post } from '@/lib/api';
import { Button, Card, CardHeader, ConfirmDialog, EmptyState, Pill, Skeleton, useToast } from '@/components/ui';
import { formatDateTime } from '@/lib/format';

interface Version {
  id: string;
  versionNo: number;
  origin: string;
  engine: string | null;
  label: string | null;
  isDraft: boolean;
  createdAt: number;
  createdBy: string;
}
interface Artifact {
  id: string;
  kind: string;
  title: string | null;
  currentVersionId: string | null;
  publishedVersionId: string | null;
  versions: Version[];
}

const KIND: Record<string, string> = {
  transcript: 'Transcript',
  notes: 'Meeting notes',
  mindnote: 'MindNote',
  infographic: 'Infographic',
  scorecard: 'Scorecard',
  personal_summary: 'Private personal summary',
  report: 'Report',
};

const ORIGIN: Record<string, string> = {
  live: 'Live transcript',
  engine: 'Transcribed',
  edit: 'Edited',
  generate: 'Generated',
  regenerate: 'Regenerated',
  section_regen: 'Section regenerated',
  merge: 'Merged',
  restore: 'Restored',
  redaction: 'Redacted',
  import: 'Imported',
  rename_propagation: 'Speaker change',
  replacement: 'Word replacements applied',
  cleanup: 'Cleaned up',
};

export function VersionsView({ meetingId }: { meetingId: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['meeting', meetingId, 'versions'], queryFn: () => api<{ artifacts: Artifact[] }>(`/api/meetings/${meetingId}/versions`) });
  const [restore, setRestore] = React.useState<{ artifact: Artifact; version: Version } | null>(null);

  async function doRestore() {
    if (!restore) return;
    await post(`/api/meetings/${meetingId}/versions`, { artifactId: restore.artifact.id, versionId: restore.version.id });
    setRestore(null);
    toast(`Restored as a new version`, 'success');
    qc.invalidateQueries({ queryKey: ['meeting', meetingId] });
  }

  if (q.isLoading) return <Skeleton className="h-48 w-full" />;
  if (!q.data?.artifacts.length) return <EmptyState icon={<History className="size-5" />} title="No versions yet" description="Transcripts, notes and MindNotes keep every version here. Nothing is ever overwritten." />;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[13.5px] text-fg-2">Every change creates a new version. Restoring copies an older version forward — history is never rewritten.</p>
      {q.data.artifacts.map((a) => (
        <Card key={a.id}>
          <CardHeader title={KIND[a.kind] ?? a.kind} subtitle={`${a.versions.length} version${a.versions.length === 1 ? '' : 's'}`} />
          <ol className="divide-y divide-divider px-5 pb-3 pt-2">
            {a.versions.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[14px] font-medium">
                    v{v.versionNo} · {v.label ?? ORIGIN[v.origin] ?? v.origin}
                    {v.id === a.currentVersionId && <Pill tone="info">Current</Pill>}
                    {v.id === a.publishedVersionId && <Pill tone="success">Published</Pill>}
                    {v.isDraft && <Pill tone="warning">Draft</Pill>}
                  </div>
                  <div className="mt-0.5 text-[12.5px] text-fg-2">
                    {formatDateTime(v.createdAt)} · by {v.createdBy}
                    {v.engine ? ` · ${v.engine}` : ''}
                  </div>
                </div>
                {v.id !== a.currentVersionId && (
                  <Button size="sm" variant="ghost" icon={<RotateCcw className="size-4" />} onClick={() => setRestore({ artifact: a, version: v })}>
                    Restore
                  </Button>
                )}
              </li>
            ))}
          </ol>
        </Card>
      ))}
      <ConfirmDialog
        open={!!restore}
        onClose={() => setRestore(null)}
        onConfirm={doRestore}
        title={`Restore v${restore?.version.versionNo}?`}
        description="This creates a new current version with the same content. Recipients keep seeing the published version until you publish again."
        confirmLabel="Restore"
      />
    </div>
  );
}
