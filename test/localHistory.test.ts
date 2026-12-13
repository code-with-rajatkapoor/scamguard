// Phone-only history: pasted messages must stay on this device.
//
// Proves four things:
// 1. The store logic works on a fake phone storage: add, newest first,
//    cap at 50, delete one by id, clear all, empty input refused.
// 2. No app code reads or writes the old shared scans table any more.
// 3. Reports and counts still use Supabase exactly as before.
// 4. The two shared tables keep their intended rules: reports insert +
//    three-column read, counts insert only.
//
// The store touches window.localStorage, so this test installs a small
// fake first, then loads the module. Imports below are split on purpose.

import { readFileSync } from 'node:fs';

// --- fake phone storage -------------------------------------------------------
const store = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
  },
};

const {
  addLocalScan,
  clearLocalHistory,
  deleteLocalScan,
  loadLocalHistory,
  LOCAL_HISTORY_LIMIT,
} = await import('../src/lib/localHistory.js');

let failures = 0;
function check(name: string, ok: boolean, out?: unknown) {
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${out === undefined ? '' : ` out=${JSON.stringify(out)}`}`);
  if (!ok) failures++;
}

function scan(text: string) {
  return {
    input_text: text,
    risk_score: 56,
    risk_level: 'caution' as const,
    detected_indicators: [],
    summary: 'test summary',
  };
}

// --- 1. store behaviour -------------------------------------------------------
check('limit matches the old sidebar page size', LOCAL_HISTORY_LIMIT === 50, LOCAL_HISTORY_LIMIT);
check('empty list at start', loadLocalHistory().length === 0);

const first = addLocalScan(scan('first pasted message'));
check('add returns a row with a local id', !!first && first.id.startsWith('local-'), first?.id);
check('add keeps the pasted text on the device', first?.input_text === 'first pasted message');

addLocalScan(scan('second pasted message'));
const list = loadLocalHistory();
check('newest scan is first', list[0]?.input_text === 'second pasted message' && list[1]?.input_text === 'first pasted message', list.map((r) => r.input_text));

check('blank input is refused', addLocalScan(scan('   ')) === null && loadLocalHistory().length === 2);

for (let i = 0; i < 60; i++) addLocalScan(scan(`filler ${i}`));
check('list is capped at the limit', loadLocalHistory().length === LOCAL_HISTORY_LIMIT, loadLocalHistory().length);
check('oldest rows fall off the cap', !loadLocalHistory().some((r) => r.input_text === 'first pasted message'));

const victim = loadLocalHistory()[5];
check('delete one row by id', deleteLocalScan(victim.id) === true && !loadLocalHistory().some((r) => r.id === victim.id));
check('delete unknown id is false', deleteLocalScan('local-nope') === false);

check('clear reports it removed rows', clearLocalHistory() === true);
check('clear empties the list', loadLocalHistory().length === 0);
check('clear on empty is false', clearLocalHistory() === false);
check('storage is empty after clear', !store.has('scamguard:local-history'));

// --- 2. no app code touches the shared scans table ----------------------------
const app = readFileSync('src/App.tsx', 'utf8');
check('App.tsx no longer reads the scans table', !app.includes("from('scans')"));
check('App.tsx no longer writes the scans table', !app.includes('.from("scans")'));
check('App.tsx uses the phone-only store', app.includes('addLocalScan') && app.includes('loadLocalHistory') && app.includes('clearLocalHistory') && app.includes('deleteLocalScan'));

const supabaseFile = readFileSync('src/lib/supabase.ts', 'utf8');
check('supabase client file no longer holds a scans fallback', !supabaseFile.includes('fallbackRows') && !supabaseFile.includes('input_text'));

// --- 3. reports and counts are untouched --------------------------------------
const reports = readFileSync('src/lib/reports.ts', 'utf8');
const growth = readFileSync('src/lib/growth.ts', 'utf8');
check('reports still insert to scam_reports', reports.includes("const TABLE = 'scam_reports'") && reports.includes('.insert('));
check('counts still insert to scamguard_events', growth.includes("const EVENTS_TABLE = 'scamguard_events'") && growth.includes('.insert('));
check('counter sends no scan_level field', !growth.includes('scan_level:'));

// --- 4. shared table rules stay intended --------------------------------------
const policies = readFileSync('supabase/migrations/20261212101500_create_scam_reports_table.sql', 'utf8');
check('reports read is three columns only', policies.includes('GRANT SELECT (identifier, identifier_kind, created_at) ON scam_reports'));
const events = readFileSync('supabase/migrations/20261213120000_create_scamguard_events.sql', 'utf8');
check('counts grant insert only', events.includes('GRANT INSERT ON scamguard_events TO anon, authenticated') && !events.includes('GRANT SELECT ON scamguard_events'));

console.log(failures === 0 ? 'ALL OK' : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
