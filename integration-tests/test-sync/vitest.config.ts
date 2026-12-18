import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: __dirname,
  cacheDir: '../../node_modules/.vite/test-sync',
  test: {
    name: 'test-sync',
    watch: false,
    environment: 'node',
    fileParallelism: false,
    include: ['**/*.test.ts'],
    reporters: ['default'],
    testTimeout: 60_000,
  },
});
