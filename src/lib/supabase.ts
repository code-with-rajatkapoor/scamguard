// The shared database client, loaded only when a page first needs it.
//
// This file used to import @supabase/supabase-js up front, which put the
// whole client (auth, storage, realtime) into the first page file. Reports
// and counters are small side features, so the client now arrives on the
// first call that actually writes or reads the shared tables.

import type { SupabaseClient } from '@supabase/supabase-js';

// Vite fills import.meta.env in the app. Under plain node (tests) it is
// undefined, so read it through a guarded lookup instead of crashing.
const viteEnv =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

const supabaseUrl = viteEnv.VITE_SUPABASE_URL;
const supabaseAnonKey = viteEnv.VITE_SUPABASE_ANON_KEY || viteEnv.VITE_SUPABASE_PUBLISHABLE_KEY;

// The two shared tables: scam_reports and scamguard_events. Scan history
// never uses this file. It lives only on the device (see localHistory.ts),
// so pasted message text never leaves the phone.
//
// True when a Supabase URL and key are set, so report and count calls can
// run. False means those calls no-op. History works either way.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let clientPromise: Promise<SupabaseClient | null> | null = null;

/**
 * The shared database client, or null when no URL and key are set. The
 * first call fetches the client file; later calls reuse the same one.
 */
export function getSupabase(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured) return Promise.resolve(null);

  clientPromise ??= import('@supabase/supabase-js')
    .then(({ createClient }) =>
      createClient(supabaseUrl ?? '', supabaseAnonKey ?? '', {
        auth: { persistSession: false },
      }),
    )
    .catch((error) => {
      console.warn('ScamGuard: the shared database client did not load:', error);
      return null;
    });

  return clientPromise;
}
