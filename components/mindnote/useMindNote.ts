'use client';

/**
 * MindNote client data + actions (UF-01). Query key ['meeting', id, 'mindnote'] so live artifact/job events
 * (invalidating ['meeting', id]) refresh it silently; polls while a generation is pending/running.
 */
import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiClientError } from '@/lib/api';
import { useToast } from '@/components/ui';
import type { MindLayout, MindNode, MindNoteViewDTO, MindTheme } from './types';
import { resolveSpeakerTokens } from '@/components/notes/tokens';

export const mindKey = (meetingId: string) => ['meeting', meetingId, 'mindnote'] as const;

export function useMindNoteView(meetingId: string) {
  return useQuery({
    queryKey: mindKey(meetingId),
    queryFn: () => api<MindNoteViewDTO>(`/api/meetings/${meetingId}/mindnote`),
    refetchInterval: (q) => {
      const s = q.state.data?.job?.status;
      return s === 'pending' || s === 'running' ? 3000 : false;
    },
  });
}

/** Runs a mutation with honest feedback; a 409 means the MindNote changed elsewhere → reload, never overwrite. */
export function useMindAction(meetingId: string) {
  const qc = useQueryClient();
  const toast = useToast();
  const [busy, setBusy] = React.useState<string | null>(null);
  const run = React.useCallback(
    async <T,>(key: string, fn: () => Promise<T>, ok?: string): Promise<T | undefined> => {
      setBusy(key);
      try {
        const r = await fn();
        if (ok) toast(ok, 'success');
        await qc.invalidateQueries({ queryKey: mindKey(meetingId) });
        return r;
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 409 && err.code === 'conflict') {
          toast('This MindNote changed elsewhere. The latest version has been loaded — please redo your change.', 'danger');
          await qc.invalidateQueries({ queryKey: mindKey(meetingId) });
        } else {
          toast(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.', 'danger');
        }
        return undefined;
      } finally {
        setBusy(null);
      }
    },
    [meetingId, qc, toast],
  );
  return { run, busy };
}

export interface MindPrefs {
  layout: MindLayout | null;
  theme: MindTheme | null;
}

/** View preferences are per meeting and per browser — switching layout/theme never creates a version. */
const PREFS_EVENT = 'mindnote-prefs';
function readPref(key: string): string {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}
function subscribePrefs(cb: () => void) {
  window.addEventListener('storage', cb);
  window.addEventListener(PREFS_EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(PREFS_EVENT, cb);
  };
}

export function useMindPrefs(meetingId: string) {
  const key = `mindnote:prefs:${meetingId}`;
  const raw = React.useSyncExternalStore(subscribePrefs, () => readPref(key), () => '');
  const prefs = React.useMemo<MindPrefs>(() => {
    try {
      return raw ? (JSON.parse(raw) as MindPrefs) : { layout: null, theme: null };
    } catch {
      return { layout: null, theme: null };
    }
  }, [raw]);
  const update = React.useCallback(
    (patch: Partial<MindPrefs>) => {
      try {
        const cur = readPref(key);
        const next = { ...(cur ? (JSON.parse(cur) as MindPrefs) : { layout: null, theme: null }), ...patch };
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* storage unavailable — preference applies to nothing persistent */
      }
      window.dispatchEvent(new Event(PREFS_EVENT));
    },
    [key],
  );
  return [prefs, update] as const;
}

function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

export function usePrefersReducedMotion() {
  return React.useSyncExternalStore(subscribeMotion, () => window.matchMedia('(prefers-reduced-motion: reduce)').matches, () => false);
}

export function nodeText(s: string | null | undefined, speakers: MindNoteViewDTO['speakers']) {
  return resolveSpeakerTokens(s ?? '', (id) => speakers[id]?.label, 'a speaker');
}

export function firstEvidenceMs(n: MindNode) {
  return n.evidence.length ? Math.min(...n.evidence.map((e) => e.startMs)) : null;
}
