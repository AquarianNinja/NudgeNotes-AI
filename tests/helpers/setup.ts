import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll } from 'vitest';

/**
 * Each test file gets an isolated data directory + SQLite database (forks pool = one process per file).
 * The DB singleton lives on globalThis, so it is created lazily on first db() call in this process.
 */
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nudge-test-'));
process.env.DATA_DIR = dir;
process.env.NUDGE_DB_FILE = path.join(dir, 'test.sqlite');
process.env.NUDGE_LOG_QUIET = '1';
process.env.APP_URL = 'http://localhost:3002';

beforeAll(() => {
  fs.mkdirSync(dir, { recursive: true });
});

afterAll(() => {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    /* Windows may hold the WAL file briefly */
  }
});
