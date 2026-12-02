import 'server-only';
import { scheduleSweep } from './deletion';

/** Idempotent boot seeder: make sure the lifecycle sweep (APP01-F060.2, APP02-F036) is scheduled. */
export function seedLifecycleSweep() {
  scheduleSweep(Date.now() + 60_000);
}
