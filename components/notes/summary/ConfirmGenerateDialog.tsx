'use client';

/**
 * Generation confirmation with a cost estimate first (APP07-F022; APP01-F039.1 "switching template shows a
 * cost estimate and creates a new version"). Running it manually is the owner's approval of the estimate.
 */
import * as React from 'react';
import { Button, Dialog } from '@/components/ui';
import { EstimateLine, useEstimate } from '@/components/notes/AiStatus';

export function ConfirmGenerateDialog({
  open,
  onClose,
  meetingId,
  templateId,
  sectionKey,
  title,
  description,
  confirmLabel,
  onConfirm,
  busy,
}: {
  open: boolean;
  onClose: () => void;
  meetingId: string;
  templateId?: string | null;
  sectionKey?: string | null;
  title: React.ReactNode;
  description?: React.ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  busy?: boolean;
}) {
  const qs = new URLSearchParams();
  if (templateId) qs.set('templateId', templateId);
  if (sectionKey) qs.set('sectionKey', sectionKey);
  const url = open ? `/api/meetings/${meetingId}/notes/estimate?${qs.toString()}` : null;
  const est = useEstimate(['notes', meetingId, templateId ?? '', sectionKey ?? ''], url);
  const e = est.data;
  const blocked = !e || !e.available || e.blocked;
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
          <Button variant="primary" onClick={onConfirm} loading={busy} disabled={est.isLoading || blocked}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <EstimateLine estimate={e} loading={est.isLoading} />
        {est.isError && <p className="text-[13px] text-danger-fg">The estimate could not be calculated. Try again in a moment.</p>}
        <p className="text-[12.5px] text-fg-2">
          Estimates are approximate; you are charged for actual use. Your transcript is never changed, and earlier note versions are kept.
        </p>
      </div>
    </Dialog>
  );
}
