import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { env, dataDir } from '@/server/config/env';
import { log } from '@/server/lib/log';

/** Web Push (notes-ready alerts APP01-F007.2, bot failure alerts APP07-F017.4). VAPID keys self-generated in dev. */
let vapid: { publicKey: string; privateKey: string } | null = null;

export async function vapidKeys() {
  if (vapid) return vapid;
  const e = env();
  if (e.VAPID_PUBLIC_KEY && e.VAPID_PRIVATE_KEY) {
    vapid = { publicKey: e.VAPID_PUBLIC_KEY, privateKey: e.VAPID_PRIVATE_KEY };
    return vapid;
  }
  const file = path.join(dataDir(), 'vapid.json');
  if (fs.existsSync(file)) {
    vapid = JSON.parse(fs.readFileSync(file, 'utf8'));
    return vapid!;
  }
  const webpush = (await import('web-push')).default;
  vapid = webpush.generateVAPIDKeys();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(vapid), { mode: 0o600 });
  return vapid!;
}

export function savePushSubscription(userId: string, sub: { endpoint: string; keys: Record<string, string> }) {
  db().run(
    `INSERT INTO push_subscriptions (id, user_id, endpoint, keys_json, created_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, keys_json = excluded.keys_json`,
    [newId(), userId, sub.endpoint, JSON.stringify(sub.keys), Date.now()],
  );
}

export async function sendPush(userId: string, payload: { title: string; body: string; link: string }) {
  const subs = db().all<{ id: string; endpoint: string; keys_json: string }>('SELECT id, endpoint, keys_json FROM push_subscriptions WHERE user_id = ?', [userId]);
  if (!subs.length) return;
  try {
    const webpush = (await import('web-push')).default;
    const keys = await vapidKeys();
    webpush.setVapidDetails(env().APP_URL.startsWith('https') ? env().APP_URL : 'mailto:ops@localhost', keys.publicKey, keys.privateKey);
    for (const s of subs) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: JSON.parse(s.keys_json) }, JSON.stringify(payload));
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) db().run('DELETE FROM push_subscriptions WHERE id = ?', [s.id]);
        else log.errorOf('push.failed', err);
      }
    }
  } catch (err) {
    log.errorOf('push.unavailable', err);
  }
}
