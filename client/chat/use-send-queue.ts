'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiClientError, post } from '@/lib/api';
import { SendQueue, type QueuedMessage, type SendResult } from './send-queue';
import { outboxStore, storageIsPersistent } from './storage';

/**
 * One send queue per tab. Messages are queued first (IndexedDB), then sent; on failure they stay
 * queued and are retried when the browser comes back online, on a timer, and on next load.
 * 4xx answers (blocked, not a member, too long) are permanent; network errors, 408, 429 and 5xx retry.
 */
async function sendOne(m: QueuedMessage): Promise<SendResult> {
  try {
    await post(`/api/chat/conversations/${m.conversationId}/messages`, { clientMsgId: m.clientMsgId, body: m.body, mentions: m.mentions });
    return { status: 'sent' };
  } catch (err) {
    if (err instanceof ApiClientError && err.status >= 400 && err.status < 500 && err.status !== 408 && err.status !== 429) {
      return { status: 'rejected', reason: err.message };
    }
    throw err;
  }
}

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

let singleton: SendQueue | null = null;
function queue() {
  singleton ??= new SendQueue(outboxStore, sendOne);
  return singleton;
}

export function useSendQueue(conversationId?: string) {
  const qc = useQueryClient();
  const q = queue();
  const [pending, setPending] = React.useState<QueuedMessage[]>([]);
  const [persistent, setPersistent] = React.useState(true);
  const online = React.useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);

  const flush = React.useCallback(async () => {
    await q.flush();
    qc.invalidateQueries({ queryKey: ['chat'] });
  }, [q, qc]);

  React.useEffect(() => {
    let alive = true;
    const load = () =>
      q.list(conversationId).then((list) => {
        if (alive) setPending(list);
      });
    void storageIsPersistent().then((p) => {
      if (alive) setPersistent(p);
    });
    const unsub = q.subscribe(() => void load());
    void load();
    void flush();
    const onOnline = () => void flush();
    window.addEventListener('online', onOnline);
    const timer = window.setInterval(() => void flush(), 20_000);
    return () => {
      alive = false;
      unsub();
      window.removeEventListener('online', onOnline);
      window.clearInterval(timer);
    };
  }, [q, conversationId, flush]);

  const send = React.useCallback(
    async (input: { conversationId: string; body: string; mentions?: string[] }) => {
      await q.enqueue(input);
      await flush();
    },
    [q, flush],
  );

  return {
    pending,
    persistent,
    online,
    send,
    retry: (id: string) => q.retry(id).then(() => qc.invalidateQueries({ queryKey: ['chat'] })),
    discard: (id: string) => q.discard(id),
  };
}
