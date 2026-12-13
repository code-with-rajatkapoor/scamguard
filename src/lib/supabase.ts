import { createClient } from '@supabase/supabase-js';
import type { DetectedIndicator } from '@/types';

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

// Fallback used when no Supabase URL and key are set. It keeps scans in
// memory only, so the app works the same in a test browser: load, save,
// delete one, and clear loaded scans all run on the same list.
interface FallbackRow {
  id: string;
  input_text: string;
  risk_score: number;
  risk_level: 'safe' | 'caution' | 'danger';
  detected_indicators: DetectedIndicator[];
  summary: string;
  created_at: string;
}

const fallbackRows: FallbackRow[] = [];
let fallbackSeq = 0;

function fallbackSelect() {
  const rows = [...fallbackRows].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 50);
  return Promise.resolve({ data: rows, error: null });
}

function fallbackInsert(row: {
  input_text: string;
  risk_score: number;
  risk_level: 'safe' | 'caution' | 'danger';
  detected_indicators?: DetectedIndicator[];
  summary: string;
}) {
  fallbackSeq += 1;
  fallbackRows.push({
    id: `local-${fallbackSeq}`,
    input_text: row.input_text,
    risk_score: row.risk_score,
    risk_level: row.risk_level,
    detected_indicators: row.detected_indicators ?? [],
    summary: row.summary,
    created_at: new Date().toISOString(),
  });
  return Promise.resolve({ data: null, error: null });
}

function fallbackDelete() {
  const done = Promise.resolve({ data: null, error: null });
  return {
    eq(id: string) {
      const at = fallbackRows.findIndex((row) => row.id === id);
      if (at >= 0) fallbackRows.splice(at, 1);
      return done;
    },
    in(column: string, ids: string[]) {
      if (column === 'id') {
        const keep = new Set(ids);
        for (let i = fallbackRows.length - 1; i >= 0; i--) {
          if (keep.has(fallbackRows[i].id)) fallbackRows.splice(i, 1);
        }
      }
      return done;
    },
    then: done.then.bind(done),
    catch: done.catch.bind(done),
  };
}

/** True when a Supabase URL and key are set, so real reads and writes can run. */
export const isSupabaseConfigured = Boolean(client);

export const supabase = client || {
  from: () => ({
    select: () => ({ order: () => ({ limit: () => fallbackSelect() }) }),
    insert: (row: Parameters<typeof fallbackInsert>[0]) => fallbackInsert(row),
    delete: () => fallbackDelete(),
  }),
};
