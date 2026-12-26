import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { detectDirectPublishers } from './direct-publishers.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PUBLISHER_ROOT = path.resolve(__dirname, '..');
export const REPO_ROOT = path.resolve(PUBLISHER_ROOT, '..', '..');

function applyEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  try {
    const parsed = dotenv.parse(fs.readFileSync(envPath, 'utf-8'));
    for (const [k, v] of Object.entries(parsed)) {
      if (!v || String(v).trim() === '') continue;
      if (/supabase_url$/i.test(k) && String(v).includes('dummy.supabase.co')) continue;
      if (!process.env[k] || String(process.env[k]).includes('dummy.supabase.co')) {
        process.env[k] = v;
      }
    }
  } catch {
    // Ignore malformed optional env files
  }
}

export function resolveSupabaseApiKey(env = process.env) {
  return (
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    env.VITE_SUPABASE_ANON_KEY ||
    null
  );
}

/**
 * Loads environment variables in priority order without overwriting existing
 * process.env values, skipping dummy placeholders, and wiring optional
 * AUTOPILOT_LIBRARY_SUPABASE_* credentials from the library repo.
 */
export function loadPublisherEnv() {
  const candidates = [
    path.join(PUBLISHER_ROOT, '.env'),
    path.join(REPO_ROOT, '.env'),
    path.join(REPO_ROOT, 'autopilot', '.env.local'),
  ];

  for (const envPath of candidates) {
    applyEnvFile(envPath);
  }

  if (process.env.CI !== 'true') {
    applyEnvFile(path.join(REPO_ROOT, 'maya', '.env.local'));

    const libEnvPath = path.join(REPO_ROOT, 'autopilot', 'repos', 'autopilot-video-engine', '.env.local');
    if (fs.existsSync(libEnvPath)) {
      try {
        const libParsed = dotenv.parse(fs.readFileSync(libEnvPath, 'utf-8'));
        const libUrl = libParsed.NEXT_PUBLIC_SUPABASE_URL || libParsed.VITE_SUPABASE_URL || libParsed.SUPABASE_URL;
        const libKey =
          libParsed.SUPABASE_SECRET_KEY ||
          libParsed.SUPABASE_SERVICE_ROLE_KEY ||
          libParsed.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
          libParsed.SUPABASE_PUBLISHABLE_KEY ||
          libParsed.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
          libParsed.VITE_SUPABASE_ANON_KEY;
        if (libUrl && !libUrl.includes('dummy.supabase.co') && !process.env.AUTOPILOT_LIBRARY_SUPABASE_URL) {
          process.env.AUTOPILOT_LIBRARY_SUPABASE_URL = libUrl;
        }
        if (libKey && !process.env.AUTOPILOT_LIBRARY_SUPABASE_KEY) {
          process.env.AUTOPILOT_LIBRARY_SUPABASE_KEY = libKey;
        }
      } catch {
        // Ignore parse error
      }
      applyEnvFile(libEnvPath);
    }
  }

  // Normalize GEMINI_API_KEY if only VITE_GEMINI_API_KEY is populated
  if (!process.env.GEMINI_API_KEY && process.env.VITE_GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = process.env.VITE_GEMINI_API_KEY;
  }

  return {
    hasUploadPostKey: Boolean(process.env.UPLOAD_POST_API_KEY),
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    hasSupabase: Boolean(
      (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL) &&
      resolveSupabaseApiKey(process.env)
    ),
    hasLibrarySupabase: Boolean(
      process.env.AUTOPILOT_LIBRARY_SUPABASE_URL && process.env.AUTOPILOT_LIBRARY_SUPABASE_KEY
    ),
    directPlatformsReady: detectDirectPublishers(process.env).readyPlatforms,
  };
}
