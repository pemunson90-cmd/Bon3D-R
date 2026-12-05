import approval from './scripts/require-test-approval.cjs';
import { defineConfig } from 'vite';

// Relative base so the same build works from localhost, a sub-path (GitHub Pages) or any static host.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0 },
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
  test: { include: approval.selectedTests(false), environment: 'node', watch: false, globalSetup: ['./scripts/test-approval-setup.mjs'] },
} as any);
