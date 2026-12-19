import { defineConfig } from 'vitest/config';

// Run with the Firebase emulators: `pnpm test` from the repo root.
export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // API and rules tests share one Firestore emulator, so run files one at a time.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
