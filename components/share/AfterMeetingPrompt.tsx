'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Send, Users, X } from 'lucide-react';
import { Banner, Button, Card, IconButton, Input, Pill, useToast } from '@/components/ui';
import { api, post, ApiClientError } from '@/lib/api';
import { useLive } from '@/client/live';
import type { SharePart } from '@/server/services/cs15-access/policy';
import type { AfterMeetingPromptState } from '@/server/services/cs15-access/after-meeting';
import { PartPicker } from './PartPicker';
import { parseEmailList } from './parse';
import { partsText } from './parts';

/**
 * C-10 "Ask After Each Meeting" prompt (absorbs APP02-F013). Renders nothing unless the owner chose
 * that mode and the notes are ready. "Add all participants" fills a reviewable list; SUMMARY ONLY is
 * preselected; one tap on Share confirms. Nothing is sent before that tap.
 *
 * Mount anywhere on the owner's meeting pages: <AfterMeetingPrompt meetingId={id} />
 */
export function AfterMeetingPrompt({ meetingId, className }: { meetingId: string; className?: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const key = ['shares', meetingId, 'after-meeting'];
  const q = useQuery({ queryKey: key, queryFn: () => api<AfterMeetingPromptState>(`/api/shares/${meetingId}/after-meeting`), staleTime: 30_000 });
  const refetch = React.useCallback(
    (d: Record<string, unknown>) => {
      if (!d.meetingId || d.meetingId === meetingId) void qc.invalidateQueries({ queryKey: key });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [meetingId, qc],
  );
  useLive('artifact.updated', refetch);
  useLive('meeting.updated', refetch);

  const [chosen, setChosen] = React.useState<string[]>([]);
  const [extra, setExtra] = React.useState('');
  const [parts, setParts] = React.useState<SharePart[]>(['summary']);
  const [busy, setBusy] = React.useState<'share' | 'dismiss' | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const state = q.data;
  if (!state?.show) return null;
  const blocked = new Set(state.attendees.filter((a) => a.blocked).map((a) => a.email));
  const shareable = state.attendees.filter((a) => !a.blocked);

  function addTyped() {
    const { emails } = parseEmailList(extra);
    setChosen((c) => [...new Set([...c, ...emails])]);
    setExtra('');
  }

  async function share() {
    setBusy('share');
    setError(null);
    try {
      const r = await post<{ result: { created: string[]; updated: string[]; deferredParts: SharePart[] } }>(`/api/shares/${meetingId}/after-meeting`, {
        action: 'share',
        emails: chosen,
        parts,
        confirmed: true,
      });
      const n = r.result.created.length + r.result.updated.length;
      toast(`Shared ${partsText(parts).toLowerCase()} with ${n} ${n === 1 ? 'person' : 'people'}`, 'success');
      await qc.invalidateQueries({ queryKey: ['shares', meetingId] });
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : 'Could not share. Nothing was sent.');
    } finally {
      setBusy(null);
    }
  }

  async function dismiss() {
    setBusy('dismiss');
    try {
      await post(`/api/shares/${meetingId}/after-meeting`, { action: 'dismiss' });
      await qc.invalidateQueries({ queryKey: key });
    } catch (e) {
      toast(e instanceof ApiClientError ? e.message : 'Something went wrong.', 'danger');
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className={className} as="section" aria-labelledby={`amp-${meetingId}`}>
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h2 id={`amp-${meetingId}`} className="text-[15px] font-semibold">
            Notes are ready — share them?
          </h2>
          <p className="mt-0.5 text-[13px] text-fg-2">You asked to be prompted after each meeting. Nothing is sent until you tap Share.</p>
        </div>
        <IconButton label="Not now" size="sm" variant="plain" onClick={dismiss} disabled={busy !== null}>
          <X className="size-4" />
        </IconButton>
      </div>
      <div className="flex flex-col gap-4 p-5">
        {error && <Banner tone="danger">{error}</Banner>}
        <div className="flex flex-col gap-2">
          <Button
            size="sm"
            className="self-start"
            icon={<Users className="size-4" />}
            disabled={!shareable.length}
            onClick={() => setChosen((c) => [...new Set([...c, ...shareable.map((a) => a.email)])])}
          >
            Add all participants{shareable.length ? ` (${shareable.length})` : ''}
          </Button>
          {!state.calendarLinked && <p className="text-[12px] text-fg-2">No calendar event is linked to this meeting, so participants are not known. Add people by email.</p>}
          {blocked.size > 0 && <p className="text-[12px] text-fg-2">{blocked.size} external participant(s) not included: external sharing is off in your settings.</p>}
          {chosen.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="People to share with">
              {chosen.map((email) => {
                const a = state.attendees.find((x) => x.email === email);
                return (
                  <li key={email} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-divider bg-surface-2 py-1 pl-3 pr-1 text-[13px]">
                    <span className="truncate">{a?.name ? `${a.name} · ${email}` : email}</span>
                    {a?.isExternal && <Pill tone="warning">External</Pill>}
                    <button
                      type="button"
                      onClick={() => setChosen((c) => c.filter((x) => x !== email))}
                      className="inline-flex size-8 items-center justify-center rounded-full text-fg-2 hover:bg-surface hover:text-fg"
                      aria-label={`Remove ${email}`}
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex gap-2">
            <Input
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTyped();
                }
              }}
              placeholder="Add email addresses"
              aria-label="Add email addresses"
            />
            <Button onClick={addTyped} disabled={!extra.trim()}>
              Add
            </Button>
          </div>
        </div>
        <PartPicker value={parts} onChange={setParts} compact idPrefix={`amp-parts-${meetingId}`} />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] text-fg-2">Invitations are emailed when you tap Share and can’t be recalled.</p>
          <Button variant="primary" size="lg" icon={<Send className="size-4" />} disabled={!chosen.length || !parts.length} loading={busy === 'share'} onClick={share}>
            Share {parts.length === 1 && parts[0] === 'summary' ? 'summary' : ''} with {chosen.length || '…'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
