import { defineConfig } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MONOREPO_ROOT = path.resolve(__dirname, '..', '..');

export default defineConfig({
  root: __dirname,
  base: './',
  publicDir: path.resolve(__dirname, '..', 'assets'),
  resolve: {
    dedupe: ['three'],
    alias: {
      three: path.resolve(MONOREPO_ROOT, 'node_modules/three'),
    },
  },
  server: {
    port: 5179,
    host: '127.0.0.1',
    fs: {
      allow: [path.resolve(__dirname, '..'), MONOREPO_ROOT],
    },
  },
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
    target: 'es2020',
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
