'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Cloud, Download, HardDrive, KeyRound, Laptop } from 'lucide-react';
import { api, ApiClientError } from '@/lib/api';
import { Banner, Button, ButtonLink, Card, InsetGroup, InsetRow, Pill, Progress, Select, Skeleton } from '@/components/ui';
import { SettingSelect, SettingSwitch } from '@/components/app/SettingControls';
import { useSettings } from '@/components/app/useSettings';
import { cn } from '@/lib/cn';
import { ACCURACY_LABEL, SPEED_LABEL, type EngineDef, type Rating } from '@/client/transcription/engines';
import { getModelState, isModelCached, modelOf, onDeviceSupport, subscribeModels, type ModelState } from '@/client/transcription/whisper-client';
import { prewarmNow } from '@/client/transcription/prewarm';

/**
 * Settings → Transcription & AI (CS-07).
 * APP01-F001 catalogue with plain accuracy/speed ratings and privacy level; APP01-F002 defaults (each meeting
 * can override); APP01-F010 English-only flags + stored language; APP01-F012 model pre-loading.
 * Cloud engines show an honest "not configured" state with a hint — keys are never shown here.
 */
type CatalogueEngine = EngineDef & { status: { configured: boolean; route: 'device' | 'byok' | 'pro' | null; hint: string | null } };
interface EnginesResponse {
  engines: CatalogueEngine[];
  languages: { code: string; label: string }[];
  defaults: { engine: string; liveEngine: string; processing: 'on_device' | 'cloud'; language: string; prewarm: boolean; autoGenerateNotes: boolean };
}

function Meter({ label, value, words }: { label: string; value: Rating; words: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-16 text-[12px] text-fg-2">{label}</span>
      <span role="img" aria-label={`${label}: ${words}, ${value} of 5`} className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} aria-hidden className={cn('size-2 rounded-full', i <= value ? 'bg-accent' : 'bg-divider-strong')} />
        ))}
      </span>
      <span className="text-[12.5px] font-medium text-fg" aria-hidden>
        {words}
      </span>
    </div>
  );
}

function RouteStatus({ e }: { e: CatalogueEngine }) {
  const s = e.status;
  if (s.route === 'device') return <Pill tone="success">Free · runs on this device</Pill>;
  if (s.route === 'byok') return <Pill tone="success">Your key</Pill>;
  if (s.route === 'pro') return <Pill tone="info">App-provided (Pro)</Pill>;
  return <Pill tone="warning">Not configured</Pill>;
}

