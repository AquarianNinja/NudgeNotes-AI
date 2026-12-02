'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Download, FileArchive, FileAudio, FileText, Eye, Save, ShieldCheck, Scissors, Trash2, Archive, Keyboard } from 'lucide-react';
import { api, ApiClientError } from '@/lib/api';
import { Banner, Button, Card, CardHeader, Chip, Field, Input, InsetGroup, InsetRow, Pill, SegmentedTabs, Select, Skeleton, Switch, useToast } from '@/components/ui';
import { copyRich } from './clipboard';
import { downloadFile } from './download';
import { useCopyShortcut } from './useCopyShortcut';
import { SendToApps } from './SendToApps';
import { IdentityWarning } from '@/components/speakers/IdentityWarning';

/**
 * Export tab (APP01-F023 + F023.1/.2/.4, APP02-F024). Every download is free on every plan.
 * Privacy defaults: My Thoughts OFF, "(You)" labels OFF, contact-only names need an explicit choice
 * at export time (APP07-F010; default from settings — OQ-39), Key moments ON only for yourself.
 */
type Fmt = string;
interface Info {
  meeting: { id: string; title: string; startedAt: number | null };
  formats: { audio: Fmt[]; transcript: Fmt[]; notes: Fmt[]; document: Fmt[] };
  availability: { audio: boolean; audioChannels: number; converter: boolean; transcript: boolean; notes: boolean };
  transcriptVersions: { id: string; number: number; origin: string; label: string | null; createdAt: number }[];
  contactNames: { ownerOnlyLabels: boolean; default: 'ask' | 'speaker_n' };
  bookmarks: number;
  thoughts: number;
  prefs: Prefs;
  free: boolean;
}
interface PackageSel {
  audio: Fmt[];
  transcript: Fmt[];
  notes: Fmt[];
  document: Fmt[];
}
interface Prefs {
  fileNamePattern: string;
  includeNames: boolean;
  includeTimestamps: boolean;
  paragraphs: boolean;
  youLabels: boolean;
  transcriptVersion: 'corrected' | 'original';
  audience: 'me' | 'others';
  package: PackageSel;
}

const LABEL: Record<string, string> = {
  mp3: 'MP3',
  wav: 'WAV',
  m4a: 'M4A',
  flac: 'FLAC',
  original: 'Original',
  pdf: 'PDF',
  docx: 'Word',
  txt: 'Text',
  md: 'Markdown',
  csv: 'CSV',
  json: 'JSON',
  srt: 'SRT',
  vtt: 'WebVTT',
  xlsx: 'Excel',
  html: 'HTML',
};

const COPY_PARTS = [
  { key: 'info', label: 'Meeting info' },
  { key: 'userNotes', label: 'My notes' },
  { key: 'summary', label: 'Summary' },
  { key: 'notes', label: 'Detailed notes' },
  { key: 'actions', label: 'Action items' },
  { key: 'transcript', label: 'Transcript' },
] as const;

function parseClock(v: string): number | null {
  const t = v.trim();
  if (!t) return null;
  const parts = t.split(':').map(Number);
  if (parts.some((p) => !Number.isFinite(p) || p < 0)) return NaN;
  const secs = parts.reduce((acc, p) => acc * 60 + p, 0);
  return Math.round(secs * 1000);
}

export function ExportStudio({ meetingId }: { meetingId: string }) {
  const info = useQuery({ queryKey: ['meeting', meetingId, 'export'], queryFn: () => api<Info>(`/api/meetings/${meetingId}/export`) });
  if (info.isLoading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-28 w-full rounded-[20px]" />
        <Skeleton className="h-64 w-full rounded-[20px]" />
      </div>
    );
  }
  if (info.error || !info.data) {
    return <Banner tone="danger" title="Export is unavailable">{info.error instanceof Error ? info.error.message : 'This meeting could not be loaded.'}</Banner>;
  }
  return <Studio meetingId={meetingId} d={info.data} />;
}

