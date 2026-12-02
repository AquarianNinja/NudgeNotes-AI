import 'server-only';
import { SEEDERS } from './seeders';

/** Idempotent seeders for built-in data; safe to run on every boot. */
export function runSeeders() {
  for (const s of SEEDERS) s();
}
