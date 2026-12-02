'use client';

/**
 * Preview before generation (APP01-F039): the structure and settings a template will produce, rendered from
 * the saved version. Free — no AI call. The per-meeting cost estimate is shown where notes are generated.
 */
import { useQuery } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import { Banner, Card, CardHeader, Skeleton } from '@/components/ui';
import { api, ApiClientError } from '@/lib/api';
import { NotesMarkdown } from '@/components/notes/NotesMarkdown';
import type { TemplatePreviewDTO } from '@/components/notes/types';

export function TemplatePreview({ templateId, versionId, versionNo, dirty }: { templateId: string; versionId: string | null; versionNo: number; dirty: boolean }) {
  const q = useQuery({
    queryKey: ['template-preview', templateId, versionId],
    queryFn: () => api<TemplatePreviewDTO>(`/api/templates/${templateId}/preview${versionId ? `?versionId=${encodeURIComponent(versionId)}` : ''}`),
    enabled: !!versionId,
  });
  return (
    <Card as="section" aria-labelledby="template-preview-title">
      <CardHeader
        title={
          <span id="template-preview-title" className="inline-flex items-center gap-2">
            <Eye className="size-4 text-fg-2" aria-hidden /> Preview
          </span>
        }
        subtitle={`What version ${versionNo} produces. No AI is used for this preview.`}
      />
      <div className="flex flex-col gap-4 px-5 pt-4 pb-5">
        {dirty && <Banner tone="info">The preview shows the saved version. Save your changes to update it.</Banner>}
        {q.isLoading && (
          <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading preview">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}
        {q.isError && <Banner tone="danger">{q.error instanceof ApiClientError ? q.error.message : 'Could not load the preview.'}</Banner>}
        {q.data && (
          <>
            {!!q.data.settings.length && (
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[13px]">
                {q.data.settings.map((s) => (
                  <div key={s.label} className="contents">
                    <dt className="text-fg-2">{s.label}</dt>
                    <dd className="text-fg">{s.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div>
              <div className="label-caps mb-2">Outline</div>
              <ol className="flex flex-col gap-1.5 text-[13.5px]">
                {q.data.outline.map((o, i) => (
                  <li key={`${o.key}-${i}`} className="flex flex-col">
                    <span className="font-medium text-fg">
                      {i + 1}. {o.title}
                    </span>
                    <span className="text-[12.5px] text-fg-2">{o.kind}</span>
                    {o.prompt && <span className="text-[12.5px] text-fg-3">“{o.prompt}”</span>}
                    {!!o.checklist.length && <span className="text-[12.5px] text-fg-3">{o.checklist.length} checklist items</span>}
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <div className="label-caps mb-2">Example layout</div>
              <div className="rounded-2xl border border-dashed border-divider-strong bg-surface-2 px-4 py-3">
                <NotesMarkdown markdown={q.data.skeletonMarkdown} className="text-[13.5px]" />
              </div>
              <p className="mt-2 text-[12px] text-fg-2">Every item links to the transcript moment it comes from. Anything the meeting did not establish is marked as not established.</p>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
