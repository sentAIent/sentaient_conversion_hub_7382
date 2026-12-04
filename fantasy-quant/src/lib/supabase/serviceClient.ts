import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Returns a server-only Supabase admin client if credentials exist, or null in offline/test mode.
 */
export function getServiceSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
