import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import { serviceWorker } from './scripts/vite-sw.mjs';

// El mismo número que lleva la APK (1.<commits>), para verlo en Ajustes. Sin historial completo no se enseña
const git = (o) => { try { return execSync('git ' + o, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } };
const version = git('rev-parse --is-shallow-repository') === 'false' ? '1.' + git('rev-list --count HEAD') : null;

// base './' para que los archivos se carguen bien dentro de la app Android (Capacitor)
export default defineConfig({
  base: './',
  define: version && !process.env.VITEST ? { __VERSION__: JSON.stringify(version) } : {},
  plugins: [react(), serviceWorker()],
  build: { outDir: 'dist', sourcemap: false, target: 'es2020', chunkSizeWarningLimit: 2000 },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.js'],
    testTimeout: 30000,
    include: ['tests/**/*.test.{js,jsx}'],
  },
});
