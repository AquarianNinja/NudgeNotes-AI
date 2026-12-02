'use client';

/**
 * MindNote tab (UF-01 MUST, UF-01.1 Pins, UF-01.2 Discussion Evolution). Views: Mind Map, Timeline, Evidence
 * Explorer, Discussion Evolution and My Pins; layouts, themes, full screen, presentation, speaker filters,
 * search, non-destructive editing, versions, exports and cost transparency. Honest states throughout:
 * AI not configured, Local Only, no transcript, waiting for approval, failures with reasons.
 */
import * as React from 'react';
import Link from 'next/link';
import { Maximize2, Minimize2, Presentation, RefreshCw, Search, Network, Lock } from 'lucide-react';
import { Banner, Button, Card, Chip, IconButton, Input, Pill, SegmentedTabs, Select, Skeleton } from '@/components/ui';
import { AiJobBanner, AiNotConfiguredBanner, LocalOnlyBanner } from '@/components/notes/AiStatus';
import { NotesMarkdown } from '@/components/notes/NotesMarkdown';
import { post } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { MindLayout, MindTheme } from './types';
import { buildChildren, layoutMindNote } from './layout';
import { LAYOUT_LABEL, THEME_LABEL } from './theme';
import { MindMapCanvas } from './MindMapCanvas';
import { NodePanel } from './NodePanel';
import { TimelineView } from './TimelineView';
import { EvidenceExplorer } from './EvidenceExplorer';
import { EvolutionView } from './EvolutionView';
import { PinsView } from './PinsView';
import { PresentationMode } from './PresentationMode';
import { ExportMenu } from './ExportMenu';
import { VersionsMenu } from './VersionsMenu';
import { GenerateControls, RegenerateDialog } from './GeneratePanel';
import { toMarkdown, toSvg } from './exporters';
import { nodeText, useMindAction, useMindNoteView, useMindPrefs, usePrefersReducedMotion } from './useMindNote';

