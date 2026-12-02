import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { savePushSubscription, vapidKeys } from '@/server/services/cs20-notify/push';
import { db } from '@/server/db';

const NOTIFICATION_KINDS = [
  { kind: 'processing.notes_ready', label: 'Transcript and notes ready' },
  { kind: 'processing.failed', label: 'Processing needs attention' },
  { kind: 'bot.failed', label: 'Meeting bot could not join or record' },
  { kind: 'share.received', label: 'Someone shared a meeting with you' },
  { kind: 'chat.message', label: 'New chat messages' },
  { kind: 'reminder', label: 'Personal reminders' },
  { kind: 'report.ready', label: 'Scheduled reports' },
  { kind: 'briefing', label: 'Follow-up briefings' },
];

export const GET = authed({}, async ({ user }) => {
  const keys = await vapidKeys();
  const prefs = db().all<{ kind: string; in_app: number; push: number; email: number }>('SELECT kind, in_app, push, email FROM notification_prefs WHERE user_id = ?', [user.id]);
  return {
    vapidPublicKey: keys.publicKey,
    kinds: NOTIFICATION_KINDS.map((k) => {
      const p = prefs.find((x) => x.kind === k.kind);
      return { ...k, inApp: p ? !!p.in_app : true, push: p ? !!p.push : true, email: p ? !!p.email : false };
    }),
  };
});

const Body = z.union([
  z.object({ action: z.literal('subscribe'), subscription: z.object({ endpoint: z.url(), keys: z.record(z.string(), z.string()) }) }),
  z.object({ action: z.literal('prefs'), kind: z.string().max(60), inApp: z.boolean(), push: z.boolean(), email: z.boolean() }),
]);

export const POST = authed({ body: Body }, async ({ user, body }) => {
  if (body.action === 'subscribe') {
    savePushSubscription(user.id, body.subscription);
  } else {
    db().run(
      `INSERT INTO notification_prefs (user_id, kind, in_app, push, email) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, kind) DO UPDATE SET in_app = excluded.in_app, push = excluded.push, email = excluded.email`,
      [user.id, body.kind, body.inApp ? 1 : 0, body.push ? 1 : 0, body.email ? 1 : 0],
    );
  }
  return { ok: true };
});
