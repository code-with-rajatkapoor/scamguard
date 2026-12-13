import { createClient } from '@supabase/supabase-js';

// Vite fills import.meta.env in the app. Under plain node (tests) it is
// undefined, so read it through a guarded lookup instead of crashing.
const viteEnv =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

const supabaseUrl = viteEnv.VITE_SUPABASE_URL;
const supabaseAnonKey = viteEnv.VITE_SUPABASE_ANON_KEY || viteEnv.VITE_SUPABASE_PUBLISHABLE_KEY;

// The one client for the two shared tables: scam_reports and
// scamguard_events. Scan history no longer uses this file. It lives
// only on the device (see localHistory.ts), so pasted message text
// never leaves the phone. Reports and counts still fail soft: when no
// URL and key are set, isSupabaseConfigured is false and callers no-op.
let client = null;
if (supabaseUrl && supabaseAnonKey) {
  client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });
}

/**
 * True when a Supabase URL and key are set, so report and count writes
 * can run. False means those writes no-op. History is local either way.
 */
export const isSupabaseConfigured = Boolean(client);

export const supabase = client;
