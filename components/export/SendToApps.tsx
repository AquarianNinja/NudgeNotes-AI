'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Send } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { Button, Card, CardHeader, Chip, Pill, Skeleton, useToast } from '@/components/ui';
import { formatRelative } from '@/lib/format';

/**
 * "Send to Notion" / "Send to Google Docs" on the Export tab (C-11 via CS-19, APP02-F024: free).
 * Documents are rendered by CS-16 `renderMeetingDocument`: contact-only names become "Speaker N",
 * My Thoughts are never included. Unconfigured destinations say so honestly with where to fix it.
 */
interface Destinations {
  notion: { connected: boolean; parentPageId: string | null };
  google_docs: { operatorConfigured: boolean; connected: boolean; status: string | null };
}
interface IntegrationExport {
  id: string;
  destination: string;
  status: string;
  external_url: string | null;
  error_code: string | null;
  created_at: number;
}

const PARTS = [
  { key: 'summary', label: 'Summary' },
  { key: 'notes', label: 'Detailed notes' },
  { key: 'actions', label: 'Action items' },
  { key: 'transcript', label: 'Transcript' },
  { key: 'bookmarks', label: 'Key moments' },
] as const;

export function SendToApps({ meetingId }: { meetingId: string }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [parts, setParts] = React.useState<string[]>(['summary', 'notes', 'actions']);
  const q = useQuery({
    queryKey: ['meeting', meetingId, 'integration-exports'],
    queryFn: () => api<{ destinations: Destinations; exports: IntegrationExport[] }>(`/api/integrations/export?meetingId=${encodeURIComponent(meetingId)}`),
    retry: false,
  });
  const send = useMutation({
    mutationFn: (destination: 'notion' | 'google_docs') => post<{ id: string; url: string }>('/api/integrations/export', { meetingId, destination, parts }),
    onSuccess: () => {
      toast('Sent. Open it from the list below.', 'success');
      void qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'integration-exports'] });
    },
    onError: (e: Error) => {
      toast(e instanceof ApiClientError ? e.message : 'Could not send the document.', 'danger');
      void qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'integration-exports'] });
    },
  });

  const d = q.data?.destinations;
  const notionHint = d && !d.notion.connected ? 'Not configured — add your Notion integration token.' : d && !d.notion.parentPageId ? 'Choose the Notion page exports go under.' : null;
  const googleHint = d ? (!d.google_docs.operatorConfigured ? 'Not configured on this server (Google sign-in is not set up).' : !d.google_docs.connected ? 'Not connected — connect Google Docs (files this app creates only).' : null) : null;

  return (
    <Card className="p-5">
      <CardHeader className="px-0 pt-0" title="Send to another app" subtitle="Creates a new document in your own account. Private contact names appear as “Speaker 1, 2…”; My Thoughts are never sent." />
      {q.isLoading ? (
        <Skeleton className="mt-4 h-16 w-full" />
      ) : q.error ? (
        <p className="mt-4 text-[13px] text-fg-2">Sending to other apps is not available right now.</p>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Parts to send">
            {PARTS.map((p) => (
              <Chip key={p.key} selected={parts.includes(p.key)} onClick={() => setParts((cur) => (cur.includes(p.key) ? cur.filter((x) => x !== p.key) : [...cur, p.key]))}>
                {p.label}
              </Chip>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ['notion', 'Send to Notion', notionHint],
                ['google_docs', 'Send to Google Docs', googleHint],
              ] as const
            ).map(([dest, label, hint]) => (
              <div key={dest} className="flex flex-col gap-2 rounded-2xl border border-divider p-3">
                <Button
                  variant="secondary"
                  icon={<Send className="size-4" aria-hidden />}
                  disabled={!!hint || !parts.length || send.isPending}
                  loading={send.isPending && send.variables === dest}
                  onClick={() => send.mutate(dest)}
                >
                  {label}
                </Button>
                {hint ? (
                  <p className="text-[12.5px] text-fg-2">
                    {hint}{' '}
                    <Link className="underline" href="/settings/calendar">
                      Calendar & integrations
                    </Link>
                  </p>
                ) : (
                  <Pill tone="success">Connected</Pill>
                )}
              </div>
            ))}
          </div>
          {!!q.data?.exports.length && (
            <ul className="flex flex-col gap-1.5 text-[13px]" aria-label="Recent sends">
              {q.data.exports.slice(0, 4).map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-2">
                  <span className="text-fg-2">{e.destination === 'notion' ? 'Notion' : 'Google Docs'} · {formatRelative(e.created_at)}</span>
                  {e.status === 'completed' && e.external_url ? (
                    <a href={e.external_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent-fg underline">
                      Open <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  ) : (
                    <Pill tone="danger">Failed</Pill>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}
