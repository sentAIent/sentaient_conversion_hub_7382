import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  cacheDir: './.vite-cache',
  plugins: [react()],
  server: {
    port: 5175,
    strictPort: true,
    host: true,
    watch: {
      ignored: ['**/dist/**', '**/node_modules/**', '**/.git/**'],
    },
    proxy: {
      '/api/matrix': {
        target: 'http://127.0.0.1:5176',
        changeOrigin: true,
      },
      '/api/checkout': {
        target: 'http://127.0.0.1:5176',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
