import { defineConfig } from 'vite';

const orientation = process.env.BON3DR_ENTRY === 'orientation';

// Relative base so the same build works from localhost, a sub-path (GitHub Pages) or any static host.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0,
    ...(orientation ? { outDir: 'dist-orientation', rollupOptions: { input: 'orientation.html' } } : {}),
  },
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
} as any);
