import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PUBLISHER_ROOT = path.resolve(__dirname, '..');
export const REPO_ROOT = path.resolve(PUBLISHER_ROOT, '..', '..');

/**
 * Loads environment variables in priority order without overwriting existing
 * process.env values and without printing any secret values.
 */
export function loadPublisherEnv() {
  const candidates = [
    path.join(PUBLISHER_ROOT, '.env'),
    path.join(REPO_ROOT, '.env'),
    path.join(REPO_ROOT, 'autopilot', '.env.local'),
  ];

  if (process.env.CI !== 'true') {
    candidates.push(
      path.join(REPO_ROOT, 'maya', '.env.local'),
      path.join(REPO_ROOT, 'autopilot', 'repos', 'autopilot-video-engine', '.env.local')
    );
  }

  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath, override: false, quiet: true });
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
      (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
      (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY)
    ),
  };
}
