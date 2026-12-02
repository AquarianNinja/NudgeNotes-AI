'use client';

import * as React from 'react';
import { listRecordings, onCaptureChange, type LocalRecording } from '@/client/offline/db';
import { ensureUploadAgent, uploadAgent, type AgentSnapshot } from '@/client/offline/uploader';
import { netSnapshot, onNetworkChange } from '@/client/offline/network';
import type { NetSnapshot } from './policy';
import { activeEngines, type EngineSnapshot, type RecorderEngine } from './engine';

/** React bindings for the recorder engine, upload agent and on-device store. */
const noopSub = () => () => {};

export function useEngine(engine: RecorderEngine | null | undefined): EngineSnapshot | null {
  return React.useSyncExternalStore(
    engine ? engine.subscribe : noopSub,
    () => (engine ? engine.getSnapshot() : null),
    () => null,
  );
}

/** The engine recording in this tab right now, if any (to offer "Return to recorder"). */
export function useActiveEngine() {
  const [engine, setEngine] = React.useState<RecorderEngine | undefined>(undefined);
  React.useEffect(() => {
    const pick = () => setEngine(activeEngines()[0]);
    pick();
    const t = setInterval(pick, 1500);
    return () => clearInterval(t);
  }, []);
  return [engine, useEngine(engine)] as const;
}

export function useUploadAgent(): AgentSnapshot {
  React.useEffect(() => {
    ensureUploadAgent();
  }, []);
  return React.useSyncExternalStore(
    (fn) => uploadAgent.subscribe(fn),
    () => uploadAgent.snapshot(),
    () => uploadAgent.snapshot(),
  );
}

export function useLocalRecordings(ownerId: string) {
  const [items, setItems] = React.useState<LocalRecording[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  React.useEffect(() => {
    let alive = true;
    const load = () =>
      listRecordings(ownerId)
        .then((r) => alive && setItems(r))
        .catch(() => {
          if (alive) {
            setError('This browser does not allow on-device storage here (private browsing?). Recording needs it to keep audio safe.');
            setItems([]);
          }
        });
    void load();
    const off = onCaptureChange(() => void load());
    const t = setInterval(load, 5_000);
    return () => {
      alive = false;
      off();
      clearInterval(t);
    };
  }, [ownerId]);
  return { items, error };
}

const SERVER_NET: NetSnapshot = { online: true, type: null, saveData: false, typeSupported: false };
let cachedNet: NetSnapshot = SERVER_NET;
function readNet() {
  const s = netSnapshot();
  if (s.online !== cachedNet.online || s.type !== cachedNet.type || s.saveData !== cachedNet.saveData || s.typeSupported !== cachedNet.typeSupported) cachedNet = s;
  return cachedNet;
}

export function useNetwork(): NetSnapshot {
  return React.useSyncExternalStore(onNetworkChange, readNet, () => SERVER_NET);
}

/** Ticking clock for countdowns. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}
