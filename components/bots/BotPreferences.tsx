'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, patch, ApiClientError } from '@/lib/api';
import { Banner, Button, Field, Input, InsetGroup, InsetRow, Select, Skeleton, Switch, useToast } from '@/components/ui';

/**
 * Bot preferences: APP02-F002 auto-join (OFF by default; scopes; keywords), APP02-F005 bot name
 * (free text ≤ 50), APP02-F008 adjustable leaving rules, APP07-F052 invite-notice default.
 */
interface BotSettings {
  botAutoJoin: boolean;
  botAutoJoinScope: 'all' | 'organised' | 'internal' | 'keywords';
  botAutoJoinKeywords: string[];
  botName: string;
  botLeaveEveryoneLeftSeconds: number;
  botLeaveNoOneJoinedMinutes: number;
  botLeaveWaitingRoomMinutes: number;
  botLeaveOnlyBotsMinutes: number;
  botLeaveOnlyBotsAfterMinutes: number;
  inviteNoticeDefault: boolean;
}

const LEAVE_FIELDS: { key: keyof BotSettings; label: string; unit: string; min: number; max: number }[] = [
  { key: 'botLeaveEveryoneLeftSeconds', label: 'After everyone else leaves', unit: 'seconds', min: 10, max: 1800 },
  { key: 'botLeaveNoOneJoinedMinutes', label: 'If nobody joins', unit: 'minutes', min: 1, max: 60 },
  { key: 'botLeaveWaitingRoomMinutes', label: 'If not admitted from the waiting room', unit: 'minutes', min: 1, max: 60 },
  { key: 'botLeaveOnlyBotsMinutes', label: 'With only other bots present', unit: 'minutes', min: 1, max: 60 },
  { key: 'botLeaveOnlyBotsAfterMinutes', label: '…once the bot has been in the call for', unit: 'minutes', min: 1, max: 240 },
];

type Props = { canWriteCalendar: boolean; writeConnectUrl: string | null };

export function BotPreferences(props: Props) {
  const q = useQuery({ queryKey: ['settings'], queryFn: () => api<{ settings: BotSettings }>('/api/settings') });
  if (q.isError) return <Banner tone="danger">Your bot preferences could not load. Try again.</Banner>;
  if (!q.data) return <Skeleton className="h-48" />;
  return <BotPreferencesForm {...props} initial={q.data.settings} />;
}

