// The run-once file must stay a true copy of the three migrations.
//
// supabase/run-once-scans-and-counts-fix.sql is built by copying three
// migration files word for word, in order, then adding a cache refresh
// and four CHECK queries. If someone edits a migration and forgets the
// copy, the run-once file silently runs old rules. This test proves:
//
// - Each migration body appears in the run-once file, byte for byte,
//   in the right order: counts, then harden, then revoke.
// - The cache refresh sits between the revoke and the checks.
// - The four CHECK queries are present after that, in order.
// - The code part (comments aside) holds no DROP TABLE, DELETE FROM
//   or TRUNCATE: the file must never destroy data.

import { readFileSync } from 'node:fs';

let failures = 0;
function check(name: string, ok: boolean, out?: unknown) {
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${out === undefined ? '' : ` out=${JSON.stringify(out)}`}`);
  if (!ok) failures++;
}

const runOnce = readFileSync('supabase/run-once-scans-and-counts-fix.sql', 'utf8');

const parts = [
  {
    name: 'counts',
    file: 'supabase/migrations/20261213120000_create_scamguard_events.sql',
    marker: 'CREATE TABLE IF NOT EXISTS scamguard_events',
  },
  {
    name: 'harden',
    file: 'supabase/migrations/20261213130000_harden_scans_policies.sql',
    marker: 'CREATE POLICY "anon_select_recent_scans"',
  },
  {
    name: 'revoke',
    file: 'supabase/migrations/20261213140000_revoke_scans_public_access.sql',
    marker: 'REVOKE ALL ON scans FROM anon, authenticated',
  },
];

let lastAt = -1;
for (const part of parts) {
  const body = readFileSync(part.file, 'utf8').trim();
  const at = runOnce.indexOf(body);
  check(`${part.name} migration copied word for word`, at >= 0, part.file);
  check(`${part.name} marker present`, runOnce.includes(part.marker), part.marker);
  check(`${part.name} comes after the part before it`, at > lastAt, { at, lastAt });
  if (at > lastAt) lastAt = at;
}

const notifyAt = runOnce.indexOf("notify pgrst, 'reload schema';");
check('cache refresh present', notifyAt >= 0);
check('cache refresh after the revoke copy', notifyAt > lastAt, { notifyAt, lastAt });

const checkMarkers = [
  'information_schema.tables',
  'information_schema.role_table_grants',
  'pg_policies',
  'from public.scamguard_events',
];
let checkLast = notifyAt;
for (const marker of checkMarkers) {
  const at = runOnce.indexOf(marker, checkLast);
  check(`check query present in order: ${marker}`, at > checkLast, { at, checkLast });
  if (at > checkLast) checkLast = at;
}

for (const label of ['PART 1 of 3', 'PART 2 of 3', 'PART 3 of 3']) {
  check(`section label present: ${label}`, runOnce.includes(label));
}

// Code only: drop block comments and line comments, then look for harm.
const codeOnly = runOnce
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .split('\n')
  .filter((line) => !line.trim().startsWith('--'))
  .join('\n')
  .toUpperCase();
for (const bad of ['DROP TABLE', 'DELETE FROM', 'TRUNCATE']) {
  check(`no ${bad} in the code`, !codeOnly.includes(bad));
}

console.log(failures === 0 ? 'ALL OK' : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
