import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative paths, so the built app works from any address,
  // e.g. https://gandhivr.github.io/weather-telemetry-app/ on GitHub Pages.
  base: './',
  build: {
    // GitHub Pages serves the site from the docs/ folder of the main branch.
    outDir: 'docs',
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});
