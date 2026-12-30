import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    include: ['apps/api/test/*.integration.ts'],
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
