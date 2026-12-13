import { createClient } from '@supabase/supabase-js';

// Vite fills import.meta.env in the app. Under plain node (tests) it is
// undefined, so read it through a guarded lookup instead of crashing.
const viteEnv =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

const supabaseUrl = viteEnv.VITE_SUPABASE_URL;
const supabaseAnonKey = viteEnv.VITE_SUPABASE_ANON_KEY || viteEnv.VITE_SUPABASE_PUBLISHABLE_KEY;

let client = null;
if (supabaseUrl && supabaseAnonKey) {
  client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });
}

// Provide a no-op fallback if not configured so the UI renders without Supabase.
// The fallback mimics the real Supabase client's chainable API (select/insert/delete)
// and resolves to a result when awaited, so every call site works unchanged.
const noopChain = (result: { data: null; error: null }) => {
  const chain = {
    eq: () => chain,
    neq: () => chain,
    order: () => chain,
    limit: () => chain,
    then: (resolve: (value: { data: null; error: null }) => void, reject: (reason: unknown) => void) =>
      Promise.resolve(result).then(resolve, reject),
    catch: (fn: (reason: unknown) => void) => Promise.resolve(result).catch(fn),
  };
  return chain;
};

/** True when a Supabase URL and key are set, so real reads and writes can run. */
export const isSupabaseConfigured = Boolean(client);

export const supabase = client || {
  from: () => ({
    select: () => ({ order: () => ({ limit: () => Promise.resolve({ data: [], error: null }) }) }),
    insert: () => Promise.resolve({ data: null, error: null }),
    // delete() must return a chainable object (like select/insert do) so that
    // `delete().eq('id', id)` resolves without throwing on the Promise object.
    delete: () => noopChain({ data: null, error: null }),
  }),
};