function BotPreferencesForm({ canWriteCalendar, writeConnectUrl, initial }: Props & { initial: BotSettings }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [draft, setDraft] = React.useState<BotSettings>(initial);
  const [keywords, setKeywords] = React.useState(initial.botAutoJoinKeywords.join(', '));
  const save = useMutation({
    mutationFn: (p: Partial<BotSettings>) => patch<{ settings: BotSettings }>('/api/settings', p),
    onSuccess: (r) => {
      qc.setQueryData(['settings'], r);
      setDraft(r.settings);
      qc.invalidateQueries({ queryKey: ['upcoming'] });
      toast('Saved', 'success');
    },
    onError: (e) => toast(e instanceof ApiClientError ? e.message : 'Not saved.', 'danger'),
  });
  const nameLen = draft.botName.trim().length;
  return (
    <div className="flex flex-col gap-6">
      <InsetGroup title="Auto-join" footer="The bot still waits for you to confirm the recording notice for each meeting. Declined or cancelled meetings, meetings without a supported link, an expired calendar, or not enough credits are skipped.">
        <InsetRow
          label="Send my bot automatically"
          description="Off by default. You can always send it to a single meeting from Upcoming."
          htmlFor="auto-join"
          control={<Switch id="auto-join" label="Send my bot automatically" checked={draft.botAutoJoin} onChange={(v) => save.mutate({ botAutoJoin: v })} />}
        />
        <InsetRow
          label="Which meetings"
          htmlFor="auto-scope"
          control={
            <Select id="auto-scope" className="w-56" value={draft.botAutoJoinScope} disabled={!draft.botAutoJoin} onChange={(e) => save.mutate({ botAutoJoinScope: e.target.value as BotSettings['botAutoJoinScope'] })}>
              <option value="organised">Only meetings I organise</option>
              <option value="internal">Only internal meetings</option>
              <option value="keywords">Meetings matching keywords</option>
              <option value="all">All meetings with a link</option>
            </Select>
          }
        />
        {draft.botAutoJoinScope === 'keywords' && (
          <div className="flex flex-col gap-2 px-4 py-3">
            <Field label="Keywords in the meeting title" htmlFor="auto-keywords" hint="Separate with commas, e.g. standup, review">
              <Input id="auto-keywords" value={keywords} onChange={(e) => setKeywords(e.target.value)} />
            </Field>
            <div>
              <Button
                size="sm"
                onClick={() =>
                  save.mutate({
                    botAutoJoinKeywords: keywords
                      .split(',')
                      .map((k) => k.trim())
                      .filter(Boolean)
                      .slice(0, 30),
                  })
                }
              >
                Save keywords
              </Button>
            </div>
          </div>
        )}
      </InsetGroup>

      <InsetGroup title="Bot name" footer="Shown to everyone in the meeting. The bot always posts a recording notice in the meeting chat when it joins.">
        <div className="flex flex-col gap-2 px-4 py-3">
          <Field label={`Name (${nameLen}/50)`} htmlFor="bot-name-pref" error={nameLen > 50 ? 'Up to 50 characters.' : nameLen === 0 ? 'Give the bot a name.' : undefined}>
            <Input id="bot-name-pref" maxLength={60} value={draft.botName} onChange={(e) => setDraft({ ...draft, botName: e.target.value })} />
          </Field>
          <div>
            <Button size="sm" disabled={nameLen === 0 || nameLen > 50} onClick={() => save.mutate({ botName: draft.botName.trim() })}>
              Save name
            </Button>
          </div>
        </div>
      </InsetGroup>

      <InsetGroup title="When the bot leaves" footer="Whatever was recorded is always saved. You can also use “Leave now” in the Bot Center.">
        <div className="grid gap-3 px-4 py-3 sm:grid-cols-2">
          {LEAVE_FIELDS.map((f) => (
            <Field key={f.key} label={`${f.label} (${f.unit})`} htmlFor={`leave-${f.key}`}>
              <Input
                id={`leave-${f.key}`}
                type="number"
                min={f.min}
                max={f.max}
                value={String(draft[f.key])}
                onChange={(e) => setDraft({ ...draft, [f.key]: Number(e.target.value) })}
              />
            </Field>
          ))}
        </div>
        <div className="flex gap-2 px-4 pb-3">
          <Button
            size="sm"
            onClick={() => save.mutate(Object.fromEntries(LEAVE_FIELDS.map((f) => [f.key, Math.min(f.max, Math.max(f.min, Math.round(Number(draft[f.key]) || f.min)))])) as Partial<BotSettings>)}
          >
            Save leaving rules
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => save.mutate({ botLeaveEveryoneLeftSeconds: 60, botLeaveNoOneJoinedMinutes: 15, botLeaveWaitingRoomMinutes: 18, botLeaveOnlyBotsMinutes: 10, botLeaveOnlyBotsAfterMinutes: 20 })}
          >
            Restore defaults
          </Button>
        </div>
      </InsetGroup>

      <InsetGroup title="Recording notice in invites" footer="Only meetings you organise. Wording is a placeholder pending legal review.">
        <InsetRow
          label="Add the notice to meetings I organise"
          description="You can also add it to one meeting from its menu in Upcoming."
          htmlFor="notice-default"
          control={
            <Switch
              id="notice-default"
              label="Add the notice to meetings I organise"
              checked={draft.inviteNoticeDefault}
              disabled={!canWriteCalendar && !draft.inviteNoticeDefault}
              onChange={(v) => save.mutate({ inviteNoticeDefault: v })}
            />
          }
        />
        {!canWriteCalendar && (
          <div className="px-4 py-3">
            <Banner
              tone="info"
              title="Needs calendar edit access"
              action={
                writeConnectUrl ? (
                  <a href={writeConnectUrl} className="inline-flex h-9 items-center rounded-full bg-action px-3.5 text-[13px] font-medium text-on-action">
                    Grant access
                  </a>
                ) : undefined
              }
            >
              We ask for permission to edit your calendar only when you first turn this on.
            </Banner>
          </div>
        )}
      </InsetGroup>
    </div>
  );
}
