'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AudioLines, Headphones } from 'lucide-react';
import { api, ApiClientError } from '@/lib/api';
import { useLive } from '@/client/live';
import { Banner, Card, CardHeader, Chip, EmptyState, Skeleton } from '@/components/ui';
import { AudioPlayer, type AudioPlayerHandle } from '@/components/audio/AudioPlayer';
import { Waveform } from '@/components/audio/Waveform';
import { ChannelList } from '@/components/audio/ChannelList';
import { EnhancementStudio } from '@/components/audio/EnhancementStudio';
import { isPlayable, type MediaAsset, type MediaSummary } from '@/components/audio/types';

/**
 * Meeting → Audio tab (CS-06): player over HTTP Range streaming, precomputed waveform, channel list
 * (APP01-F020), and the Audio Enhancement Studio with Before/After comparison (APP09-F001 Part A).
 */
export function AudioWorkspace({ meetingId }: { meetingId: string }) {
  const qc = useQueryClient();
  const key = ['meeting', meetingId, 'media'] as const;
  const q = useQuery({
    queryKey: key,
    queryFn: () => api<MediaSummary>(`/api/media/meetings/${meetingId}`),
    refetchInterval: (query) => {
      const job = (query.state.data as MediaSummary | undefined)?.job;
      return job && ['pending', 'running'].includes(job.status) ? 2000 : false;
    },
  });
  useLive('meeting.updated', (d) => {
    if (d.meetingId === meetingId) void qc.invalidateQueries({ queryKey: key });
  });

  const player = React.useRef<AudioPlayerHandle>(null);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [currentMs, setCurrentMs] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const pendingSeek = React.useRef<{ ms: number; play: boolean } | null>(null);

  const data = q.data;
  const allAssets = React.useMemo<MediaAsset[]>(() => (data ? [...data.channels.flatMap((c) => c.assets), ...data.unassigned] : []), [data]);
  const playable = React.useMemo(() => allAssets.filter(isPlayable), [allAssets]);

  // Default selection: first channel's standard (canonical) audio, else any playable file.
  const fallbackId = React.useMemo(() => {
    if (!data) return null;
    for (const c of data.channels) {
      const canon = c.assets.find((a) => a.role === 'canonical');
      if (canon) return canon.id;
    }
    return (playable.find((a) => a.role === 'canonical') ?? playable.find((a) => a.role !== 'original') ?? playable[0])?.id ?? null;
  }, [data, playable]);
  const activeId = selectedId && allAssets.some((a) => a.id === selectedId) ? selectedId : fallbackId;
  const active = allAssets.find((a) => a.id === activeId) ?? null;

  // Before/After pair for the active channel: canonical (original sound) ↔ latest enhanced copy.
  const pair = React.useMemo(() => {
    if (!active) return null;
    const canon = active.role === 'enhanced' ? allAssets.find((a) => a.id === active.parentAssetId) : active.role === 'canonical' ? active : null;
    if (!canon) return null;
    const enhanced = allAssets.filter((a) => a.role === 'enhanced' && a.parentAssetId === canon.id).sort((a, b) => b.createdAt - a.createdAt)[0];
    return enhanced ? { original: canon, enhanced } : null;
  }, [active, allAssets]);

  React.useEffect(() => {
    if (pendingSeek.current && player.current) {
      player.current.seek(pendingSeek.current.ms, pendingSeek.current.play);
      pendingSeek.current = null;
    }
  }, [activeId]);

  /** Switch file but keep the playback position (Before/After comparison). */
  const switchTo = (a: MediaAsset, atMs?: number) => {
    if (a.id === activeId) {
      if (atMs !== undefined) player.current?.seek(atMs, playing);
      return;
    }
    pendingSeek.current = { ms: atMs ?? player.current?.currentMs() ?? currentMs, play: playing };
    setSelectedId(a.id);
  };

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-4" aria-busy>
        <Skeleton className="h-28 w-full rounded-[20px]" />
        <Skeleton className="h-64 w-full rounded-[20px]" />
      </div>
    );
  }
  if (q.isError || !data) {
    return (
      <Banner tone="danger" title="Audio could not be loaded">
        {q.error instanceof ApiClientError ? q.error.message : 'Please try again.'}
      </Banner>
    );
  }
  if (!playable.length) {
    return (
      <EmptyState
        icon={<AudioLines className="size-5" aria-hidden />}
        title="No audio yet"
        description="Audio appears here once the recording is saved or the import is converted."
      />
    );
  }

  const activeName = active?.role === 'enhanced' ? (active.label ?? 'Enhanced version') : active?.role === 'original' ? 'Original file' : 'Meeting audio';
  const channelOf = (a: MediaAsset | null) => (a?.channelId ? data.channels.find((c) => c.id === a.channelId)?.label : undefined);

  return (
    <div className="flex flex-col gap-6">
      <Card as="section" aria-label="Player">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Headphones className="size-4 text-fg-2" aria-hidden />
              {activeName}
              {channelOf(active) && data.channels.length > 1 && <span className="text-[13px] font-normal text-fg-2">· {channelOf(active)}</span>}
            </span>
          }
          subtitle={focused ? 'Focused Listening is on — playback only, nothing is saved.' : undefined}
          actions={
            pair ? (
              <div role="group" aria-label="Compare before and after" className="flex gap-1.5">
                <Chip selected={active?.id === pair.original.id} onClick={() => switchTo(pair.original)}>
                  Original
                </Chip>
                <Chip selected={active?.id === pair.enhanced.id} onClick={() => switchTo(pair.enhanced)}>
                  Enhanced
                </Chip>
              </div>
            ) : undefined
          }
        />
        <div className="flex flex-col gap-4 px-5 pb-5 pt-4">
          {active && (
            <AudioPlayer
              ref={player}
              assetId={active.id}
              durationMs={active.durationMs}
              label={activeName}
              onTime={setCurrentMs}
              onPlayingChange={setPlaying}
              focusedListening={focused}
              showWaveform={active.mime === 'audio/wav' || active.hasPeaks}
            />
          )}
          {pair && (
            <div className="flex flex-col gap-3 rounded-2xl bg-surface-2 p-3">
              <p className="text-[12.5px] text-fg-2">Before / After — switching keeps your place, so you can compare the same moment.</p>
              {[
                { a: pair.original, name: 'Original (before)' },
                { a: pair.enhanced, name: `${pair.enhanced.label ?? 'Enhanced'} (after)` },
              ].map(({ a, name }) => (
                <div key={a.id} className="flex flex-col gap-1">
                  <span className={active?.id === a.id ? 'text-[12.5px] font-medium text-fg' : 'text-[12.5px] text-fg-2'}>
                    {name}
                    {active?.id === a.id && ' · playing'}
                  </span>
                  <Waveform
                    assetId={a.id}
                    durationMs={a.durationMs ?? pair.original.durationMs ?? 0}
                    currentMs={currentMs}
                    label={`Seek in ${name}`}
                    height={36}
                    tone={a.role === 'enhanced' ? 'recording' : 'accent'}
                    onSeek={(ms) => switchTo(a, ms)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <Card as="section" aria-label="Channels" className="h-fit">
          <CardHeader title="Channels and files" subtitle="Each microphone or device is its own channel, transcribed separately and merged in order." />
          <div className="px-3 pb-4 pt-3">
            <ChannelList channels={data.channels} unassigned={data.unassigned} selectedAssetId={activeId} onSelect={(a) => switchTo(a, 0)} />
          </div>
        </Card>
        <EnhancementStudio meetingId={meetingId} data={data} focusedListening={focused} onFocusedListeningChange={setFocused} />
      </div>
    </div>
  );
}
