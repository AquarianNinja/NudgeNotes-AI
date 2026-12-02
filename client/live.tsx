'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Live updates over SSE (one EventSource per tab). Components subscribe by event type.
 * Default behaviour invalidates the TanStack Query cache keys related to the event, which
 * gives silent refresh (APP02-F015). Editors with unsaved changes must not auto-apply updates —
 * they subscribe and show their own "updated elsewhere" prompt instead.
 */
type Listener = (data: Record<string, unknown>) => void;
const LiveCtx = React.createContext<{ subscribe: (type: string, fn: Listener) => () => void; connected: boolean }>({
  subscribe: () => () => {},
  connected: false,
});

const EVENT_TYPES = [
  'job.updated',
  'meeting.updated',
  'artifact.updated',
  'notification.created',
  'chat.message',
  'chat.updated',
  'recording.updated',
  'share.updated',
];

export function LiveProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const listeners = React.useRef(new Map<string, Set<Listener>>());
  const [connected, setConnected] = React.useState(false);

  React.useEffect(() => {
    const es = new EventSource('/api/events');
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    const handlers = EVENT_TYPES.map((type) => {
      const h = (e: MessageEvent) => {
        let data: Record<string, unknown> = {};
        try {
          data = JSON.parse(e.data);
        } catch {
          /* ignore */
        }
        listeners.current.get(type)?.forEach((fn) => fn(data));
        // Default cache invalidation (silent refresh).
        if (type === 'job.updated') {
          qc.invalidateQueries({ queryKey: ['jobs'] });
          if (data.meetingId) qc.invalidateQueries({ queryKey: ['meeting', data.meetingId] });
        } else if (type === 'meeting.updated') {
          qc.invalidateQueries({ queryKey: ['meetings'] });
          if (data.meetingId) qc.invalidateQueries({ queryKey: ['meeting', data.meetingId] });
        } else if (type === 'artifact.updated' && data.meetingId) {
          qc.invalidateQueries({ queryKey: ['meeting', data.meetingId] });
        } else if (type === 'notification.created') {
          qc.invalidateQueries({ queryKey: ['notifications'] });
          qc.invalidateQueries({ queryKey: ['me'] });
        } else if (type.startsWith('chat.')) {
          qc.invalidateQueries({ queryKey: ['chat'] });
        } else if (type === 'share.updated') {
          qc.invalidateQueries({ queryKey: ['shares'] });
        }
      };
      es.addEventListener(type, h as EventListener);
      return [type, h] as const;
    });
    return () => {
      handlers.forEach(([t, h]) => es.removeEventListener(t, h as EventListener));
      es.close();
    };
  }, [qc]);

  const subscribe = React.useCallback((type: string, fn: Listener) => {
    if (!listeners.current.has(type)) listeners.current.set(type, new Set());
    listeners.current.get(type)!.add(fn);
    return () => listeners.current.get(type)?.delete(fn);
  }, []);

  return <LiveCtx.Provider value={{ subscribe, connected }}>{children}</LiveCtx.Provider>;
}

export function useLive(type: string, fn: Listener) {
  const { subscribe } = React.useContext(LiveCtx);
  const ref = React.useRef(fn);
  // Keep the latest handler without re-subscribing (updated after commit, never during render).
  React.useLayoutEffect(() => {
    ref.current = fn;
  });
  React.useEffect(() => subscribe(type, (d) => ref.current(d)), [subscribe, type]);
}

export function useLiveConnected() {
  return React.useContext(LiveCtx).connected;
}
