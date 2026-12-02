import path from 'node:path'

import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: [
        'src/features/**/*-utils.ts',
        'src/features/dashboard/egress.ts',
        'src/lib/format.ts',
      ],
      reporter: ['text', 'html'],
    },
  },
})
