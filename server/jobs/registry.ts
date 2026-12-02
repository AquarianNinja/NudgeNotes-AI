import 'server-only';
import type { JobHandler } from './types';

/**
 * Job kind → handler registry. Each service registers its handlers from its own `jobs.ts`
 * (imported by server/jobs/handlers.ts) so modules never edit each other's files.
 */
type G = { __nudgeJobHandlers?: Map<string, JobHandler> };
const g = globalThis as unknown as G;
const handlers = (g.__nudgeJobHandlers ??= new Map<string, JobHandler>());

export function registerJobHandler(kind: string, handler: JobHandler) {
  handlers.set(kind, handler);
}

export function getJobHandler(kind: string): JobHandler | undefined {
  return handlers.get(kind);
}

export function registeredKinds() {
  return [...handlers.keys()];
}
