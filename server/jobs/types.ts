import type { JobRow } from '@/server/services/cs05-processing/queue';

/**
 * Job handler contract. Handlers must be idempotent: a crashed job is re-leased and re-run,
 * so completed sub-steps must be detected and skipped (APP01-F007.4: completed processing not repeated).
 */
export interface JobContext {
  job: JobRow;
  payload: Record<string, unknown>;
  /** Report honest progress (0..1) and stage; ETA only when reliable (APP01-F007.2). */
  progress(p: { progress?: number | null; stage?: string; etaMs?: number | null }): void;
  /** Extend the lease for long work. */
  heartbeat(): void;
  /** Abort signal fired when the user pauses/cancels or the worker shuts down. */
  signal: AbortSignal;
}

export type JobHandler = (ctx: JobContext) => Promise<Record<string, unknown> | void>;

/** Retry later with backoff (transient: network, rate limit, provider 5xx). */
export class RetryableJobError extends Error {
  constructor(
    public code: string,
    public hint: string,
    public retryAfterMs?: number,
  ) {
    super(code);
  }
}

/** Park the job until the user acts (approve cost, add key, reconnect) — never fails silently. */
export class WaitJobError extends Error {
  constructor(
    public reason: string,
    public hint: string,
  ) {
    super(reason);
  }
}

/** Final failure with an actionable reason (APP01-F007.5). `retryable=false` hides Retry (e.g. too short / no meaningful audio). */
export class FatalJobError extends Error {
  constructor(
    public code: string,
    public hint: string,
    public retryable = true,
  ) {
    super(code);
  }
}
