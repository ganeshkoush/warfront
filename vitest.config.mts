import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Unit tests for the data pipeline (scripts/lib) and pure helpers in src. Components are checked in the browser.
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['scripts/**/*.test.mjs', 'src/**/*.test.ts'], environment: 'node' },
});
