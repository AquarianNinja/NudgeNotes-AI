'use client';

import * as React from 'react';
import { Download, Globe2, Users } from 'lucide-react';
import { Banner, Card, CardHeader, Pill, SegmentedTabs } from '@/components/ui';
import { NotesMarkdown } from '@/components/notes/NotesMarkdown';
import { cn } from '@/lib/cn';
import { formatClock } from '@/lib/format';
import type { SharePart } from '@/server/services/cs15-access/policy';
import type { PartPayload, RecipientView, ViewerItem } from '@/server/services/cs15-access/types';
import { PART_LABEL, PART_ORDER } from '@/components/share/parts';

const SPEAKER_TONES = ['bg-sky', 'bg-mint', 'bg-lavender', 'bg-sand', 'bg-rose', 'bg-accent-soft', 'bg-success-soft', 'bg-warning-soft'];

/**
 * Read-only recipient content (APP07-F035). Shows only the parts in `view` — the server already
 * applied the policy, published-only and name-privacy rules. Download controls appear only for parts
 * with a download right; copying is discouraged (best effort) when the owner turned it off.
 */
export function ViewerContent({ view, shareId }: { view: RecipientView; shareId: string }) {
  // Audio is a persistent player (so transcript timestamps can seek it); the other parts are tabs.
  const parts = PART_ORDER.filter((p) => p !== 'audio' && view.access.parts.includes(p));
  const [tab, setTab] = React.useState<SharePart>(parts[0] ?? 'summary');
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const noCopy = !view.access.rights.copy;
  const canDownload = (p: SharePart) => view.access.downloadable.includes(p);

  function seek(ms: number) {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = ms / 1000;
    void a.play().catch(() => undefined);
  }

  const guard = noCopy
    ? {
        onCopy: (e: React.ClipboardEvent) => e.preventDefault(),
        onCut: (e: React.ClipboardEvent) => e.preventDefault(),
        onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      }
    : {};

  return (
    <div className="flex flex-col gap-5">
      {parts.length > 1 && <SegmentedTabs ariaLabel="Shared parts" value={tab} onChange={setTab} tabs={parts.map((p) => ({ value: p, label: PART_LABEL[p] }))} />}
      {noCopy && <p className="text-[12.5px] text-fg-2">The owner turned off copying for this meeting.</p>}

      {view.audio?.status === 'ready' && (
        <Card className="p-5">
          <h2 className="mb-3 text-[15px] font-semibold">Audio</h2>
          <audio
            ref={audioRef}
            controls
            preload="metadata"
            className="w-full"
            src={`/api/viewer/${shareId}/audio`}
            controlsList={canDownload('audio') ? undefined : 'nodownload noplaybackrate'}
            onContextMenu={canDownload('audio') ? undefined : (e) => e.preventDefault()}
          >
            Your browser cannot play this audio.
          </audio>
          {canDownload('audio') && <DownloadLink href={`/api/viewer/${shareId}/audio?download=1`} label="Download audio" />}
        </Card>
      )}
      {view.audio?.status === 'unavailable' && <Unavailable payload={view.audio} />}

      <div className={cn(noCopy && 'select-none')} {...guard}>
        {tab === 'summary' && view.summary && (
          <PartCard payload={view.summary} title="Summary" download={canDownload('summary') ? `/api/viewer/${shareId}/download?part=summary` : null}>
            {(d) => <NotesMarkdown markdown={d.text} shared />}
          </PartCard>
        )}

        {tab === 'notes' && view.notes && (
          <PartCard payload={view.notes} title="Notes" download={canDownload('notes') ? `/api/viewer/${shareId}/download?part=notes` : null}>
            {(d) =>
              d.sections.length ? (
                <div className="flex flex-col gap-6">
                  {d.sections.map((s) => (
                    <section key={s.key}>
                      <h3 className="mb-1 text-[15px] font-semibold">{s.title}</h3>
                      <NotesMarkdown markdown={s.markdown} shared />
                    </section>
                  ))}
                </div>
              ) : (
                <p className="text-[14px] text-fg-2">There are no detailed notes in the published version.</p>
              )
            }
          </PartCard>
        )}

        {tab === 'actions' && view.actions && (
          <PartCard payload={view.actions} title="Action items" download={canDownload('actions') ? `/api/viewer/${shareId}/download?part=actions` : null}>
            {(d) => (d.items.length ? <ActionList items={d.items} onSeek={view.audio?.status === 'ready' ? seek : undefined} /> : <p className="text-[14px] text-fg-2">No action items were recorded.</p>)}
          </PartCard>
        )}

        {tab === 'transcript' && view.transcript && (
          <PartCard payload={view.transcript} title="Transcript" download={canDownload('transcript') ? `/api/viewer/${shareId}/download?part=transcript` : null}>
            {(d) =>
              d.segments.length ? (
                <ol className="flex flex-col gap-3" lang={d.language}>
                  {d.segments.map((s) => (
                    <li key={s.id} className="flex gap-3">
                      {view.audio?.status === 'ready' ? (
                        <button type="button" onClick={() => seek(s.startMs)} className="tabular mt-0.5 h-7 shrink-0 rounded-full px-2 text-[12px] text-fg-2 hover:bg-surface-2 hover:text-fg" aria-label={`Play from ${formatClock(s.startMs)}`}>
                          {formatClock(s.startMs)}
                        </button>
                      ) : (
                        <span className="tabular mt-1 shrink-0 px-2 text-[12px] text-fg-2">{formatClock(s.startMs)}</span>
                      )}
                      <div className="min-w-0">
                        {s.speaker && (
                          <span className={cn('mb-1 inline-flex h-6 items-center rounded-full px-2 text-[12px] font-medium text-fg', SPEAKER_TONES[s.speaker.color % SPEAKER_TONES.length])}>{s.speaker.label}</span>
                        )}
                        <p className="text-[15px] leading-relaxed">{s.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-[14px] text-fg-2">The transcript is empty.</p>
              )
            }
          </PartCard>
        )}
      </div>

      {(view.participants.length > 0 || view.recipients) && (
        <Card>
          <CardHeader title="People" />
          <div className="flex flex-col gap-4 p-5 pt-3">
            {view.participants.length > 0 && (
              <div>
                <div className="label-caps mb-2">In this meeting</div>
                <ul className="flex flex-wrap gap-2">
                  {view.participants.map((p, i) => (
                    <li key={`${p.label}-${i}`} className="rounded-full bg-surface-2 px-3 py-1 text-[13px]">
                      {p.label}
                      {p.email && p.email !== p.label ? <span className="text-fg-2"> · {p.email}</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {view.recipients && (
              <div>
                <div className="label-caps mb-2 flex items-center gap-1.5">
                  <Users className="size-3.5" aria-hidden /> Shared with
                </div>
                <ul className="flex flex-wrap gap-2">
                  {view.recipients.map((r, i) => (
                    <li key={`${r.email ?? r.name}-${i}`} className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-[13px]">
                      {r.name}
                      {r.email && <span className="text-fg-2">· {r.email}</span>}
                      {r.external && <Globe2 className="size-3.5 text-warning" aria-label="External recipient" />}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

function PartCard<T>({ payload, title, download, children }: { payload: PartPayload<T>; title: string; download: string | null; children: (d: T) => React.ReactNode }) {
  if (payload.status === 'unavailable') return <Unavailable payload={payload} />;
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold">{title}</h2>
        {download && <DownloadLink href={download} label={`Download ${title.toLowerCase()}`} />}
      </div>
      {children(payload.data)}
    </Card>
  );
}

function Unavailable({ payload }: { payload: { status: 'unavailable'; message: string } }) {
  return (
    <Banner tone="info" title="Not available yet">
      {payload.message}
    </Banner>
  );
}

function DownloadLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full border border-divider px-3.5 text-[13px] font-medium hover:bg-surface-2" download>
      <Download className="size-4" aria-hidden /> {label}
    </a>
  );
}

function ActionList({ items, onSeek }: { items: ViewerItem[]; onSeek?: (ms: number) => void }) {
  return (
    <ul className="flex flex-col divide-y divide-divider">
      {items.map((it) => (
        <li key={it.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
          <span className="text-[15px]">{it.text}</span>
          <span className="flex flex-wrap items-center gap-2 text-[12.5px] text-fg-2">
            {it.owner && <Pill>{it.owner}</Pill>}
            {it.due && <span>Due {it.due}</span>}
            {it.status === 'not_established' && <Pill tone="warning">Not established in the transcript</Pill>}
            {onSeek &&
              it.evidence?.slice(0, 3).map((e, i) => (
                <button key={i} type="button" onClick={() => onSeek(e.startMs)} className="tabular rounded-full px-2 py-0.5 hover:bg-surface-2 hover:text-fg" aria-label={`Play evidence at ${formatClock(e.startMs)}`}>
                  ▶ {formatClock(e.startMs)}
                </button>
              ))}
          </span>
        </li>
      ))}
    </ul>
  );
}
