import 'server-only';
import { AiError } from './gateway';
import { FatalJobError, RetryableJobError, WaitJobError } from '@/server/jobs/types';

/** Map AI gateway errors to job outcomes: wait for the user, retry automatically, or fail with a reason. */
export function aiErrorToJobError(err: unknown): Error {
  if (!(err instanceof AiError)) return err as Error;
  switch (err.code) {
    case 'not_configured':
      return new WaitJobError('ai_not_configured', err.hint);
    case 'needs_approval':
      return new WaitJobError(`needs_approval:${err.estimate ? `${err.estimate.amount} ${err.estimate.unit}` : ''}`, err.hint);
    case 'insufficient_credits':
      return new WaitJobError('insufficient_credits', err.hint);
    case 'rate_limited':
      return new RetryableJobError('ai_rate_limited', err.hint, 30_000);
    case 'provider_error':
      return new RetryableJobError('ai_provider_error', err.hint);
    case 'truncated':
    case 'invalid_output':
    case 'refused':
    case 'leak_detected':
      return new FatalJobError(`ai_${err.code}`, err.hint, true);
  }
}