function Studio({ meetingId, d }: { meetingId: string; d: Info }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [prefs, setPrefs] = React.useState<Prefs>(d.prefs);
  // APP07-F010 / OQ-39: with owner-only labels and setting "ask", nothing is preselected.
  const [contact, setContact] = React.useState<'contact' | 'speaker_n' | null>(!d.contactNames.ownerOnlyLabels || d.contactNames.default === 'speaker_n' ? 'speaker_n' : null);
  const [keyMoments, setKeyMoments] = React.useState<boolean | null>(null);
  const [includeThoughts, setIncludeThoughts] = React.useState(false);
  const [range, setRange] = React.useState({ from: '', to: '' });
  const [copyParts, setCopyParts] = React.useState<string[]>(['info', 'userNotes', 'summary', 'notes', 'transcript']);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [showPreview, setShowPreview] = React.useState(false);

  const audience = prefs.audience;
  const keyMomentsOn = keyMoments ?? audience === 'me';
  const fromMs = parseClock(range.from);
  const toMs = parseClock(range.to);
  const rangeInvalid = Number.isNaN(fromMs) || Number.isNaN(toMs) || (fromMs != null && toMs != null && toMs <= fromMs);
  const needsChoice = d.contactNames.ownerOnlyLabels && !contact;

  const options = React.useMemo(
    () => ({
      contactNames: contact ?? undefined,
      youLabels: prefs.youLabels,
      includeNames: prefs.includeNames,
      includeTimestamps: prefs.includeTimestamps,
      paragraphs: prefs.paragraphs,
      transcriptVersion: prefs.transcriptVersion,
      fromMs: rangeInvalid ? null : fromMs,
      toMs: rangeInvalid ? null : toMs,
      includeThoughts,
      keyMoments: keyMomentsOn,
      audience,
      fileNamePattern: prefs.fileNamePattern,
    }),
    [prefs, contact, includeThoughts, keyMomentsOn, audience, fromMs, toMs, rangeInvalid],
  );

  const preview = useQuery({
    queryKey: ['meeting', meetingId, 'export-preview', options, prefs.package],
    queryFn: () => api<{ files: { name: string; part: string }[]; packageName: string; markdown: string; includesThoughts: boolean }>(`/api/meetings/${meetingId}/export/preview`, { method: 'POST', json: { options, package: prefs.package } }),
    enabled: !needsChoice && !rangeInvalid,
  });

  const savePrefs = useMutation({
    mutationFn: (p: Prefs) => api<{ prefs: Prefs }>('/api/exports/preferences', { method: 'PUT', json: p }),
    onSuccess: () => {
      toast('Saved as your export defaults', 'success');
      void qc.invalidateQueries({ queryKey: ['meeting', meetingId, 'export'] });
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });

  async function download(kind: string, format: string) {
    setBusy(`${kind}:${format}`);
    try {
      const body = kind === 'package' ? { kind, format: 'zip', options, package: prefs.package } : { kind, format, options };
      const r = await downloadFile(`/api/meetings/${meetingId}/export`, body);
      toast(`Downloaded ${r.filename}`, 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Export failed. Please try again.', 'danger');
    } finally {
      setBusy(null);
    }
  }

  const fetchCopy = React.useCallback(
    (parts: string[]) =>
      api<{ markdown: string; html: string; plain: string }>(`/api/meetings/${meetingId}/copy`, {
        method: 'POST',
        json: { parts, includeThoughts, keyMoments: keyMomentsOn, contactNames: contact ?? undefined, youLabels: prefs.youLabels, includeNames: prefs.includeNames, includeTimestamps: prefs.includeTimestamps },
      }).then((r) => ({ html: r.html, plain: r.plain })),
    [meetingId, includeThoughts, keyMomentsOn, contact, prefs],
  );

  async function copyAll(parts = copyParts) {
    if (needsChoice) {
      toast('Choose how private contact names appear first.', 'danger');
      return;
    }
    setBusy('copy');
    const r = await copyRich(fetchCopy(parts)).catch(() => 'failed' as const);
    setBusy(null);
    toast(r === 'failed' ? 'Could not copy. Your browser blocked clipboard access.' : r === 'rich' ? 'Copied with formatting' : 'Copied as text', r === 'failed' ? 'danger' : 'success');
  }

  // APP01-F023.2: Cmd/Ctrl+C on this tab copies the whole meeting when nothing is selected.
  useCopyShortcut({
    enabled: !needsChoice,
    getContent: () => fetchCopy(copyParts),
    onCopied: (r) => toast(r === 'failed' ? 'Could not copy' : 'Meeting copied', r === 'failed' ? 'danger' : 'success'),
  });

  const set = (patch: Partial<Prefs>) => setPrefs((p) => ({ ...p, ...patch }));
  const togglePkg = (group: keyof PackageSel, f: string) =>
    set({ package: { ...prefs.package, [group]: prefs.package[group].includes(f) ? prefs.package[group].filter((x) => x !== f) : [...prefs.package[group], f] } });
  const blocked = needsChoice || rangeInvalid;
  const btn = (kind: string, f: string, disabled = false) => (
    <Button key={f} size="sm" variant="secondary" loading={busy === `${kind}:${f}`} disabled={blocked || disabled || !!busy} onClick={() => void download(kind, f)} aria-label={`Download ${kind} as ${LABEL[f] ?? f}`}>
      {LABEL[f] ?? f}
    </Button>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[17px] font-semibold">Export and copy</h2>
        <Pill tone="success" icon={<ShieldCheck className="size-3.5" aria-hidden />}>
          Free on every plan
        </Pill>
      </div>

      {/* APP07-F011 identity reminder on export screens. */}
      <IdentityWarning meetingId={meetingId} variant="reminder" />

      {d.contactNames.ownerOnlyLabels && (
        <Card className="p-5">
          <fieldset>
            <legend className="text-[15px] font-semibold">Private contact names</legend>
            <p className="mt-1 text-[13px] text-fg-2">Some speakers are named from your private contacts. Choose how they appear in this export.</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              {(
                [
                  ['speaker_n', 'Use “Speaker 1, 2…”', 'Recommended when sharing.'],
                  ['contact', 'Use my contact names', 'Only for yourself.'],
                ] as const
              ).map(([v, label, hint]) => (
                <label key={v} className="flex min-h-11 flex-1 cursor-pointer items-start gap-3 rounded-2xl border border-divider p-3 has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
                  <input type="radio" name="contact-names" className="mt-1 size-4 accent-[var(--accent)]" checked={contact === v} onChange={() => setContact(v)} />
                  <span>
                    <span className="block text-[14px] font-medium">{label}</span>
                    <span className="block text-[12.5px] text-fg-2">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
            {needsChoice && <p className="mt-2 text-[12.5px] text-warning" role="status">Choose an option to enable exports and copying.</p>}
          </fieldset>
        </Card>
      )}

      <Card className="p-5">
        <CardHeader className="px-0 pt-0" title="Quick copy" subtitle="Copy the meeting as Markdown with formatting. Press Ctrl+C or ⌘C on this tab with nothing selected to copy it too." />
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Parts to copy">
          {COPY_PARTS.map((p) => (
            <Chip key={p.key} selected={copyParts.includes(p.key)} onClick={() => setCopyParts((cur) => (cur.includes(p.key) ? cur.filter((x) => x !== p.key) : [...cur, p.key]))}>
              {p.label}
            </Chip>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="primary" icon={<Copy className="size-4" aria-hidden />} loading={busy === 'copy'} disabled={!copyParts.length || needsChoice || !!busy} onClick={() => void copyAll()}>
            Copy All
          </Button>
          <span className="inline-flex items-center gap-1.5 text-[12.5px] text-fg-2">
            <Keyboard className="size-4" aria-hidden /> No “(You)” labels unless you turn them on below.
          </span>
        </div>
      </Card>

      <InsetGroup title="What to include" footer="These options apply to downloads, the package and Copy All.">
        <InsetRow
          label="Who is this for?"
          description="Key moments are on for yourself and off when sharing with others."
          control={
            <SegmentedTabs
              ariaLabel="Audience"
              value={audience}
              onChange={(v) => {
                set({ audience: v });
                setKeyMoments(null);
              }}
              tabs={[
                { value: 'me', label: 'Me' },
                { value: 'others', label: 'Others' },
              ]}
            />
          }
        />
        <InsetRow
          label="Key moments"
          description={d.bookmarks ? `Opening digest from your ${d.bookmarks} bookmark${d.bookmarks === 1 ? '' : 's'} (Word, PDF, Markdown).` : 'No bookmarks in this meeting yet.'}
          control={<Switch label="Include Key moments" checked={keyMomentsOn && d.bookmarks > 0} disabled={!d.bookmarks} onChange={(v) => setKeyMoments(v)} />}
        />
        <InsetRow label="Speaker names" control={<Switch label="Include speaker names" checked={prefs.includeNames} onChange={(v) => set({ includeNames: v })} />} />
        <InsetRow label="Timestamps" control={<Switch label="Include timestamps" checked={prefs.includeTimestamps} onChange={(v) => set({ includeTimestamps: v })} />} />
        <InsetRow label="Merge lines into paragraphs" description="Joins consecutive lines from the same speaker." control={<Switch label="Merge lines into paragraphs" checked={prefs.paragraphs} onChange={(v) => set({ paragraphs: v })} />} />
        <InsetRow label="Keep “(You)” labels" description="Off by default." control={<Switch label="Keep (You) labels" checked={prefs.youLabels} onChange={(v) => set({ youLabels: v })} />} />
        <InsetRow
          htmlFor="export-version"
          label="Transcript version"
          control={
            <Select id="export-version" className="h-10 w-auto min-w-44" value={prefs.transcriptVersion} onChange={(e) => set({ transcriptVersion: e.target.value as Prefs['transcriptVersion'] })}>
              <option value="corrected">Corrected (current)</option>
              <option value="original">Original</option>
            </Select>
          }
        />
        <div className="grid gap-3 px-4 py-3 sm:grid-cols-2">
          <Field label="Section from (m:ss)" htmlFor="export-from" error={Number.isNaN(fromMs) ? 'Use minutes:seconds' : undefined}>
            <Input id="export-from" inputMode="numeric" placeholder="Start" value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
          </Field>
          <Field label="Section to (m:ss)" htmlFor="export-to" error={Number.isNaN(toMs) || (fromMs != null && toMs != null && toMs <= fromMs) ? 'Must be after the start' : undefined}>
            <Input id="export-to" inputMode="numeric" placeholder="End" value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
          </Field>
        </div>
        <InsetRow
          label="Include My Thoughts"
          description={d.thoughts ? `${d.thoughts} private thought${d.thoughts === 1 ? '' : 's'}. Never included unless you turn this on.` : 'No My Thoughts on this meeting.'}
          control={<Switch label="Include My Thoughts" checked={includeThoughts} disabled={!d.thoughts} onChange={setIncludeThoughts} />}
        />
      </InsetGroup>
      {includeThoughts && (
        <Banner tone="warning" title="Private notes will be included">
          My Thoughts are only for you. Check the file before you share it with anyone.
        </Banner>
      )}

      <Card className="p-5">
        <CardHeader className="px-0 pt-0" title="Download" subtitle="Each file downloads straight away." />
        <div className="mt-4 flex flex-col gap-5">
          <section aria-labelledby="dl-audio">
            <h3 id="dl-audio" className="label-caps mb-2 flex items-center gap-1.5">
              <FileAudio className="size-3.5" aria-hidden /> Audio
            </h3>
            {d.availability.audio ? (
              <>
                <div className="flex flex-wrap gap-2">{d.formats.audio.map((f) => btn('audio', f, f !== 'original' && !d.availability.converter))}</div>
                {!d.availability.converter && <p className="mt-2 text-[12.5px] text-fg-2">Conversion isn’t available on this server. The original file can still be downloaded.</p>}
                {d.availability.audioChannels > 1 && <p className="mt-2 text-[12.5px] text-fg-2">Converted files mix all {d.availability.audioChannels} channels on the meeting timeline; Original gives each channel separately.</p>}
              </>
            ) : (
              <p className="text-[13px] text-fg-2">Not created — this meeting has no audio.</p>
            )}
          </section>
          <section aria-labelledby="dl-transcript">
            <h3 id="dl-transcript" className="label-caps mb-2 flex items-center gap-1.5">
              <FileText className="size-3.5" aria-hidden /> Transcript
            </h3>
            {d.availability.transcript ? (
              <div className="flex flex-wrap gap-2">{d.formats.transcript.map((f) => btn('transcript', f))}</div>
            ) : (
              <p className="text-[13px] text-fg-2">Not created — there is no transcript yet.</p>
            )}
          </section>
          <section aria-labelledby="dl-notes">
            <h3 id="dl-notes" className="label-caps mb-2">Summary and detailed notes</h3>
            {d.availability.notes ? (
              <div className="flex flex-wrap gap-2">{d.formats.notes.map((f) => btn('notes', f))}</div>
            ) : (
              <p className="text-[13px] text-fg-2">Not created — no AI notes yet.</p>
            )}
          </section>
          <section aria-labelledby="dl-doc">
            <h3 id="dl-doc" className="label-caps mb-2">Whole meeting in one document</h3>
            <div className="flex flex-wrap gap-2">{d.formats.document.map((f) => btn('document', f))}</div>
          </section>
        </div>
      </Card>

      <Card className="p-5">
        <CardHeader className="px-0 pt-0" title="Complete package (ZIP)" subtitle="Pick formats, name the files your way, and save it as your default." />
        <div className="mt-4 flex flex-col gap-4">
          {(['audio', 'transcript', 'notes', 'document'] as const).map((g) => (
            <div key={g} role="group" aria-label={`${g} formats in the package`}>
              <div className="label-caps mb-2">{g === 'document' ? 'Whole meeting' : g === 'notes' ? 'Notes' : g === 'audio' ? 'Audio' : 'Transcript'}</div>
              <div className="flex flex-wrap gap-2">
                {d.formats[g].map((f) => (
                  <Chip key={f} className="disabled:cursor-not-allowed disabled:opacity-50" selected={prefs.package[g].includes(f)} onClick={() => togglePkg(g, f)} disabled={g === 'audio' && (!d.availability.audio || (f !== 'original' && !d.availability.converter))}>
                    {LABEL[f] ?? f}
                  </Chip>
                ))}
              </div>
            </div>
          ))}
          <Field label="File names" htmlFor="export-pattern" hint="Use {title}, {date}, {time}, {part} and {id}.">
            <Input id="export-pattern" value={prefs.fileNamePattern} maxLength={120} onChange={(e) => set({ fileNamePattern: e.target.value })} />
          </Field>
          <div className="rounded-2xl bg-surface-2 p-3" aria-live="polite">
            <div className="label-caps mb-1.5">Files in the package</div>
            {preview.isFetching && !preview.data ? (
              <Skeleton className="h-4 w-2/3" />
            ) : preview.data?.files.length ? (
              <ul className="flex flex-col gap-1 text-[13px]">
                {preview.data.files.map((f) => (
                  <li key={f.name} className="truncate font-mono text-[12.5px]">
                    {f.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-fg-2">{blocked ? 'Finish the choices above to see the files.' : 'Nothing selected yet.'}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              icon={<FileArchive className="size-4" aria-hidden />}
              loading={busy === 'package:zip'}
              disabled={blocked || !!busy || !Object.values(prefs.package).some((v) => v.length)}
              onClick={() => void download('package', 'zip')}
            >
              Download package
            </Button>
            <Button variant="secondary" icon={<Save className="size-4" aria-hidden />} loading={savePrefs.isPending} onClick={() => savePrefs.mutate(prefs)}>
              Save as my defaults
            </Button>
            <Button variant="ghost" icon={<Eye className="size-4" aria-hidden />} aria-expanded={showPreview} onClick={() => setShowPreview((s) => !s)}>
              {showPreview ? 'Hide preview' : 'Preview document'}
            </Button>
          </div>
          {showPreview && (
            <div className="max-h-[420px] overflow-auto rounded-2xl border border-divider bg-canvas p-4">
              {preview.data ? (
                <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed text-fg select-text">{preview.data.markdown}</pre>
              ) : (
                <Skeleton className="h-24 w-full" />
              )}
            </div>
          )}
        </div>
      </Card>

      <SendToApps meetingId={meetingId} />

      <Card className="p-5">
        <CardHeader className="px-0 pt-0" title="More data controls" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href={`/meetings/${meetingId}/redact`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-divider px-4 text-[14px] hover:bg-surface-2">
            <Scissors className="size-4" aria-hidden /> Redact sensitive content
          </Link>
          <Link href="/recently-discarded" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-divider px-4 text-[14px] hover:bg-surface-2">
            <Trash2 className="size-4" aria-hidden /> Recently Discarded
          </Link>
          <Link href="/settings/privacy#archive" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-divider px-4 text-[14px] hover:bg-surface-2">
            <Archive className="size-4" aria-hidden /> Export all my data
          </Link>
        </div>
        <p className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] text-fg-2">
          <Download className="size-3.5" aria-hidden /> Files you download leave the app. Later redaction or deletion cannot recall them.
        </p>
      </Card>
    </div>
  );
}