type Tab = 'map' | 'timeline' | 'evidence' | 'evolution' | 'pins';

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #mindnote-print, #mindnote-print * { visibility: visible !important; }
  #mindnote-print { position: absolute; left: 0; top: 0; width: 100%; }
  #mindnote-print svg { width: 100%; height: auto; page-break-after: always; }
}`;

export function MindNoteView({ meetingId }: { meetingId: string }) {
  const q = useMindNoteView(meetingId);
  const { run, busy } = useMindAction(meetingId);
  const [prefs, setPrefs] = useMindPrefs(meetingId);
  const reduced = usePrefersReducedMotion();
  const [tab, setTab] = React.useState<Tab>('map');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [speakerFilter, setSpeakerFilter] = React.useState<Set<string>>(new Set());
  const [search, setSearch] = React.useState('');
  const [presenting, setPresenting] = React.useState(false);
  const [versionsOpen, setVersionsOpen] = React.useState(false);
  const [regenOpen, setRegenOpen] = React.useState(false);
  const [printing, setPrinting] = React.useState(false);
  const [fullscreen, setFullscreen] = React.useState(false);
  const [fitSignal, setFitSignal] = React.useState(0);
  const mapRef = React.useRef<HTMLDivElement>(null);
  const searchId = React.useId();

  React.useEffect(() => {
    const on = () => {
      setFullscreen(!!mapRef.current && document.fullscreenElement === mapRef.current);
      setFitSignal((x) => x + 1);
    };
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  React.useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    const t = requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
    return () => {
      cancelAnimationFrame(t);
      window.removeEventListener('afterprint', done);
    };
  }, [printing]);

  const view = q.data;
  const content = view?.mindnote?.current.content ?? null;
  const layout: MindLayout = prefs.layout ?? content?.layout ?? 'horizontal';
  const theme: MindTheme = prefs.theme ?? content?.theme ?? 'calm';
  const speakers = React.useMemo(() => view?.speakers ?? {}, [view?.speakers]);

  const searchMatches = React.useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s || !content) return null;
    return new Set(content.nodes.filter((n) => n.kind !== 'root' && `${nodeText(n.label, speakers)} ${nodeText(n.detail, speakers)}`.toLowerCase().includes(s)).map((n) => n.id));
  }, [search, content, speakers]);
  const pinnedIds = React.useMemo(() => new Set((view?.pins ?? []).map((p) => p.resolvedNodeId).filter((x): x is string => !!x)), [view?.pins]);
  const kids = React.useMemo(() => (content ? buildChildren(content) : new Map()), [content]);
  const nodeSpeakers = React.useMemo(() => [...new Set((content?.nodes ?? []).flatMap((n) => n.speakerIds))], [content]);
  const selected = content?.nodes.find((n) => n.id === selectedId) ?? null;

  const showOnMap = React.useCallback((id: string) => {
    setTab('map');
    setSelectedId(id);
  }, []);

  if (q.isLoading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-[420px] w-full rounded-[20px]" />
      </div>
    );
  }
  if (q.isError || !view) {
    return (
      <Banner tone="danger" title="The MindNote could not be loaded" action={<Button size="sm" onClick={() => void q.refetch()}>Retry</Button>}>
        Check your connection and try again.
      </Banner>
    );
  }

  const mn = view.mindnote;
  const canGenerate = view.ai.available && view.meeting.hasTranscript && !view.meeting.localOnly;
  const jobActive = !!view.job && ['pending', 'running'].includes(view.job.status);
  const isPublished = !!mn && mn.publishedVersionId === mn.current.meta.id;

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await mapRef.current?.requestFullscreen();
    } catch {
      /* Fullscreen not allowed in this browser context */
    }
  };

  return (
    <div className="space-y-5">
      <AiNotConfiguredBanner ai={view.ai} />
      {view.meeting.localOnly && <LocalOnlyBanner />}
      {!view.meeting.hasTranscript && !view.meeting.localOnly && (
        <Banner tone="info" title="No transcript yet">
          A MindNote is built from the transcript once it is ready.
        </Banner>
      )}
      <AiJobBanner job={view.job} label="MindNote" onChanged={() => void q.refetch()} />
      {mn?.pending && (
        <Banner
          tone="info"
          title="A regenerated MindNote is ready"
          action={
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="primary" loading={busy === 'use-pending'} onClick={() => run('use-pending', () => post(`/api/meetings/${meetingId}/mindnote/versions/${mn.pending!.id}/use`, { expectedCurrentVersionId: mn.current.meta.id }), 'Switched to the regenerated version')}>
                Use it
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setVersionsOpen(true)}>
                Compare in versions
              </Button>
            </div>
          }
        >
          Your current version has your edits, so it was not replaced. Your edits stay in history either way.
        </Banner>
      )}

      {!mn || !content ? (
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-xl">
              <div className="flex size-11 items-center justify-center rounded-full bg-lavender text-fg" aria-hidden>
                <Network className="size-5" />
              </div>
              <h2 className="mt-3 text-[18px] font-semibold text-fg">Turn this meeting into a MindNote</h2>
              <p className="mt-1.5 text-[14px] text-fg-2">
                A visual, audio-linked map of topics, decisions, actions and questions. Every node links back to the moment it was said, and nothing is invented.
              </p>
            </div>
            <div className="w-full lg:max-w-sm">
              {canGenerate ? (
                jobActive ? (
                  <p className="text-[14px] text-fg-2">Your MindNote is being built…</p>
                ) : (
                  <GenerateControls meetingId={meetingId} view={view} run={run} busy={busy} />
                )
              ) : (
                <p className="text-[13.5px] text-fg-2">Generation is unavailable until the issue above is resolved.</p>
              )}
            </div>
          </div>
        </Card>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-fg-2">
              {isPublished ? <Pill tone="success">Published · read-only sharing</Pill> : <Pill icon={<Lock className="size-3" aria-hidden />}>Private</Pill>}
              <span>
                v{mn.current.meta.versionNo} · {content.templateName} · {Math.max(0, content.nodes.length - 1)} nodes · {formatDateTime(mn.current.meta.createdAt)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canGenerate && (
                <Button size="sm" variant="secondary" icon={<RefreshCw className="size-4" aria-hidden />} disabled={jobActive} onClick={() => setRegenOpen(true)}>
                  Regenerate
                </Button>
              )}
              <VersionsMenu meetingId={meetingId} view={view} run={run} busy={busy} open={versionsOpen} onOpenChange={setVersionsOpen} />
              <ExportMenu content={content} layout={layout} theme={theme} speakers={speakers} sharedSpeakers={view.sharedSpeakers} title={view.meeting.title} onPrint={() => setPrinting(true)} />
              <Button size="sm" variant="primary" icon={<Presentation className="size-4" aria-hidden />} onClick={() => setPresenting(true)}>
                Present
              </Button>
            </div>
          </div>

          <SegmentedTabs<Tab>
            ariaLabel="MindNote views"
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'map', label: 'Mind Map' },
              { value: 'timeline', label: 'Timeline' },
              { value: 'evidence', label: 'Evidence Explorer' },
              { value: 'evolution', label: 'Discussion Evolution', count: content.evolutions.length },
              { value: 'pins', label: 'My Pins', count: view.pins.length },
            ]}
          />

          {tab !== 'pins' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label htmlFor={searchId} className="sr-only">
                  Search this MindNote
                </label>
                <div className="relative w-full sm:max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-3" aria-hidden />
                  <Input id={searchId} type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search this MindNote" className="pl-9" />
                </div>
                {searchMatches && (
                  <p className="text-[13px] text-fg-2" aria-live="polite">
                    {searchMatches.size} matching node{searchMatches.size === 1 ? '' : 's'} ·{' '}
                    <Link className="text-accent-fg underline underline-offset-2" href={`/search?q=${encodeURIComponent(search.trim())}`}>
                      Search all meetings
                    </Link>
                  </p>
                )}
              </div>
              {nodeSpeakers.length > 0 && (
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by speaker">
                  <span className="text-[12.5px] text-fg-2">Speakers:</span>
                  {nodeSpeakers.map((s) => (
                    <Chip
                      key={s}
                      selected={speakerFilter.has(s)}
                      onClick={() =>
                        setSpeakerFilter((cur) => {
                          const next = new Set(cur);
                          if (next.has(s)) next.delete(s);
                          else next.add(s);
                          return next;
                        })
                      }
                    >
                      {speakers[s]?.label ?? 'Unknown speaker'}
                    </Chip>
                  ))}
                  {speakerFilter.size > 0 && (
                    <Button size="sm" variant="ghost" onClick={() => setSpeakerFilter(new Set())}>
                      Clear
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'map' && (
            <div ref={mapRef} className={cn('relative flex flex-col gap-3 bg-canvas lg:flex-row', fullscreen && 'h-screen p-3')}>
              <div className={cn('relative min-h-[420px] flex-1 overflow-hidden rounded-[20px] border border-divider', fullscreen ? 'h-full' : 'h-[62vh]')}>
                <div className="absolute right-3 top-3 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-divider bg-surface/95 p-1.5 shadow-[var(--shadow-soft)]">
                  <Select aria-label="Layout" className="h-9 w-auto text-[13px]" value={layout} onChange={(e) => setPrefs({ layout: e.target.value as MindLayout })}>
                    {(Object.keys(LAYOUT_LABEL) as MindLayout[]).map((l) => (
                      <option key={l} value={l}>
                        {LAYOUT_LABEL[l]}
                      </option>
                    ))}
                  </Select>
                  <Select aria-label="Theme" className="h-9 w-auto text-[13px]" value={theme} onChange={(e) => setPrefs({ theme: e.target.value as MindTheme })}>
                    {(Object.keys(THEME_LABEL) as MindTheme[]).map((t) => (
                      <option key={t} value={t}>
                        {THEME_LABEL[t]}
                      </option>
                    ))}
                  </Select>
                  <IconButton size="sm" label={fullscreen ? 'Exit full screen' : 'Enter full screen'} onClick={() => void toggleFullscreen()}>
                    {fullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
                  </IconButton>
                </div>
                <MindMapCanvas
                  content={content}
                  layout={layout}
                  theme={theme}
                  speakers={speakers}
                  pinnedIds={pinnedIds}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  speakerFilter={speakerFilter}
                  searchMatches={searchMatches}
                  reducedMotion={reduced}
                  fitSignal={fitSignal}
                />
              </div>
              {selected && (
                <aside
                  aria-label="Node details"
                  className="fixed inset-x-0 bottom-0 z-40 max-h-[65dvh] overflow-hidden rounded-t-[24px] border-t border-divider bg-surface shadow-[var(--shadow-soft)] lg:static lg:z-auto lg:max-h-none lg:w-[340px] lg:shrink-0 lg:rounded-[20px] lg:border lg:shadow-none"
                >
                  <NodePanel meetingId={meetingId} node={selected} view={view} childNodes={kids.get(selected.id) ?? []} run={run} busy={busy} onClose={() => setSelectedId(null)} onSelect={setSelectedId} />
                </aside>
              )}
            </div>
          )}
          {tab === 'map' && !selected && <p className="text-[12.5px] text-fg-2">Select a node to see its transcript moments, pin it, add a private note or edit it. Tab moves between nodes; Enter opens one.</p>}
          {tab === 'timeline' && <TimelineView meetingId={meetingId} content={content} speakers={speakers} speakerFilter={speakerFilter} searchMatches={searchMatches} onShowOnMap={showOnMap} />}
          {tab === 'evidence' && <EvidenceExplorer meetingId={meetingId} content={content} view={view} searchMatches={searchMatches} onShowOnMap={showOnMap} />}
          {tab === 'evolution' && <EvolutionView meetingId={meetingId} content={content} view={view} onShowOnMap={showOnMap} />}
          {tab === 'pins' && <PinsView meetingId={meetingId} view={view} content={content} run={run} busy={busy} onShowOnMap={showOnMap} />}

          {presenting && <PresentationMode meetingId={meetingId} content={content} speakers={speakers} onClose={() => setPresenting(false)} />}
          {regenOpen && <RegenerateDialog open={regenOpen} onClose={() => setRegenOpen(false)} meetingId={meetingId} view={view} run={run} busy={busy} />}

          {printing && (
            <>
              <style>{PRINT_CSS}</style>
              <div id="mindnote-print" className="hidden print:block">
                <h1 className="mb-4 font-serif text-[24px] font-semibold">{view.meeting.title} — MindNote</h1>
                <div dangerouslySetInnerHTML={{ __html: toSvg(content, { labelFor: (id) => speakers[id]?.label, title: view.meeting.title, theme, layout: layoutMindNote(content, layout) }) }} />
                <NotesMarkdown markdown={toMarkdown(content, { labelFor: (id) => speakers[id]?.label, title: view.meeting.title })} />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
