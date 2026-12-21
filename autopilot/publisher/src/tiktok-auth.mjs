import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import { loadPublisherEnv } from './env.mjs';
import { isValidSecret } from './direct-publishers.mjs';

loadPublisherEnv();

const clientKey = String(process.env.TIKTOK_CLIENT_KEY || '').trim();
const clientSecret = String(process.env.TIKTOK_CLIENT_SECRET || '').trim();
const redirectUri = String(process.env.TIKTOK_REDIRECT_URI || 'http://localhost:8788/callback').trim();

if (!isValidSecret(clientKey) || !isValidSecret(clientSecret)) {
  console.error('Missing TIKTOK_CLIENT_KEY or TIKTOK_CLIENT_SECRET in autopilot/publisher/.env');
  console.error('Create an app at https://developers.tiktok.com/, add Login Kit + Content Posting API, then paste those 2 keys first.');
  process.exit(1);
}

const parsedRedirect = new URL(redirectUri);
const listenPort = Number(parsedRedirect.port || 8788);
const callbackPath = parsedRedirect.pathname || '/callback';

const csrfState = crypto.randomBytes(16).toString('hex');
const codeVerifier = crypto.randomBytes(32).toString('base64url');
const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');

const authUrl = new URL('https://www.tiktok.com/v2/auth/authorize/');
authUrl.searchParams.set('client_key', clientKey);
authUrl.searchParams.set('response_type', 'code');
authUrl.searchParams.set('scope', 'user.info.basic,video.publish,video.upload');
authUrl.searchParams.set('redirect_uri', redirectUri);
authUrl.searchParams.set('state', csrfState);
authUrl.searchParams.set('code_challenge', codeChallenge);
authUrl.searchParams.set('code_challenge_method', 'S256');

function persistKey(envPath, keyName, value) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf-8');
  const re = new RegExp(`^${keyName}=.*$`, 'm');
  if (re.test(content)) {
    fs.writeFileSync(envPath, content.replace(re, `${keyName}=${value}`), 'utf-8');
  } else {
    const sep = content.endsWith('\n') ? '' : '\n';
    fs.writeFileSync(envPath, `${content}${sep}${keyName}=${value}\n`, 'utf-8');
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://localhost:${listenPort}`);
    if (reqUrl.pathname !== callbackPath) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const code = reqUrl.searchParams.get('code');
    const state = reqUrl.searchParams.get('state');
    const errParam = reqUrl.searchParams.get('error');

    if (errParam) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end(`TikTok OAuth error: ${errParam}`);
      server.close();
      process.exit(1);
    }
    if (!code || state !== csrfState) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end('Missing authorization code or state mismatch.');
      server.close();
      process.exit(1);
    }

    const tokenRes = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cache-Control': 'no-cache',
      },
      body: new URLSearchParams({
        client_key: clientKey,
        client_secret: clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code_verifier: codeVerifier,
      }),
    });

    const tokenData = await tokenRes.json().catch(() => null);
    if (!tokenRes.ok || !tokenData?.refresh_token) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end(`Token exchange failed: ${JSON.stringify(tokenData || {})}`);
      console.error('TikTok token exchange failed:', tokenRes.status, tokenData);
      server.close();
      process.exit(1);
    }

    const envPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.env');
    persistKey(envPath, 'TIKTOK_REFRESH_TOKEN', tokenData.refresh_token);

    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.AUTOPILOT_LIBRARY_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const sbKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || null;
    let syncedSupabase = false;
    if (sbUrl && isValidSecret(sbKey) && !sbUrl.includes('dummy.supabase.co')) {
      try {
        const supabase = createClient(sbUrl, sbKey);
        const payload = Buffer.from(
          JSON.stringify({ refresh_token: tokenData.refresh_token, updated_at: new Date().toISOString() }, null, 2),
          'utf-8'
        );
        const { error } = await supabase.storage
          .from('autopilot-secrets')
          .upload('tiktok-oauth-token.json', payload, { contentType: 'application/json', upsert: true });
        if (error && /bucket.*not.*found/i.test(error.message || '')) {
          await supabase.storage.createBucket('autopilot-secrets', { public: false }).catch(() => {});
          await supabase.storage
            .from('autopilot-secrets')
            .upload('tiktok-oauth-token.json', payload, { contentType: 'application/json', upsert: true });
        }
        syncedSupabase = true;
      } catch {
        // Non-fatal
      }
    }

    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<h2>TikTok connected!</h2><p>You can close this tab and return to your terminal.</p>');
    console.log('\n✅ TikTok OAuth connected!');
    console.log(`- Saved TIKTOK_REFRESH_TOKEN to autopilot/publisher/.env`);
    console.log(`- Synced to private Supabase Storage (autopilot-secrets/tiktok-oauth-token.json): ${syncedSupabase ? 'YES' : 'NO'}`);
    console.log('\nCopy TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, and TIKTOK_REFRESH_TOKEN into GitHub Actions Secrets too.');
    server.close();
    process.exit(0);
  } catch (err) {
    res.writeHead(500);
    res.end(err?.message || String(err));
    server.close();
    process.exit(1);
  }
});

server.listen(listenPort, () => {
  console.log('=== SENTAIENT AUTOPILOT — TIKTOK OAUTH SETUP ===');
  console.log(`Listening on ${redirectUri}...\n`);
  console.log('Open this URL in your browser and approve access:\n');
  console.log(authUrl.toString());
  console.log('\nWaiting for callback...');
});
