'use client';

/**
 * Run a checklist scorecard (APP01-F039.2): pick a checklist from the library (X-08), see the cost estimate
 * (APP07-F022), confirm, run. Never scores people.
 */
import * as React from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck } from 'lucide-react';
import { Button, Dialog, Field, Select, useToast } from '@/components/ui';
import { EstimateLine, useEstimate } from '@/components/notes/AiStatus';
import { post, ApiClientError } from '@/lib/api';
import type { TemplateSummaryDTO } from '@/components/notes/types';

export function ScorecardRunner({ meetingId, templates, disabled, busy }: { meetingId: string; templates: TemplateSummaryDTO[]; disabled: boolean; busy: boolean }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [pickedItemId, setItemId] = React.useState<string>(templates[0]?.id ?? '');
  const [confirm, setConfirm] = React.useState(false);
  const [starting, setStarting] = React.useState(false);
  // Derived: fall back to the first checklist when the pick is no longer available.
  const itemId = templates.some((t) => t.id === pickedItemId) ? pickedItemId : (templates[0]?.id ?? '');
  const est = useEstimate(['scorecard', meetingId, itemId], !disabled && itemId ? `/api/meetings/${meetingId}/insights/estimate?kind=scorecard&itemId=${encodeURIComponent(itemId)}` : null);
  const blocked = est.data?.available === true && est.data.blocked;
  const chosen = templates.find((t) => t.id === itemId);

  async function run() {
    setStarting(true);
    try {
      await post(`/api/meetings/${meetingId}/insights/scorecards`, { itemId });
      toast('Checking coverage…');
      setConfirm(false);
      void qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'insights'] });
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not start the scorecard', 'danger');
    } finally {
      setStarting(false);
    }
  }

  if (!templates.length) {
    return (
      <p className="text-[13.5px] text-fg-2">
        No checklist scorecards are enabled.{' '}
        <Link href="/templates" className="font-medium text-accent-fg underline underline-offset-2">
          Manage checklists
        </Link>
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <Field label="Checklist" htmlFor="scorecard-template" hint={<Link href="/templates" className="underline underline-offset-2">Manage checklists</Link>}>
            <Select id="scorecard-template" value={itemId} onChange={(e) => setItemId(e.target.value)} disabled={disabled}>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Button variant="primary" icon={<ClipboardCheck className="size-4" aria-hidden />} onClick={() => setConfirm(true)} disabled={disabled || !itemId || busy}>
          {busy ? 'Checking…' : 'Check coverage'}
        </Button>
      </div>
      {!disabled && <EstimateLine estimate={est.data} loading={est.isLoading} />}
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Check meeting coverage?"
        description={chosen ? `Runs the “${chosen.name}” checklist against this meeting's transcript.` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={run} loading={starting} disabled={blocked}>
              Run checklist
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3 text-[13.5px] text-fg-2">
          <EstimateLine estimate={est.data} loading={est.isLoading} />
          <p>Grades meeting coverage only — never people. Items are marked covered only when the transcript shows it.</p>
        </div>
      </Dialog>
    </div>
  );
}
