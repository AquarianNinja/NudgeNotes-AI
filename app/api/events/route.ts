import type { NextRequest } from 'next/server';
import { currentUser } from '@/server/services/cs01-identity/auth';
import { bus, eventsSince, latestEventId } from '@/server/lib/events';

/**
 * Per-user Server-Sent Events stream. Resumes from Last-Event-ID (persisted event_log), keep-alive
 * every 15 s, stops on client abort. Carries processing progress, chat, notifications and silent
 * note refresh (APP02-F015).
 */
export async function GET(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return new Response('Unauthorized', { status: 401 });
  const headerId = Number(req.headers.get('last-event-id') ?? req.nextUrl.searchParams.get('lastEventId') ?? NaN);
  let cursor = Number.isFinite(headerId) ? headerId : latestEventId(user.id);
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      const send = (chunk: string) => {
        if (!closed) controller.enqueue(encoder.encode(chunk));
      };
      const flush = () => {
        const rows = eventsSince(user.id, cursor);
        for (const r of rows) {
          cursor = r.id;
          send(`id: ${r.id}\nevent: ${r.type}\ndata: ${r.payload_json}\n\n`);
        }
      };
      send(`retry: 3000\n: connected\n\n`);
      flush();
      const onEvent = () => flush();
      bus().on(`user:${user.id}`, onEvent);
      const keepAlive = setInterval(() => send(': ping\n\n'), 15_000);
      const close = () => {
        if (closed) return;
        closed = true;
        clearInterval(keepAlive);
        bus().off(`user:${user.id}`, onEvent);
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };
      req.signal.addEventListener('abort', close);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
