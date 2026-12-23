import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/lightspeed/',
  plugins: [react()],
  server: {
    watch: {
      ignored: ['**/dist/**', '**/node_modules/**', '**/.git/**'],
    },
  },
});
