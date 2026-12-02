import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { env, isConfigured } from '@/server/config/env';
import { log } from '@/server/lib/log';
import { enqueue } from '@/server/services/cs05-processing/queue';

/**
 * Email outbox. Every email is recorded (dev viewer at /dev/outbox); real delivery happens only
 * when SMTP is configured — otherwise status is 'not_configured' and the UI says so.
 * Sending is always an explicit, user-authorised action upstream (APP01-F048: meeting content can never trigger email).
 */
export function queueEmail(input: { to: string; subject: string; text: string; html?: string; kind: string; userId?: string }) {
  const id = newId();
  db().run(
    `INSERT INTO email_outbox (id, to_email, subject, text_body, html_body, kind, status, related_user_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, input.to, input.subject, input.text, input.html ?? null, input.kind, smtpConfigured() ? 'queued' : 'not_configured', input.userId ?? null, Date.now()],
  );
  if (smtpConfigured()) enqueue({ kind: 'email.send', payload: { outboxId: id }, lane: 'maintenance', idempotencyKey: `email:${id}` });
  return id;
}

export function smtpConfigured() {
  return isConfigured('SMTP_HOST');
}

export async function deliver(outboxId: string) {
  const row = db().get<{ id: string; to_email: string; subject: string; text_body: string; html_body: string | null; status: string }>(
    'SELECT * FROM email_outbox WHERE id = ?',
    [outboxId],
  );
  if (!row || row.status === 'sent') return;
  const nodemailer = await import('nodemailer');
  const e = env();
  const transport = nodemailer.createTransport({
    host: e.SMTP_HOST,
    port: e.SMTP_PORT ?? 587,
    auth: e.SMTP_USER ? { user: e.SMTP_USER, pass: e.SMTP_PASS } : undefined,
  });
  try {
    await transport.sendMail({ from: e.SMTP_FROM, to: row.to_email, subject: row.subject, text: row.text_body, html: row.html_body ?? undefined });
    db().run("UPDATE email_outbox SET status = 'sent', sent_at = ? WHERE id = ?", [Date.now(), outboxId]);
  } catch (err) {
    log.errorOf('email.send_failed', err, { outboxId });
    db().run("UPDATE email_outbox SET status = 'failed', error = 'delivery_failed' WHERE id = ?", [outboxId]);
    throw err;
  }
}

export function listOutbox(limit = 100) {
  return db().all<{ id: string; to_email: string; subject: string; text_body: string; html_body: string | null; kind: string; status: string; created_at: number }>(
    'SELECT id, to_email, subject, text_body, html_body, kind, status, created_at FROM email_outbox ORDER BY created_at DESC LIMIT ?',
    [limit],
  );
}
