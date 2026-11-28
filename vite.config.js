import { defineConfig } from 'vite';
import path from 'path';
import fs from 'fs';
import react from '@vitejs/plugin-react-swc';
import { VitePWA } from 'vite-plugin-pwa';
import { sri } from 'vite-plugin-sri3';

export default defineConfig({
  plugins: [
    {
      name: 'serve-static-subapps',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const rawUrl = req.url || '';
          const urlPath = rawUrl.split('?')[0];
          const subapps = ['maya', 'sphinx', 'legaleagle', 'contango', 'lightspeed', 'icebreaker', 'icebusiness', 'iceadmin'];
          for (const app of subapps) {
            if (urlPath === `/${app}` || urlPath === `/${app}/`) {
              const filePath = path.resolve(__dirname, `public/${app}/index.html`);
              if (fs.existsSync(filePath)) {
                res.setHeader('Content-Type', 'text/html; charset=utf-8');
                return fs.createReadStream(filePath).pipe(res);
              }
            }
          }
          next();
        });
      }
    },
    react(),
    // sri(), // Temporarily disabled: crashes behind network proxies when fetching external CDN hashes
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Sentaient AI Companion',
        short_name: 'Sentaient',
        description: 'Your proactive AI companion',
        theme_color: '#000000',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      },
      workbox: {
        globPatterns: ['assets/**/*.{js,css}', 'index.html', '*.{png,ico,json}'],
        globIgnores: ['maya/**', 'sphinx/**', 'legaleagle/**', 'contango/**', 'lightspeed/**', 'icebreaker/**', 'icebusiness/**', 'iceadmin/**', 'binaural-assets/**'],
        maximumFileSizeToCacheInBytes: 50 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [
          /^\/maya/,
          /^\/sphinx/,
          /^\/legaleagle/,
          /^\/contango/,
          /^\/lightspeed/,
          /^\/icebreaker/,
          /^\/icebusiness/,
          /^\/iceadmin/,
          /^\/interstellar-game/
        ]
      }
    })
  ],
  server: {
    watch: {
      ignored: [
        '**/public/**',
        '**/lim_clone/**',
        '**/fantasy-quant/**',
        '**/fantasy-quant-mobile/**',
        '**/icebreaker/**',
        '**/matrix/dist/**',
        '**/dist/**',
      ],
    },
    hmr: {
      clientPort: 5173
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
      '/api': {
        target: 'http://localhost:8085',
        changeOrigin: true,
      },
      '/icebusiness': {
        target: 'https://sentaient-icebusiness-hub.netlify.app',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/icebusiness/, ''),
      },
      '/dashboard': {
        target: 'https://sentaient-icebusiness-hub.netlify.app',
        changeOrigin: true,
      },
    },
  },
  css: {
    postcss: './postcss.config.js'
  },
  resolve: {
    alias: {
      components: path.resolve(__dirname, 'src/components'),
      '/binaural-assets': path.resolve(__dirname, 'binaural-assets'),
      'binaural-assets': path.resolve(__dirname, 'binaural-assets'),
    },
  },
  esbuild: {
    drop: ['console', 'debugger'],
  },
  build: {
    target: 'esnext',
    emptyOutDir: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      external: ['@mlc-ai/web-llm', '@langchain/langgraph', 'livekit-client', 'langfuse'],
      input: {
        main: path.resolve(__dirname, 'index.html'),
        mindwave: path.resolve(__dirname, 'mindwave.html'),
        'mindwave-beta': path.resolve(__dirname, 'mindwave-beta.html'),
        'mindwave-friday': path.resolve(__dirname, 'mindwave-friday.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'vendor';
          }
          if (id.includes('node_modules/three')) {
            return 'three';
          }
          if (id.includes('node_modules/framer-motion')) {
            return 'framer-motion';
          }
        }
      }
    },
  },
});
