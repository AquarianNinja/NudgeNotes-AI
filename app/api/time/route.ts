import { authed } from '@/server/lib/http';

/**
 * Server clock for NTP-style offset estimation (risk R-05): devices sample several round trips,
 * keep the lowest-latency one and store offset = server − device as channels.clock_offset_ms.
 */
export const GET = authed({}, async () =>
  Response.json({ serverMs: Date.now() }, { headers: { 'Cache-Control': 'no-store, max-age=0' } }),
);
