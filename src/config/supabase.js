import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

const metaEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
const rawUrl = String(env?.VITE_SUPABASE_URL || metaEnv.VITE_SUPABASE_URL || '').trim();
const rawAnonKey = String(env?.VITE_SUPABASE_ANON_KEY || metaEnv.VITE_SUPABASE_ANON_KEY || '').trim();
const hasValidSupabaseConfig = /^https?:\/\//i.test(rawUrl) && rawAnonKey.length > 0;

if (!hasValidSupabaseConfig) {
  console.warn('⚠️ Supabase client initialized with placeholder config (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY missing).');
}

export const supabase = createClient(
  hasValidSupabaseConfig ? rawUrl : 'https://placeholder.supabase.co',
  hasValidSupabaseConfig ? rawAnonKey : 'placeholder-anon-key'
);
