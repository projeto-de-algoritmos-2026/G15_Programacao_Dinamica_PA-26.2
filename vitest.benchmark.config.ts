import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['benchmarks/algorithms.bench.ts'],
    environment: 'node',
    testTimeout: 30_000,
  },
})
