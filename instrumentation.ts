/**
 * Server bootstrap (Next.js instrumentation). Runs once per server instance, Node runtime only:
 * opens the DB (runs migrations), seeds built-ins, starts the job worker and the scheduler.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NEXT_PHASE === 'phase-production-build') return;
  const { bootServer } = await import('./server/boot');
  bootServer();
}
