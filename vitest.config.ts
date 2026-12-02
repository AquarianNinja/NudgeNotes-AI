import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: [
      { find: 'server-only', replacement: path.resolve(__dirname, 'tests/helpers/server-only-stub.ts') },
      { find: /^@\//, replacement: path.resolve(__dirname) + '/' },
    ],
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts', 'tests/rg01/**/*.test.ts', 'tests/privacy/**/*.test.ts'],
    setupFiles: ['tests/helpers/setup.ts'],
    pool: 'forks',
    // The full suite (650+ tests, ffmpeg + SQLite per fork) is CPU-bound on laptops; first tests in a file can be slow under load.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
