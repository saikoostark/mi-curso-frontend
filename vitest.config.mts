import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/lib/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/lib/types.ts', 'src/lib/fonts.ts'],
      // Per-file floors instead of one global number: `src/lib` mixes pure
      // helpers (100% covered) with `api.ts`, the largest remaining gap. Each
      // key is a glob relative to the project root; a file below its floor
      // fails the run. Raise a floor as coverage improves, never lower it.
      thresholds: {
        'src/lib/{course,wallet}.ts': {
          statements: 100,
          branches: 100,
          functions: 100,
          lines: 100,
        },
        'src/lib/api.ts': { lines: 20 },
      },
    },
  },
});
