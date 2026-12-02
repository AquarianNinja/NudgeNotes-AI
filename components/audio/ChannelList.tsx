'use client';

import * as React from 'react';
import { AudioLines, Check, FileAudio, Mic, Phone, Bot, User, Upload } from 'lucide-react';
import { Pill } from '@/components/ui';
import { formatBytes, formatClock, formatDuration } from '@/lib/format';
import { cn } from '@/lib/cn';
import { isPlayable, ROLE_LABEL, type MediaAsset, type MediaChannel } from './types';

/**
 * Channel list (APP01-F020 channels; APP09-F001 original kept + enhanced labelled). Each playable audio file
 * is a selectable row; the original file is always listed as kept.
 */
const KIND_ICON: Record<MediaChannel['kind'], React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  mic: Mic,
  phone_mic: Phone,
  bot_mixed: Bot,
  participant: User,
  import: Upload,
};

const KIND_LABEL: Record<MediaChannel['kind'], string> = {
  mic: 'Microphone',
  phone_mic: 'Phone microphone',
  bot_mixed: 'Meeting bot (mixed)',
  participant: 'Participant',
  import: 'Imported file',
};

function assetName(a: MediaAsset) {
  if (a.role === 'enhanced') return a.label ?? 'Enhanced';
  if (a.role === 'original') return 'Original file (kept)';
  return ROLE_LABEL[a.role] ?? a.label ?? a.role;
}

function AssetRow({ a, selected, onSelect }: { a: MediaAsset; selected: boolean; onSelect: (a: MediaAsset) => void }) {
  const playable = isPlayable(a);
  return (
    <li>
      <button
        type="button"
        disabled={!playable}
        aria-pressed={selected}
        onClick={() => onSelect(a)}
        className={cn(
          'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60',
          selected ? 'bg-accent-soft' : 'hover:bg-surface-2',
        )}
      >
        <FileAudio className="size-4 shrink-0 text-fg-2" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-medium text-fg">{assetName(a)}</span>
          <span className="block text-[12px] text-fg-2">
            {a.durationMs ? formatDuration(a.durationMs) : 'Length unknown'} · {formatBytes(a.bytes)}
            {a.sampleRate ? ` · ${Math.round(a.sampleRate / 1000)} kHz` : ''}
          </span>
        </span>
        {a.role === 'enhanced' && <Pill tone="info">Enhanced</Pill>}
        {a.role === 'original' && <Pill>Kept</Pill>}
        {selected && <Check className="size-4 shrink-0 text-accent-fg" aria-label="Playing this file" />}
      </button>
    </li>
  );
}

export function ChannelList({
  channels,
  unassigned,
  selectedAssetId,
  onSelect,
}: {
  channels: MediaChannel[];
  unassigned: MediaAsset[];
  selectedAssetId: string | null;
  onSelect: (a: MediaAsset) => void;
}) {
  const order: Record<string, number> = { canonical: 0, enhanced: 1, original: 2 };
  const sortAssets = (xs: MediaAsset[]) => [...xs].sort((a, b) => (order[a.role] ?? 9) - (order[b.role] ?? 9) || b.createdAt - a.createdAt);
  return (
    <div className="flex flex-col gap-4">
      {channels.map((c) => {
        const Icon = KIND_ICON[c.kind] ?? AudioLines;
        return (
          <section key={c.id} aria-label={c.label} className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2 px-1">
              <Icon className="size-4 text-fg-2" aria-hidden />
              <h4 className="text-[14px] font-semibold text-fg">{c.label}</h4>
              <span className="text-[12px] text-fg-2">
                {KIND_LABEL[c.kind] ?? c.kind}
                {c.durationMs ? ` · ${formatDuration(c.durationMs)}` : ''}
                {c.offsetMs ? ` · starts at ${formatClock(c.offsetMs)}` : ''}
              </span>
            </div>
            {c.assets.length ? (
              <ul className="flex flex-col gap-1">{sortAssets(c.assets).map((a) => <AssetRow key={a.id} a={a} selected={a.id === selectedAssetId} onSelect={onSelect} />)}</ul>
            ) : (
              <p className="px-1 text-[12.5px] text-fg-2">No audio for this channel yet.</p>
            )}
          </section>
        );
      })}
      {unassigned.length > 0 && (
        <section aria-label="Other audio files" className="flex flex-col gap-1.5">
          <h4 className="px-1 text-[14px] font-semibold text-fg">{channels.length ? 'Other files' : 'Audio files'}</h4>
          <ul className="flex flex-col gap-1">{sortAssets(unassigned).map((a) => <AssetRow key={a.id} a={a} selected={a.id === selectedAssetId} onSelect={onSelect} />)}</ul>
        </section>
      )}
      <p className="px-1 text-[12.5px] text-fg-2">The original audio is always kept. Enhanced versions are separate, labelled files.</p>
    </div>
  );
}
