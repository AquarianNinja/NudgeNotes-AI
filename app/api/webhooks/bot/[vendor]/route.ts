import type { NextRequest } from 'next/server';
import { db } from '@/server/db';
import { log } from '@/server/lib/log';
import { getVendor } from '@/server/services/cs13-bot/vendor';
import { applyVendorStatus, botByVendorId } from '@/server/services/cs13-bot/service';
import '@/server/services/cs13-bot/recall';

/**
 * Bot vendor status webhooks (APP02-F007). The signature is verified per vendor docs before
 * anything is read (Recall: webhook-id / webhook-timestamp / webhook-signature, HMAC-SHA256,
 * 5-minute replay window, message ids de-duplicated). Unsigned or unknown events are refused.
 * Without a configured secret the endpoint is closed and the polling fallback is used instead.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ vendor: string }> }) {
  const { vendor: vendorId } = await ctx.params;
  const vendor = getVendor(vendorId);
  if (!vendor || vendor.id !== vendorId) return Response.json({ error: { code: 'unknown_vendor' } }, { status: 404 });
  const raw = await req.text();
  if (raw.length > 1_000_000) return Response.json({ error: { code: 'too_large' } }, { status: 413 });
  const verified = vendor.verifyWebhook(req.headers, raw);
  if (!verified.ok) {
    log.warn('bot.webhook_rejected', { vendor: vendorId, reason: verified.reason });
    return Response.json({ error: { code: verified.reason === 'not_configured' ? 'not_configured' : 'invalid_signature' } }, { status: verified.reason === 'not_configured' ? 503 : 401 });
  }
  const messageId = verified.messageId?.slice(0, 200) ?? null;
  if (messageId && db().get('SELECT 1 FROM webhook_receipts WHERE vendor = ? AND message_id = ?', [vendorId, messageId])) {
    return Response.json({ ok: true, duplicate: true });
  }
  // Recorded only after the event is applied, so a failed delivery is retried by the vendor.
  const remember = () => {
    if (messageId) db().run('INSERT OR IGNORE INTO webhook_receipts (vendor, message_id, received_at) VALUES (?, ?, ?)', [vendorId, messageId, Date.now()]);
  };
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: { code: 'bad_json' } }, { status: 400 });
  }
  const ev = vendor.parseWebhook(body);
  const bot = ev ? botByVendorId(vendor.id, ev.vendorBotId) : undefined;
  if (!ev || !bot) {
    remember();
    return Response.json({ ok: true, ignored: true });
  }
  applyVendorStatus(bot.id, { code: ev.code, subCode: ev.subCode, at: ev.at }, 'webhook');
  remember();
  return Response.json({ ok: true });
}