function EngineCard({ e }: { e: CatalogueEngine }) {
  const device = e.privacy === 'on_device';
  return (
    <Card as="li" className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-[14.5px] font-semibold text-fg">{e.name}</h4>
          <p className="mt-0.5 text-[12.5px] text-fg-2">{e.summary}</p>
        </div>
        <Pill tone={device ? 'success' : 'info'} icon={device ? <Laptop className="size-3" aria-hidden /> : <Cloud className="size-3" aria-hidden />}>
          {device ? 'On this device' : 'Cloud'}
        </Pill>
      </div>
      <div className="flex flex-col gap-1.5">
        <Meter label="Accuracy" value={e.accuracy} words={ACCURACY_LABEL[e.accuracy]} />
        <Meter label="Speed" value={e.speed} words={SPEED_LABEL[e.speed]} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {e.englishOnly ? <Pill>English only</Pill> : <Pill>English in this release</Pill>}
        {e.diarization ? <Pill>Speaker labels</Pill> : <Pill>One speaker per channel</Pill>}
        {e.live && <Pill>Live transcript</Pill>}
        {device && e.downloadMb && <Pill>About {e.downloadMb} MB download</Pill>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <RouteStatus e={e} />
        {!e.status.configured && (
          <ButtonLink href="/settings/keys" size="sm" icon={<KeyRound className="size-3.5" aria-hidden />}>
            Add a key
          </ButtonLink>
        )}
      </div>
      {!e.status.configured && e.status.hint && <p className="text-[12.5px] text-fg-2">{e.status.hint}</p>}
    </Card>
  );
}

const IDLE: ModelState = { status: 'idle', progress: null, device: null, error: null };

/** Model load state from the shared Whisper worker client (stable snapshots for useSyncExternalStore). */
function useModelState(model: string) {
  const subscribe = React.useCallback((notify: () => void) => subscribeModels((m) => m === model && notify()), [model]);
  const snapshot = React.useCallback(() => {
    const s = getModelState(model);
    return s.status === 'idle' && s.progress === null && !s.device && !s.error ? IDLE : s;
  }, [model]);
  return React.useSyncExternalStore(subscribe, snapshot, () => IDLE);
}

const noSubscribe = () => () => {};
let supportCache: ReturnType<typeof onDeviceSupport> | null = null;
const getSupport = () => (supportCache ??= onDeviceSupport());
const SERVER_SUPPORT = { ok: true } as const;

function ModelRow({ e, supported }: { e: CatalogueEngine; supported: boolean }) {
  const model = modelOf(e.id);
  const state = useModelState(model);
  const [cached, setCached] = React.useState<boolean | null>(null);
  React.useEffect(() => {
    let alive = true;
    void isModelCached(e.id).then((c) => alive && setCached(c));
    return () => {
      alive = false;
    };
  }, [e.id, state.status]);
  const loading = state.status === 'loading';
  const ready = state.status === 'ready';
  const status = ready ? `Ready on this device${state.device ? ` (${state.device === 'webgpu' ? 'graphics acceleration' : 'standard'})` : ''}` : cached ? 'Downloaded — prepares in a few seconds' : cached === false ? 'Not downloaded' : 'Checking…';
  return (
    <InsetRow
      label={e.name}
      description={
        <span className="flex flex-col gap-1.5">
          <span aria-live="polite">
            {state.status === 'error' ? (state.error ?? 'The model could not be loaded.') : loading ? `Downloading and preparing${state.progress != null ? ` · ${Math.round(state.progress * 100)}%` : '…'}` : status}
            {e.downloadMb ? ` · about ${e.downloadMb} MB` : ''}
          </span>
          {loading && <Progress value={state.progress} label={`${e.name} download progress`} className="max-w-xs" />}
        </span>
      }
      control={
        <Button size="sm" icon={<Download className="size-3.5" aria-hidden />} disabled={!supported || ready} loading={loading} onClick={() => void prewarmNow(e.id)}>
          {ready ? 'Ready' : 'Download now'}
        </Button>
      }
    />
  );
}

export function EnginesClient() {
  const q = useQuery({ queryKey: ['transcription', 'engines'], queryFn: () => api<EnginesResponse>('/api/transcription/engines') });
  const { settings, save } = useSettings();
  const support = React.useSyncExternalStore(noSubscribe, getSupport, () => SERVER_SUPPORT) as { ok: boolean; reason?: string };
  const ids = React.useId();

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-4" aria-busy>
        <Skeleton className="h-40 w-full rounded-[20px]" />
        <Skeleton className="h-64 w-full rounded-[20px]" />
      </div>
    );
  }
  if (q.isError || !q.data) {
    return (
      <Banner tone="danger" title="Engines could not be loaded">
        {q.error instanceof ApiClientError ? q.error.message : 'Please try again.'}
      </Banner>
    );
  }

  const { engines, languages } = q.data;
  const onDevice = engines.filter((e) => e.privacy === 'on_device');
  const cloud = engines.filter((e) => e.privacy === 'cloud');
  const cloudReady = cloud.filter((e) => e.status.configured);
  const live = engines.filter((e) => e.live);
  const current = {
    engine: (settings?.defaultEngine as string | undefined) ?? q.data.defaults.engine,
    live: (settings?.liveEngine as string | undefined) ?? q.data.defaults.liveEngine,
    processing: ((settings?.defaultProcessing as string | undefined) ?? q.data.defaults.processing) as 'on_device' | 'cloud',
  };
  const label = (e: CatalogueEngine) => `${e.name}${e.status.configured ? '' : ' (not configured)'}`;

  const chooseEngine = (id: string) => {
    const e = engines.find((x) => x.id === id);
    if (!e || !e.status.configured) return;
    // Engine and processing stay consistent (C-07: on-device or cloud).
    save({ defaultEngine: id, defaultProcessing: e.privacy === 'on_device' ? 'on_device' : 'cloud' });
  };
  const chooseProcessing = (p: 'on_device' | 'cloud') => {
    const keep = engines.find((x) => x.id === current.engine);
    const fits = keep && (keep.privacy === 'on_device') === (p === 'on_device') && keep.status.configured;
    const engine = fits ? keep.id : p === 'on_device' ? (onDevice.find((x) => x.id === 'browser-whisper:base.en') ?? onDevice[0])?.id : cloudReady[0]?.id;
    if (!engine) return;
    save({ defaultProcessing: p, defaultEngine: engine });
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="text-[20px] font-semibold tracking-tight text-fg">Transcription engines</h2>
        <p className="mt-1 max-w-2xl text-[13.5px] text-fg-2">
          Choose how meetings are transcribed. On-device engines keep audio in your browser; cloud engines send audio to the provider (for your own keys, your provider&apos;s terms apply).
        </p>
      </div>

      <InsetGroup
        title="Defaults for new meetings"
        footer="Each meeting can use a different engine — pick one when you record, import, or re-transcribe; every run is kept as its own version. Local Only meetings never use cloud engines."
      >
        <InsetRow
          htmlFor={`${ids}-processing`}
          label="Processing"
          description="On this device or in the cloud."
          control={
            <Select id={`${ids}-processing`} className="h-10 w-auto min-w-44" value={current.processing} onChange={(ev) => chooseProcessing(ev.target.value as 'on_device' | 'cloud')}>
              <option value="on_device">On this device</option>
              <option value="cloud" disabled={!cloudReady.length}>
                Cloud{cloudReady.length ? '' : ' (no engine configured)'}
              </option>
            </Select>
          }
        />
        <InsetRow
          htmlFor={`${ids}-engine`}
          label="Default engine"
          description="Used after a recording or import unless you choose another."
          control={
            <Select id={`${ids}-engine`} className="h-10 w-auto min-w-56 max-w-[16rem]" value={current.engine} onChange={(ev) => chooseEngine(ev.target.value)}>
              <optgroup label="On this device">
                {onDevice.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Cloud">
                {cloud.map((e) => (
                  <option key={e.id} value={e.id} disabled={!e.status.configured}>
                    {label(e)}
                  </option>
                ))}
              </optgroup>
            </Select>
          }
        />
        <InsetRow
          htmlFor={`${ids}-live`}
          label="Live transcript while recording"
          description="Shown during the recording and kept as its own version."
          control={
            <Select
              id={`${ids}-live`}
              className="h-10 w-auto min-w-56 max-w-[16rem]"
              value={current.live}
              onChange={(ev) => {
                const e = engines.find((x) => x.id === ev.target.value);
                if (e?.status.configured) save({ liveEngine: e.id });
              }}
            >
              {live.map((e) => (
                <option key={e.id} value={e.id} disabled={!e.status.configured}>
                  {label(e)}
                  {e.privacy === 'on_device' ? ' · on this device' : ' · cloud'}
                </option>
              ))}
            </Select>
          }
        />
        <SettingSelect
          k="defaultLanguage"
          label="Language"
          description="English first — more languages later. Each meeting stores its language."
          options={languages.map((l) => ({ value: l.code, label: l.label }))}
        />
        <SettingSwitch
          k="autoGenerateNotes"
          label="Generate AI notes automatically after transcription"
          description="Runs within your budgets and pauses for your approval above them."
        />
      </InsetGroup>

      <InsetGroup
        title="On-device models"
        footer="Models download once from the Hugging Face model hub and stay in this browser. Pre-loading is skipped when Data Saver is on or the connection is slow."
      >
        <SettingSwitch
          k="prewarmModels"
          label="Pre-load the on-device model"
          description="Prepares the model when your browser is idle and when you open Record, so transcription starts straight away."
        />
        {!support.ok && (
          <div className="px-4 py-3">
            <Banner tone="warning" title="On-device transcription is not available in this browser">
              {support.reason} You can still use a cloud engine.
            </Banner>
          </div>
        )}
        {onDevice.map((e) => (
          <ModelRow key={e.id} e={e} supported={support.ok} />
        ))}
      </InsetGroup>

      <section aria-labelledby={`${ids}-catalogue`} className="flex flex-col gap-3">
        <div className="px-1">
          <h3 id={`${ids}-catalogue`} className="label-caps">
            Engine catalogue
          </h3>
          <p className="mt-1 text-[12.5px] text-fg-2">Ratings are indicative vendor characteristics, not our own benchmarks.</p>
        </div>
        <div className="flex flex-col gap-2">
          <h4 className="flex items-center gap-2 px-1 text-[14px] font-semibold text-fg">
            <HardDrive className="size-4 text-fg-2" aria-hidden /> On this device
          </h4>
          <ul className="grid gap-3 sm:grid-cols-2">
            {onDevice.map((e) => (
              <EngineCard key={e.id} e={e} />
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h4 className="flex items-center gap-2 px-1 text-[14px] font-semibold text-fg">
            <Cloud className="size-4 text-fg-2" aria-hidden /> Cloud
          </h4>
          <ul className="grid gap-3 sm:grid-cols-2">
            {cloud.map((e) => (
              <EngineCard key={e.id} e={e} />
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
