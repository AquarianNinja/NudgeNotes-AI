'use client';

/**
 * One-tap infographic (APP13-F002): static one-page visual summary (decisions, timeline, owners) with an
 * accessible text alternative, and SVG / PNG export. Exports resolve the live theme's token colours at
 * download time, so the file matches what the owner sees (no hard-coded colours).
 */
import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download, ImageDown, RefreshCw, Sparkles } from 'lucide-react';
import { Button, Card, CardHeader, Dialog, EmptyState, Menu, useToast } from '@/components/ui';
import { EstimateLine, useEstimate } from '@/components/notes/AiStatus';
import { resolveSpeakerTokens } from '@/components/notes/tokens';
import { post, ApiClientError } from '@/lib/api';
import { formatClock, formatRelative } from '@/lib/format';
import { COLOR_TOKENS, renderInfographic, type InfographicColors } from './infographic-svg';
import type { InfographicContent } from './types';

function resolvedColors(): InfographicColors {
  const cs = getComputedStyle(document.documentElement);
  return Object.fromEntries(Object.entries(COLOR_TOKENS).map(([k, token]) => [k, cs.getPropertyValue(token).trim() || `var(${token})`])) as unknown as InfographicColors;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const slug = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'meeting';

async function svgToPng(svg: string, width: number, height: number, scale = 2): Promise<Blob> {
  const img = new Image();
  img.decoding = 'async';
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0, width, height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png_failed'))), 'image/png'));
}

export function InfographicPanel({
  meetingId,
  infographic,
  speakers,
  sharedSpeakers,
  disabled,
  busy,
}: {
  meetingId: string;
  infographic: { artifactId: string; versionId: string; createdAt: number; content: InfographicContent } | null;
  speakers: Record<string, { label: string }>;
  /** Recipient-safe labels (private contact names replaced by "Speaker N"). */
  sharedSpeakers?: Record<string, { label: string }>;
  disabled: boolean;
  busy: boolean;
}) {
  const toast = useToast();
  const qc = useQueryClient();
  const [confirm, setConfirm] = React.useState(false);
  const [starting, setStarting] = React.useState(false);
  const est = useEstimate(['infographic', meetingId], confirm && !disabled ? `/api/meetings/${meetingId}/insights/estimate?kind=infographic` : null);
  const blocked = est.data?.available === true && est.data.blocked;
  const view = React.useMemo(() => (infographic ? renderInfographic(infographic.content, { speakers }) : null), [infographic, speakers]);
  const label = (s: string) => resolveSpeakerTokens(s, (id) => speakers[id]?.label, 'a speaker');

  async function create() {
    setStarting(true);
    try {
      await post(`/api/meetings/${meetingId}/insights/infographic`);
      toast('Creating infographic…');
      setConfirm(false);
      void qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'insights'] });
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not start the infographic', 'danger');
    } finally {
      setStarting(false);
    }
  }

  // APP07-F010: private contact names appear in an exported file only when the owner chooses so.
  const [pendingExport, setPendingExport] = React.useState<'svg' | 'png' | null>(null);
  const hasPrivateNames = !!sharedSpeakers && Object.keys(speakers).some((id) => sharedSpeakers[id] && sharedSpeakers[id].label !== speakers[id].label);

  function requestExport(kind: 'svg' | 'png') {
    if (hasPrivateNames) setPendingExport(kind);
    else void exportAs(kind, speakers);
  }

  async function exportAs(kind: 'svg' | 'png', labels: Record<string, { label: string }>) {
    if (!infographic) return;
    try {
      const out = renderInfographic(infographic.content, { speakers: labels, colors: resolvedColors() });
      const name = `${slug(infographic.content.meetingTitle)}-infographic`;
      if (kind === 'svg') download(new Blob([out.svg], { type: 'image/svg+xml' }), `${name}.svg`);
      else download(await svgToPng(out.svg, out.width, out.height), `${name}.png`);
    } catch {
      toast('Export failed in this browser. Try SVG instead.', 'danger');
    }
  }

  const c = infographic?.content;

  return (
    <Card>
      <CardHeader
        title="Infographic"
        subtitle={infographic ? `One-page visual summary · created ${formatRelative(infographic.createdAt)}` : 'A static one-page visual summary of decisions, timeline and owners.'}
        actions={
          infographic ? (
            <>
              <Menu
                trigger={(p) => (
                  <Button size="sm" variant="secondary" icon={<Download className="size-4" aria-hidden />} {...p}>
                    Export
                  </Button>
                )}
                items={[
                  { label: 'Download SVG', icon: <Download className="size-4" aria-hidden />, onSelect: () => requestExport('svg') },
                  { label: 'Download PNG', icon: <ImageDown className="size-4" aria-hidden />, onSelect: () => requestExport('png') },
                ]}
              />
              <Button size="sm" variant="ghost" icon={<RefreshCw className="size-4" aria-hidden />} onClick={() => setConfirm(true)} disabled={disabled || busy}>
                Regenerate
              </Button>
            </>
          ) : undefined
        }
      />
      <div className="px-5 pb-5 pt-4">
        {!infographic || !view || !c ? (
          <EmptyState
            icon={<Sparkles className="size-5" aria-hidden />}
            title="No infographic yet"
            description="Create a shareable one-page picture of what was decided, when it was discussed and who owns what."
            action={
              <Button variant="primary" onClick={() => setConfirm(true)} disabled={disabled || busy} loading={busy}>
                {busy ? 'Creating…' : 'Create infographic'}
              </Button>
            }
          />
        ) : (
          <figure aria-labelledby={`ig-cap-${infographic.artifactId}`} className="flex flex-col gap-3">
            <div
              className="overflow-hidden rounded-2xl border border-divider bg-canvas [&_svg]:h-auto [&_svg]:w-full"
              aria-hidden
              dangerouslySetInnerHTML={{ __html: view.svg }}
            />
            <figcaption id={`ig-cap-${infographic.artifactId}`} className="text-[12.5px] text-fg-2">
              {label(c.headline)} — every item is evidence-linked to the transcript; nothing was invented.
            </figcaption>
            <div className="sr-only">
              <h3>{label(c.headline)}</h3>
              {c.subtitle && <p>{label(c.subtitle)}</p>}
              <h4>Decisions</h4>
              {c.decisions.length ? (
                <ol>
                  {c.decisions.map((d, i) => (
                    <li key={i}>{label(d.text)}</li>
                  ))}
                </ol>
              ) : (
                <p>No decisions were recorded.</p>
              )}
              <h4>Timeline</h4>
              <ol>
                {c.timeline.map((t, i) => (
                  <li key={i}>
                    {formatClock(Math.max(0, t.tMs))}: {label(t.label)}
                  </li>
                ))}
              </ol>
              <h4>Owners and actions</h4>
              <ul>
                {c.owners.map((o, i) => (
                  <li key={i}>
                    {o.ownerSpeakerId ? (speakers[o.ownerSpeakerId]?.label ?? 'Unknown speaker') : (o.ownerText ?? 'Unassigned')}:{' '}
                    {o.items.map((it) => `${label(it.text)}${it.due ? ` (due ${it.due})` : ''}`).join('; ')}
                  </li>
                ))}
              </ul>
            </div>
          </figure>
        )}
      </div>
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        size="sm"
        title={infographic ? 'Regenerate the infographic?' : 'Create an infographic?'}
        description={infographic ? 'A new version is created; the current one stays in history.' : 'Built from this meeting’s transcript.'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={create} loading={starting} disabled={blocked}>
              {infographic ? 'Regenerate' : 'Create'}
            </Button>
          </>
        }
      >
        <EstimateLine estimate={est.data} loading={est.isLoading} />
      </Dialog>
      <Dialog
        open={!!pendingExport}
        onClose={() => setPendingExport(null)}
        size="sm"
        title="Speaker names in this file"
        description="Some speakers are named from your private contacts. Exported files can be passed on, so choose what they show."
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                const k = pendingExport;
                setPendingExport(null);
                if (k) void exportAs(k, speakers);
              }}
            >
              Include contact names
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                const k = pendingExport;
                setPendingExport(null);
                if (k) void exportAs(k, sharedSpeakers ?? speakers);
              }}
            >
              Use “Speaker N” labels
            </Button>
          </>
        }
      />
    </Card>
  );
}
