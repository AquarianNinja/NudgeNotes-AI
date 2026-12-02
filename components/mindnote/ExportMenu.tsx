'use client';

/**
 * MindNote export (UF-01): PNG, SVG, PDF (print stylesheet), Markdown and editable mind-map formats
 * (FreeMind .mm, OPML). Colours are resolved from the live theme tokens at export time.
 * APP07-F010: when a speaker label is a private contact name, the owner chooses at export time whether the
 * file uses "Speaker N" labels (default) or the contact names.
 */
import * as React from 'react';
import { Download, ChevronDown } from 'lucide-react';
import { Button, Dialog, Menu, useToast } from '@/components/ui';
import type { MindLayout, MindNoteContent, MindNoteViewDTO, MindTheme } from './types';
import { layoutMindNote } from './layout';
import { slug, toFreeMind, toMarkdown, toOpml, toSvg } from './exporters';
import { downloadBlob, downloadText, resolvedTokenColors, svgToPngBlob } from './download';

type LabelFor = (id: string) => string | undefined;

export function ExportMenu({
  content,
  layout,
  theme,
  speakers,
  sharedSpeakers,
  title,
  onPrint,
}: {
  content: MindNoteContent;
  layout: MindLayout;
  theme: MindTheme;
  speakers: MindNoteViewDTO['speakers'];
  /** Recipient-safe labels (private contact names replaced by "Speaker N"). */
  sharedSpeakers?: MindNoteViewDTO['speakers'];
  title: string;
  onPrint: () => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = React.useState(false);
  const [pending, setPending] = React.useState<((labelFor: LabelFor) => unknown) | null>(null);
  const base = slug(`${title}-mindnote`);
  const ownerLabels = React.useCallback<LabelFor>((id) => speakers[id]?.label, [speakers]);
  const sharedLabels = React.useCallback<LabelFor>((id) => (sharedSpeakers ?? speakers)[id]?.label, [sharedSpeakers, speakers]);
  const hasPrivateNames = React.useMemo(
    () => !!sharedSpeakers && Object.keys(speakers).some((id) => sharedSpeakers[id] && sharedSpeakers[id].label !== speakers[id].label),
    [speakers, sharedSpeakers],
  );

  const staticSvg = (labelFor: LabelFor) => {
    const l = layoutMindNote(content, layout);
    const svg = toSvg(content, { labelFor, title, layout: l, theme, colors: resolvedTokenColors() });
    return { svg, l };
  };

  const run = (fn: (labelFor: LabelFor) => unknown) => {
    if (hasPrivateNames) setPending(() => fn);
    else void fn(ownerLabels);
  };

  const items = [
    {
      label: 'Image (PNG)',
      onSelect: () =>
        run(async (labelFor) => {
          setBusy(true);
          try {
            const { svg, l } = staticSvg(labelFor);
            const blob = await svgToPngBlob(svg, Math.round(l.bounds.width + 80), Math.round(l.bounds.height + 104));
            downloadBlob(`${base}.png`, blob);
          } catch {
            toast('Could not create the image. Try SVG instead.', 'danger');
          } finally {
            setBusy(false);
          }
        }),
    },
    { label: 'Vector image (SVG)', onSelect: () => run((labelFor) => downloadText(`${base}.svg`, staticSvg(labelFor).svg, 'image/svg+xml')) },
    { label: 'PDF (print what you see)', onSelect: onPrint },
    'separator' as const,
    { label: 'Markdown outline', onSelect: () => run((labelFor) => downloadText(`${base}.md`, toMarkdown(content, { labelFor, title }), 'text/markdown')) },
    { label: 'FreeMind map (.mm)', onSelect: () => run((labelFor) => downloadText(`${base}.mm`, toFreeMind(content, { labelFor, title }), 'application/x-freemind')) },
    { label: 'OPML outline', onSelect: () => run((labelFor) => downloadText(`${base}.opml`, toOpml(content, { labelFor, title }), 'text/x-opml')) },
  ];

  const choose = (labelFor: LabelFor) => {
    const fn = pending;
    setPending(null);
    if (fn) void fn(labelFor);
  };

  return (
    <>
      <Menu
        trigger={(p) => (
          <Button size="sm" variant="secondary" icon={<Download className="size-4" aria-hidden />} loading={busy} {...p}>
            Export <ChevronDown className="size-3.5" aria-hidden />
          </Button>
        )}
        items={items.map((it) => (it === 'separator' ? it : { label: it.label, onSelect: () => void it.onSelect() }))}
      />
      <Dialog
        open={!!pending}
        onClose={() => setPending(null)}
        size="sm"
        title="Speaker names in this file"
        description="Some speakers are named from your private contacts. Exported files can be passed on, so choose what they show."
        footer={
          <>
            <Button variant="ghost" onClick={() => choose(ownerLabels)}>
              Include contact names
            </Button>
            <Button variant="primary" onClick={() => choose(sharedLabels)}>
              Use “Speaker N” labels
            </Button>
          </>
        }
      />
    </>
  );
}
