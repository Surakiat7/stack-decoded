import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Unit tests only; kept separate from vite.config.ts so the Start plugin and
// prerendering don't run during `pnpm test`.
export default defineConfig({
  resolve: { alias: { '~': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
})
