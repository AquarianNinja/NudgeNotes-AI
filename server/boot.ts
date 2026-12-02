import 'server-only';
import { db } from '@/server/db';
import { log } from '@/server/lib/log';
import { startWorker } from '@/server/services/cs05-processing/worker';
import { schedulerTick } from '@/server/services/cs20-notify/scheduler';
import { runSeeders } from '@/server/seed';

type G = { __nudgeBooted?: boolean };
const g = globalThis as unknown as G;

export function bootServer() {
  if (g.__nudgeBooted) return;
  g.__nudgeBooted = true;
  try {
    db();
    runSeeders();
    if (process.env.NUDGE_DISABLE_WORKER !== '1') {
      startWorker();
      const t = setInterval(() => {
        try {
          schedulerTick();
        } catch (err) {
          log.errorOf('scheduler.tick_failed', err);
        }
      }, 30_000);
      t.unref?.();
    }
    log.info('server.booted');
  } catch (err) {
    log.errorOf('server.boot_failed', err);
  }
}
