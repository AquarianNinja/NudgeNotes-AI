'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banner, ConfirmDialog, InsetGroup, InsetRow, Select, Skeleton, Switch, useToast } from '@/components/ui';
import { api, patch, ApiClientError } from '@/lib/api';
import type { SharePart } from '@/server/services/cs15-access/policy';
import { PartPicker } from './PartPicker';

interface SharingSettingsData {
  publicLinksAllowed: boolean;
  externalSharingAllowed: boolean;
  afterMeetingSharing: 'private_by_default' | 'ask_after_each_meeting';
  shareDefaultParts: SharePart[];
  shareDefaultAllowDownload: boolean;
  shareDefaultOnlineOnly: boolean;
}

/**
 * Personal sharing settings (C-10, APP07-F031). These govern sharing until organisation policy
 * (APP07-F030) ships. Saved through /api/shares/settings so that turning public links off also
 * revokes existing links.
 */
export function SharingSettings() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['shares', 'settings'], queryFn: () => api<{ settings: SharingSettingsData }>('/api/shares/settings') });
  const [confirmLinksOff, setConfirmLinksOff] = React.useState(false);
  const m = useMutation({
    mutationFn: (p: Partial<SharingSettingsData>) => patch<{ settings: SharingSettingsData; linksRevoked: number }>('/api/shares/settings', p),
    onSuccess: (data) => {
      qc.setQueryData(['shares', 'settings'], { settings: data.settings });
      void qc.invalidateQueries({ queryKey: ['settings'] });
      void qc.invalidateQueries({ queryKey: ['shares'] });
      toast(data.linksRevoked ? `Saved. ${data.linksRevoked} public ${data.linksRevoked === 1 ? 'link was' : 'links were'} turned off.` : 'Saved');
    },
    onError: (e: Error) => toast(e instanceof ApiClientError ? e.message : 'Could not save', 'danger'),
  });
  const s = q.data?.settings;

  if (q.error) return <Banner tone="danger">Sharing settings could not load. Please try again.</Banner>;
  if (!s) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-28 w-full rounded-[20px]" />
        <Skeleton className="h-28 w-full rounded-[20px]" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <InsetGroup title="After each meeting" footer="Meetings are private by default. 'Ask after each meeting' prompts you when notes are ready, with the summary preselected. Nothing is sent until you confirm.">
        <InsetRow
          htmlFor="after-meeting-sharing"
          label="When notes are ready"
          control={
            <Select id="after-meeting-sharing" className="h-10 w-auto min-w-52" value={s.afterMeetingSharing} onChange={(e) => m.mutate({ afterMeetingSharing: e.target.value as SharingSettingsData['afterMeetingSharing'] })}>
              <option value="private_by_default">Keep private (default)</option>
              <option value="ask_after_each_meeting">Ask after each meeting</option>
            </Select>
          }
        />
      </InsetGroup>

      <InsetGroup title="Who you can share with" footer="Internal means the same email domain as your account. Turning external sharing off blocks new external invitations; people you already invited keep access until you remove them on the meeting's Share tab.">
        <InsetRow
          label="Allow sharing outside your organisation"
          description="External recipients are always marked as External."
          control={<Switch label="Allow sharing outside your organisation" checked={s.externalSharingAllowed} disabled={m.isPending} onChange={(v) => m.mutate({ externalSharingAllowed: v })} />}
        />
        <InsetRow
          label="Allow public summary links"
          description="A public link shows only the summary, to anyone who has it, without signing in. Off means existing public links stop working."
          control={
            <Switch
              label="Allow public summary links"
              checked={s.publicLinksAllowed}
              disabled={m.isPending}
              onChange={(v) => (v ? m.mutate({ publicLinksAllowed: true }) : setConfirmLinksOff(true))}
            />
          }
        />
      </InsetGroup>

      <InsetGroup title="Share sheet defaults" footer="These are starting points; you can change them for every share before you confirm.">
        <div className="px-4 py-4">
          <PartPicker
            label="Parts selected by default"
            value={s.shareDefaultParts}
            compact
            idPrefix="default-parts"
            onChange={(p) => {
              if (p.length) m.mutate({ shareDefaultParts: p });
              else toast('Keep at least one part selected', 'danger');
            }}
          />
        </div>
        <InsetRow
          label="Allow downloads by default"
          control={<Switch label="Allow downloads by default" checked={s.shareDefaultAllowDownload} disabled={m.isPending} onChange={(v) => m.mutate({ shareDefaultAllowDownload: v })} />}
        />
        <InsetRow
          label="View online only by default"
          description="Recipients can't download or keep an offline copy."
          control={<Switch label="View online only by default" checked={s.shareDefaultOnlineOnly} disabled={m.isPending} onChange={(v) => m.mutate({ shareDefaultOnlineOnly: v })} />}
        />
      </InsetGroup>

      <p className="px-1 text-[12px] text-fg-2">Your AI chats, My Thoughts and private personal summaries are never shared, whatever these settings say.</p>

      <ConfirmDialog
        open={confirmLinksOff}
        onClose={() => setConfirmLinksOff(false)}
        tone="danger"
        title="Turn off public links?"
        description="Every public link you created stops working now. Turning this back on does not bring them back — you would create new ones. People you invited keep their access."
        confirmLabel="Turn off"
        loading={m.isPending}
        onConfirm={() => {
          setConfirmLinksOff(false);
          m.mutate({ publicLinksAllowed: false });
        }}
      />
    </div>
  );
}
