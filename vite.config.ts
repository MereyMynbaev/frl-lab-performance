/// <reference types="vitest/config" />
import { defineConfig, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { fileURLToPath, URL } from 'node:url';

// PROFILE=1 → production build that keeps React's <Profiler> timings (react-dom/profiling).
const profile = process.env.PROFILE === '1';
// ANALYZE=<name> → writes a bundle treemap to perf/bundle/<name>.html
const analyze = process.env.ANALYZE;

export default defineConfig({
  plugins: [
    react(),
    !!analyze &&
      (visualizer({ filename: `perf/bundle/${analyze}.html`, template: 'treemap', gzipSize: true, title: `FRL Lab bundle — ${analyze}` }) as PluginOption),
  ],
  resolve: {
    alias: [
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
      ...(profile ? [{ find: /^react-dom\/client$/, replacement: 'react-dom/profiling' }] : []),
    ],
  },
  server: { port: 5173 },
  preview: { port: 4173 },
  build: { sourcemap: profile },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
