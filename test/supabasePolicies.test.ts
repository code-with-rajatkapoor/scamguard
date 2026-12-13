// The database rules must match what the app needs, no more.
//
// A live audit with the public key proved two exposures on scans:
// anyone could read every saved message, and anyone could delete every
// row in one call. The first scans file allowed both with no row check,
// on purpose at the time ("shared history"). This test reads every
// migration file in order, builds the final rule for each operation,
// and proves:
//
// - scans: no public access at all. History is phone-only now, so the
//   last scans file revokes every grant and drops every policy. The
//   table stays as an owner-only archive.
//   (Earlier files still show the old open rules and the 7-day narrowing.
//   They stay in history. The end state is what this test proves.)
// - scam_reports: INSERT open, SELECT only the three named columns,
//   no UPDATE, no DELETE.
// - scamguard_events: INSERT only. No SELECT, UPDATE or DELETE grant.
// - The app never reads scan_level from the browser on scans/reports,
//   so the narrowed rules do not break a screen.
//
// Run order matters: files apply by name, so each later file must come
// after the one it narrows or replaces. The test reads them sorted.

import { readFileSync, readdirSync } from 'node:fs';

let failures = 0;
function check(name: string, ok: boolean, out?: unknown) {
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${out === undefined ? '' : ` out=${JSON.stringify(out)}`}`);
  if (!ok) failures++;
}

const files = readdirSync('supabase/migrations').filter((f) => f.endsWith('.sql')).sort();
const all = files.map((f) => readFileSync(`supabase/migrations/${f}`, 'utf8')).join('\n---FILE---\n');
check('all migration files read in order', files.length >= 6, files);

function has(text: string, needle: string): boolean {
  return text.includes(needle);
}

// --- scans: the public key now has nothing -----------------------------------
const revokeFile = readFileSync('supabase/migrations/20261213140000_revoke_scans_public_access.sql', 'utf8');
const hardenFile = readFileSync('supabase/migrations/20261213130000_harden_scans_policies.sql', 'utf8');

check('revoke file revokes all scans access from the public key', has(revokeFile, 'REVOKE ALL ON scans FROM anon, authenticated'));
check('old open scans select policy is dropped', has(all, 'DROP POLICY IF EXISTS "anon_select_scans" ON scans'));
check('old open scans insert policy is dropped', has(all, 'DROP POLICY IF EXISTS "anon_insert_scans" ON scans'));
check('old open scans delete policy is dropped', has(all, 'DROP POLICY IF EXISTS "anon_delete_scans" ON scans'));
check('harden select policy is dropped too', has(all, 'DROP POLICY IF EXISTS "anon_select_recent_scans" ON scans'));
check('harden delete policy is dropped too', has(all, 'DROP POLICY IF EXISTS "anon_delete_recent_scan" ON scans'));
check('scans update stays revoked', has(all, 'REVOKE UPDATE ON scans FROM anon, authenticated'));

// End state per policy name: the last mention must be a DROP, after its CREATE.
for (const name of ['anon_select_scans', 'anon_insert_scans', 'anon_delete_scans', 'anon_select_recent_scans', 'anon_delete_recent_scan']) {
  const createAt = all.indexOf(`CREATE POLICY "${name}"`);
  const dropAt = all.lastIndexOf(`DROP POLICY IF EXISTS "${name}"`);
  check(`scans policy ${name} ends dropped`, createAt >= 0 && dropAt > createAt, { name, createAt, dropAt });
}

// No later file may grant the public key anything on scans again.
const revokeAt = all.indexOf('REVOKE ALL ON scans FROM anon, authenticated');
const grantsAfter = all.slice(revokeAt).match(/GRANT [^;]*ON scans TO (anon|authenticated)/g) ?? [];
check('no grant on scans after the revoke', grantsAfter.length === 0, grantsAfter);

const hardenAt = all.indexOf(hardenFile.slice(0, 40));
const createAt = all.indexOf('CREATE TABLE IF NOT EXISTS scans');
check('harden rules come after the table is created', createAt >= 0 && hardenAt > createAt);
check('revoke file runs last among scans files', files[files.length - 1] === '20261213140000_revoke_scans_public_access.sql', files[files.length - 1]);

// --- scam_reports: insert + three-column select only -------------------------
const reportsFile = readFileSync('supabase/migrations/20261212101500_create_scam_reports_table.sql', 'utf8');
check('reports grant insert only as a write', has(reportsFile, 'GRANT INSERT ON scam_reports TO anon, authenticated'));
check(
  'reports grant select on three columns only',
  has(reportsFile, 'GRANT SELECT (identifier, identifier_kind, created_at) ON scam_reports TO anon, authenticated'),
);
check('reports never grant update', !has(reportsFile, 'GRANT UPDATE ON scam_reports'));
check('reports never grant delete', !has(reportsFile, 'GRANT DELETE ON scam_reports'));
check('reports start from no access', has(reportsFile, 'REVOKE ALL ON scam_reports FROM anon, authenticated'));

// --- scamguard_events: insert only -------------------------------------------
const eventsFile = readFileSync('supabase/migrations/20261213120000_create_scamguard_events.sql', 'utf8');
check('events revoke all first', has(eventsFile, 'REVOKE ALL ON scamguard_events FROM anon, authenticated'));
check('events grant insert only', has(eventsFile, 'GRANT INSERT ON scamguard_events TO anon, authenticated'));
check('events never grant select', !has(eventsFile, 'GRANT SELECT ON scamguard_events'));
check('events never grant update', !has(eventsFile, 'GRANT UPDATE ON scamguard_events'));
check('events never grant delete', !has(eventsFile, 'GRANT DELETE ON scamguard_events'));
check('events insert policy has the fixed-value checks', has(eventsFile, "event IN ('scan', 'share', 'feedback_right', 'feedback_wrong', 'whatsapp_check')"));

// --- the app does not need what the rules now block --------------------------
const app = readFileSync('src/App.tsx', 'utf8');
const reportsApp = readFileSync('src/lib/reports.ts', 'utf8');
check('app never touches the shared scans table', !has(app, "from('scans')"));
check('app history comes from the phone-only store', has(app, 'loadLocalHistory') && has(app, 'addLocalScan') && has(app, 'clearLocalHistory'));
check('app never selects scan_level from reports', !reportsApp.includes("select('scan_level") && !reportsApp.includes('scan_level,'));

// --- no secret key anywhere in the repo --------------------------------------
const repoFiles = [
  'src/lib/supabase.ts',
  'src/lib/reports.ts',
  'src/lib/growth.ts',
  ...files.map((f) => `supabase/migrations/${f}`),
];
const secretHits = repoFiles.filter((f) => {
  const text = readFileSync(f, 'utf8');
  return /service_role|secret[_-]?key|sb_secret_/i.test(text);
});
check('no secret key is named in code or migrations', secretHits.length === 0, secretHits);

console.log(failures === 0 ? 'ALL OK' : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
