import { defineConfig } from 'vite';
import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';
import react from '@vitejs/plugin-react-swc';
import { VitePWA } from 'vite-plugin-pwa';
import { sri } from 'vite-plugin-sri3';

const require = createRequire(import.meta.url);

function loadLocalEnvKeys() {
  for (const envFile of ['.env', '.env.local', 'maya/.env.local']) {
    const abs = path.resolve(__dirname, envFile);
    if (!fs.existsSync(abs)) continue;
    const raw = fs.readFileSync(abs, 'utf8');
    for (const line of raw.split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      const key = m[1];
      let val = m[2].replace(/^['"]|['"]$/g, '');
      if (val && !process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

function createLocalFunctionsMiddleware() {
  loadLocalEnvKeys();
  if (!process.env.GEMINI_API_KEY && process.env.VITE_GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = process.env.VITE_GEMINI_API_KEY;
  }
  if (!process.env.OPENAI_API_KEY && process.env.VITE_OPENAI_API_KEY) {
    process.env.OPENAI_API_KEY = process.env.VITE_OPENAI_API_KEY;
  }
  const fnMap = {
    '/api/maya-agent': path.resolve(__dirname, 'netlify/functions/maya-agent.js'),
    '/api/mi-amor': path.resolve(__dirname, 'netlify/functions/mi-amor-api.js'),
    '/api/maya-speech': path.resolve(__dirname, 'netlify/functions/maya-speech.js'),
    '/api/maya-transcribe': path.resolve(__dirname, 'netlify/functions/maya-transcribe.js'),
    '/api/maya-app-config': path.resolve(__dirname, 'netlify/functions/maya-app-config.js'),
    '/api/maya-cloud-sync': path.resolve(__dirname, 'netlify/functions/maya-cloud-sync.js'),
    '/api/social-publish': path.resolve(__dirname, 'netlify/functions/social-publish.js'),
    '/api/autopilot-dispatch': path.resolve(__dirname, 'netlify/functions/autopilot-dispatch.js'),
    '/api/admin/integrations': path.resolve(__dirname, 'netlify/functions/admin-integrations.js'),
    '/api/enterprise/live-avatar/session': path.resolve(__dirname, 'netlify/functions/live-avatar-session.js'),
    '/api/feedback-reward': path.resolve(__dirname, 'netlify/functions/feedback-reward.js'),
    '/api/contact-inquiry': path.resolve(__dirname, 'netlify/functions/contact-inquiry.js'),
    '/api/passport': path.resolve(__dirname, 'netlify/functions/passport-api.js'),
    '/api/ecosystem-sandbox': path.resolve(__dirname, 'netlify/functions/ecosystem-sandbox.js'),
    '/api/ecosystem/orchestrate': path.resolve(__dirname, 'netlify/functions/ecosystem-orchestrate.js'),
    '/api/ecosystem-orchestrate': path.resolve(__dirname, 'netlify/functions/ecosystem-orchestrate.js'),
    '/api/assessment-lead': path.resolve(__dirname, 'netlify/functions/assessment-lead.js'),
    '/api/analytics': path.resolve(__dirname, 'netlify/functions/analytics-ingest.js'),
    '/api/analytics-ingest': path.resolve(__dirname, 'netlify/functions/analytics-ingest.js'),
    '/api/soil/intel': path.resolve(__dirname, 'netlify/functions/soil-intel.js'),
    '/api/soil-intel': path.resolve(__dirname, 'netlify/functions/soil-intel.js'),
    '/api/geocode': path.resolve(__dirname, 'netlify/functions/geocode.js'),
    '/api/weather-modification': path.resolve(__dirname, 'netlify/functions/weather-modification.js'),
    '/api/water-intel': path.resolve(__dirname, 'netlify/functions/water-intel.js'),
    '/api/radiation-intel': path.resolve(__dirname, 'netlify/functions/radiation-intel.js'),
    '/api/recalls-intel': path.resolve(__dirname, 'netlify/functions/recalls-intel.js'),
    '/api/alerts/profile': path.resolve(__dirname, 'netlify/functions/alert-profile.js'),
    '/api/alerts/monitor/status': path.resolve(__dirname, 'netlify/functions/alert-monitor-scheduled.js'),
    '/api/alerts/monitor/run': path.resolve(__dirname, 'netlify/functions/alert-monitor-scheduled.js'),
    '/api/alerts/dispatch': path.resolve(__dirname, 'netlify/functions/alert-dispatch.js'),
    '/api/alerts/channels': path.resolve(__dirname, 'netlify/functions/alert-dispatch.js'),
    '/api/maya/tts': path.resolve(__dirname, 'netlify/functions/maya-tts.js'),
    '/api/stripe-checkout': path.resolve(__dirname, 'netlify/functions/stripe-checkout.js'),
    '/api/delete-account': path.resolve(__dirname, 'netlify/functions/delete-account.js'),
  };
  return (req, res, next) => {
    const rawUrl = req.url || '';
    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const urlPath = parsedUrl.pathname;
    if (urlPath === '/api/telemetry/crash') {
      res.statusCode = 204;
      return res.end();
    }
    if (urlPath === '/api/telemetry') {
      const telemPath = path.resolve(__dirname, 'public/pyramid_telemetry.json');
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      if (fs.existsSync(telemPath)) {
        return fs.createReadStream(telemPath).pipe(res);
      }
      return res.end(JSON.stringify({ total_treasury_balance_dollars: 14890.5, pillars: [] }));
    }
    let fnPath = fnMap[urlPath];
    if (!fnPath && urlPath.startsWith('/.netlify/functions/')) {
      const fnName = urlPath.slice('/.netlify/functions/'.length).split('/')[0];
      if (/^[a-zA-Z0-9_-]+$/.test(fnName)) {
        const candidate = path.resolve(__dirname, 'netlify/functions', `${fnName}.js`);
        const fnRoot = path.resolve(__dirname, 'netlify/functions');
        if (candidate.startsWith(fnRoot + path.sep) && fs.existsSync(candidate)) {
          fnPath = candidate;
        }
      }
    }
    if (!fnPath && urlPath.startsWith('/api/ecosystem/')) {
      fnPath = fnMap['/api/ecosystem-sandbox'];
    }
    if (!fnPath || !fs.existsSync(fnPath)) return next();

    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      try {
        delete require.cache[fnPath];
        const mod = require(fnPath);
        const queryStringParameters = Object.fromEntries(parsedUrl.searchParams.entries());
        const result = await mod.handler({
          httpMethod: req.method,
          headers: req.headers,
          queryStringParameters,
          body: Buffer.concat(chunks).toString('utf8'),
        });
        res.statusCode = result.statusCode || 200;
        if (result.headers) {
          for (const [k, v] of Object.entries(result.headers)) {
            res.setHeader(k, v);
          }
        }
        res.end(result.body || '');
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: false, error: err?.message || 'Local function error' }));
      }
    });
  };
}

function createStaticSubappsMiddleware(isPreview) {
  const roots = isPreview ? ['dist', 'public'] : ['public', 'dist'];
  return (req, res, next) => {
    const rawUrl = req.url || '';
    const qIndex = rawUrl.indexOf('?');
    const urlPath = qIndex === -1 ? rawUrl : rawUrl.slice(0, qIndex);
    const query = qIndex === -1 ? '' : rawUrl.slice(qIndex);
    if (urlPath === '/mindwave/') {
      res.statusCode = 301;
      res.setHeader('Location', `/mindwave${query}`);
      return res.end();
    }
    if (urlPath === '/mindwave') {
      req.url = `/mindwave.html${query}`;
      return next();
    }
    if (urlPath.startsWith('/avatars/')) {
      res.setHeader('Cache-Control', 'public, max-age=3600');
    } else if (urlPath.startsWith('/maya/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    }
    if (isPreview && (urlPath === '/embed/maya' || urlPath === '/embed/maya/')) {
      const embedFile = path.resolve(__dirname, 'dist/embed/maya/index.html');
      if (fs.existsSync(embedFile)) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return fs.createReadStream(embedFile).pipe(res);
      }
    }
    if (
      urlPath === '/embed/sphinx' ||
      urlPath === '/embed/sphinx/' ||
      urlPath === '/sphinx/embed' ||
      urlPath === '/sphinx/embed/'
    ) {
      const sphinxEmbedFile = path.resolve(__dirname, 'dist/sphinx/embed/index.html');
      if (fs.existsSync(sphinxEmbedFile)) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return fs.createReadStream(sphinxEmbedFile).pipe(res);
      }
    }
    if (urlPath === '/sphinx-embed.js' || urlPath === '/sphinx/sphinx-embed.js') {
      const jsCandidates = [
        path.resolve(__dirname, 'dist/sphinx-embed.js'),
        path.resolve(__dirname, 'public/sphinx-embed.js'),
      ];
      for (const candidate of jsCandidates) {
        if (fs.existsSync(candidate)) {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Access-Control-Allow-Origin', '*');
          return fs.createReadStream(candidate).pipe(res);
        }
      }
    }
    const mimeTypes = {
      '.js': 'application/javascript; charset=utf-8',
      '.mjs': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.html': 'text/html; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.ico': 'image/x-icon',
      '.woff2': 'font/woff2',
      '.woff': 'font/woff',
      '.ttf': 'font/ttf',
      '.txt': 'text/plain; charset=utf-8',
      '.xml': 'application/xml; charset=utf-8',
      '.wasm': 'application/wasm',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.webm': 'video/webm',
      '.map': 'application/json; charset=utf-8',
    };
    const subapps = ['maya', 'sphinx', 'legaleagle', 'contango', 'lightspeed', 'liquid', 'icebreaker', 'icebusiness', 'iceadmin', 'interstellar-game'];
    for (const app of subapps) {
      if (urlPath === `/${app}` || urlPath === `/${app}/` || urlPath.startsWith(`/${app}/`)) {
        const rawRel = urlPath === `/${app}` || urlPath === `/${app}/`
          ? 'index.html'
          : decodeURIComponent(urlPath.slice(app.length + 2));
        for (const baseDir of roots) {
          const appRoot = path.resolve(__dirname, `${baseDir}/${app}`);
          let candidate = path.resolve(appRoot, rawRel);
          if (candidate !== appRoot && !candidate.startsWith(appRoot + path.sep)) continue;
          if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
            candidate = path.resolve(candidate, 'index.html');
          }
          if (candidate.startsWith(appRoot + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
            const ext = path.extname(candidate).toLowerCase();
            res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
            if (urlPath === '/sphinx/sphinx-embed.js') {
              res.setHeader('Access-Control-Allow-Origin', '*');
            }
            return fs.createReadStream(candidate).pipe(res);
          }
        }
      }
    }
    next();
  };
}

export default defineConfig(({ command }) => ({
  plugins: [
    {
      name: 'serve-local-maya-functions',
      configureServer(server) {
        server.middlewares.use(createLocalFunctionsMiddleware());
      },
      configurePreviewServer(server) {
        server.middlewares.use(createLocalFunctionsMiddleware());
      },
    },
    {
      name: 'serve-static-subapps',
      configureServer(server) {
        server.middlewares.use(createStaticSubappsMiddleware(false));
      },
      configurePreviewServer(server) {
        server.middlewares.use(createStaticSubappsMiddleware(true));
      },
    },
    react(),
    // sri(), // Temporarily disabled: crashes behind network proxies when fetching external CDN hashes
    ...(command === 'build'
      ? [
          VitePWA({
            selfDestroying: true,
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
              cleanupOutdatedCaches: true,
              skipWaiting: true,
              clientsClaim: true,
              globPatterns: ['assets/**/*.{js,css}', 'index.html', '*.{png,ico,json}'],
              globIgnores: ['embed/**', 'maya/**', 'sphinx/**', 'legaleagle/**', 'contango/**', 'lightspeed/**', 'icebreaker/**', 'icebusiness/**', 'iceadmin/**', 'binaural-assets/**'],
              maximumFileSizeToCacheInBytes: 50 * 1024 * 1024,
              navigateFallback: '/index.html',
              navigateFallbackDenylist: [
                /^\/embed/,
                /^\/api\//,
                /^\/\.netlify\//,
                /^\/liquid/,
                /^\/mindwave/,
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
          }),
        ]
      : []),
  ],
  server: {
    watch: {
      ignored: [
        '**/.git/**',
        '**/.netlify/**',
        '**/.next/**',
        '**/.venv*/**',
        '**/venv*/**',
        '**/__pycache__/**',
        '**/node_modules/**',
        '**/dist/**',
        '**/public/**',
        '**/android/**',
        '**/ios/**',
        '**/src-tauri/**',
        '**/archive/**',
        '**/artifacts/**',
        '**/backups_perfect/**',
        '**/public_html_backup/**',
        '**/react_backup/**',
        '**/lim_clone/**',
        '**/scratch/**',
        '**/playwright-report/**',
        '**/test-results/**',
        '**/conversations/**',
        '**/docs/**',
        '**/marketing-emails/**',
        '**/mattermost-local/**',
        '**/.agent/**',
        '**/.agents/**',
        '**/maya/**',
        '**/icebreaker/**',
        '**/fantasy-quant/**',
        '**/fantasy-quant-mobile/**',
        '**/autopilot/**',
        '**/autopilot-mobile/**',
        '**/sphinx/**',
        '**/lightspeed/**',
        '**/legaleagle/**',
        '**/matrix/**',
        '**/pyramid/**',
        '**/interstellar/**',
        '**/interstellar-server/**',
        '**/finance_app/**',
        '**/snowboarders-paradise/**',
        '**/mindwave/**',
        '**/binaural-assets/**',
        '**/binaural-beats/**',
        '**/imgly_bg_removal/**',
        '**/functions/**',
        '**/server/**',
        '**/extension/**',
        '**/convex/**',
        '**/prisma/**',
        '**/supabase/**',
        '**/ai_microservice/**',
        '**/coach-backend/**',
        '**/manim-backend/**',
        '**/python-agents/**',
        '**/vision-backend/**',
        '**/cv_env/**',
        '**/hf_env/**',
        '**/logo_env/**',
        '**/onnx_env/**',
        '**/testenv/**',
        '**/tests/**',
        '**/scripts/**',
        '**/netlify/**',
        '**/*.log',
        '**/*.md',
      ],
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
    dedupe: ['three', 'react', 'react-dom'],
    alias: {
      components: path.resolve(__dirname, 'src/components'),
      '/binaural-assets': path.resolve(__dirname, 'binaural-assets'),
      'binaural-assets': path.resolve(__dirname, 'binaural-assets'),
    },
  },
  optimizeDeps: {
    entries: ['index.html', 'mindwave.html'],
    include: ['three', '@pixiv/three-vrm'],
  },
  esbuild: {
    drop: ['console', 'debugger'],
  },
  build: {
    target: 'esnext',
    emptyOutDir: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      external: ['@mlc-ai/web-llm', '@langchain/langgraph', 'livekit-client', 'langfuse', /^rxdb(\/.*)?$/],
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
}));
