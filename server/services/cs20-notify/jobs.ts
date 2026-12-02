import 'server-only';
import { registerJobHandler } from '@/server/jobs/registry';
import { RetryableJobError } from '@/server/jobs/types';
import { deliver } from './outbox';

registerJobHandler('email.send', async ({ payload }) => {
  try {
    await deliver(String(payload.outboxId));
  } catch {
    throw new RetryableJobError('email_delivery_failed', 'The email server did not accept the message. Retrying.');
  }
});
