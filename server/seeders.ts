import 'server-only';
import { seedBuiltinLibrary } from './services/cs10-ai/library';
import { seedVocabularyCategories } from './services/cs09-text/vocabulary';
import { seedCalendarBotJobs } from './services/cs13-calendar/jobs';
import { seedLifecycleSweep } from './services/cs16-lifecycle/seed';

/**
 * Built-in data seeders (templates, vocabulary categories, provider registry...).
 * Module owners: import your idempotent seed function and add it to the array (one line each).
 */
export const SEEDERS: Array<() => void> = [
  seedBuiltinLibrary, // CS-10 Template and Prompt Library built-ins (X-08, APP01-F039)
  seedVocabularyCategories, // CS-09 built-in vocabulary categories (APP01-F033)
  seedCalendarBotJobs, // CS-13 recurring calendar sync + bot tick (APP07-F017, APP02-F002)
  seedLifecycleSweep, // CS-16 scheduled lifecycle sweep (APP01-F060.2 purge, APP02-F036 closure)
];
