'use client';

/**
 * Generate / regenerate a MindNote (UF-01) with a MindNote template (X-08) and cost transparency: the
 * estimate is shown before anything is charged and the owner confirms explicitly (APP07-F022).
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { Button, Dialog, Field, Select } from '@/components/ui';
import { api, post } from '@/lib/api';
import { EstimateLine, useEstimate } from '@/components/notes/AiStatus';
import type { TemplateSummaryDTO } from '@/components/notes/types';
import type { MindNoteViewDTO } from './types';

type Run = <T>(key: string, fn: () => Promise<T>, ok?: string) => Promise<T | undefined>;

function useTemplates() {
  return useQuery({ queryKey: ['templates', 'mindnote'], queryFn: () => api<{ templates: TemplateSummaryDTO[] }>('/api/templates?type=mindnote&enabled=1'), staleTime: 60_000 });
}

export function GenerateControls({ meetingId, view, run, busy, onDone, regenerate }: { meetingId: string; view: MindNoteViewDTO; run: Run; busy: string | null; onDone?: () => void; regenerate?: boolean }) {
  const templates = useTemplates();
  const [picked, setTemplateId] = React.useState<string>('');
  // Derived: the owner's pick, else the template that applies (no effect-driven state sync).
  const templateId = picked || view.template?.id || '';
  const estimate = useEstimate(['mindnote', meetingId, templateId], view.ai.available && templateId ? `/api/meetings/${meetingId}/mindnote/estimate?templateId=${encodeURIComponent(templateId)}` : null);
  const [confirm, setConfirm] = React.useState(false);
  const id = React.useId();
  const est = estimate.data;
  const blocked = !view.ai.available || !templateId || (est && est.available && est.blocked) || (est && !est.available);

  return (
    <div className="flex flex-col gap-4">
      <Field label="MindNote template" htmlFor={id} hint="Templates live in your Template Library.">
        <Select id={id} value={templateId} onChange={(e) => setTemplateId(e.target.value)} disabled={templates.isLoading}>
          {(templates.data?.templates ?? []).map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
              {t.isDefault ? ' (default)' : ''}
            </option>
          ))}
        </Select>
      </Field>
      <EstimateLine estimate={est} loading={estimate.isLoading && !!templateId && view.ai.available} />
      <div>
        <Button variant="primary" size="lg" icon={<Sparkles className="size-4" aria-hidden />} disabled={!!blocked} onClick={() => setConfirm(true)}>
          {regenerate ? 'Regenerate MindNote' : 'Generate MindNote'}
        </Button>
      </div>
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        size="sm"
        title={regenerate ? 'Regenerate this MindNote?' : 'Generate a MindNote?'}
        description={regenerate ? 'A new version is created. If the current version has your edits, it stays current until you choose the new one.' : 'The MindNote is built only from the transcript and never invents nodes.'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={busy === 'generate'}
              onClick={async () => {
                const r = await run('generate', () => post(`/api/meetings/${meetingId}/mindnote/generate`, { templateId }), 'Generating your MindNote');
                setConfirm(false);
                if (r) onDone?.();
              }}
            >
              Confirm and generate
            </Button>
          </>
        }
      >
        <EstimateLine estimate={est} />
      </Dialog>
    </div>
  );
}

export function RegenerateDialog({ open, onClose, ...rest }: { open: boolean; onClose: () => void; meetingId: string; view: MindNoteViewDTO; run: Run; busy: string | null }) {
  return (
    <Dialog open={open} onClose={onClose} title="Regenerate MindNote" description="Choose a template and check the estimate first.">
      <GenerateControls {...rest} regenerate onDone={onClose} />
    </Dialog>
  );
}
