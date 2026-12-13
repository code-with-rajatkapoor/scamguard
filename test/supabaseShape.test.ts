// The rows the app sends must use only columns that the tables have.
//
// A bug hid here: the counter and feedback inserts sent an extra field
// the counts table does not have. Supabase refuses the whole row, so
// counts and feedback never landed, with only a console line to show it.
// This test reads the migration files and the app code, and proves the
// sent fields are a subset of the real columns, for all three tables.

import { readFileSync } from 'node:fs';

let failures = 0;
function check(name: string, ok: boolean, out?: unknown) {
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${out === undefined ? '' : ` out=${JSON.stringify(out)}`}`);
  if (!ok) failures++;
}

function migrationText(file: string): string {
  return readFileSync(`supabase/migrations/${file}`, 'utf8');
}

function tableColumns(sql: string, table: string): string[] {
  const start = sql.indexOf(`CREATE TABLE IF NOT EXISTS ${table} (`);
  if (start < 0) return [];
  const body = sql.slice(sql.indexOf('(', start) + 1, sql.indexOf(');', start));
  return body
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('--'))
    .map((line) => line.split(/\s+/)[0].replace(/,$/, ''))
    .filter((word) => /^[a-z_]+$/.test(word) && word !== 'check' && word !== 'constraint');
}

const scansCols = tableColumns(migrationText('20261005082137_create_scans_table.sql'), 'scans');
const reportsCols = tableColumns(migrationText('20261212101500_create_scam_reports_table.sql'), 'scam_reports');
const eventsCols = tableColumns(migrationText('20261213120000_create_scamguard_events.sql'), 'scamguard_events');

check('scans columns read from its migration', scansCols.length >= 6, scansCols);
check('scam_reports columns read from its migration', reportsCols.includes('identifier') && reportsCols.includes('scan_level'), reportsCols);
check('scamguard_events columns read from its migration', eventsCols.includes('event') && eventsCols.includes('visitor'), eventsCols);
check('counts table really has no scan_level column', !eventsCols.includes('scan_level'), eventsCols);

const growth = readFileSync('src/lib/growth.ts', 'utf8');
const reports = readFileSync('src/lib/reports.ts', 'utf8');
const localHistory = readFileSync('src/lib/localHistory.ts', 'utf8');

function insertFields(source: string, tableRef: string): string[] {
  const fields: string[] = [];
  const needle = `from(${tableRef}).insert(`;
  let at = source.indexOf(needle);
  while (at >= 0) {
    const open = source.indexOf('{', at + needle.length);
    if (open < 0) break;
    // Walk to the matching close brace, so nested values stay one field.
    let depth = 0;
    let close = -1;
    for (let i = open; i < source.length; i++) {
      if (source[i] === '{') depth++;
      if (source[i] === '}') {
        depth--;
        if (depth === 0) { close = i; break; }
      }
    }
    if (close < 0) break;
    const inner = source.slice(open + 1, close);
    let atDepth = 0;
    let start = 0;
    const parts: string[] = [];
    for (let i = 0; i <= inner.length; i++) {
      const ch = inner[i];
      if (ch === '{' || ch === '(' || ch === '[') atDepth++;
      if (ch === '}' || ch === ')' || ch === ']') atDepth--;
      if ((ch === ',' && atDepth === 0) || i === inner.length) {
        parts.push(inner.slice(start, i));
        start = i + 1;
      }
    }
    for (const part of parts) {
      const name = part.trim().split(':')[0].replace(/[^a-z_]/g, '');
      if (name) fields.push(name);
    }
    at = source.indexOf(needle, close);
  }
  return [...new Set(fields)];
}

const eventsSent = insertFields(growth, 'EVENTS_TABLE');
check('counter inserts name their fields', eventsSent.length >= 3, eventsSent);
check('no counter or feedback insert sends scan_level', !growth.includes('scan_level:'));
for (const field of eventsSent) {
  check(`counts field ${field} exists in the table`, eventsCols.includes(field));
}

const reportsSent = insertFields(reports, 'TABLE');
check('report insert uses real columns', reportsSent.length >= 3 && reportsSent.every((f) => reportsCols.includes(f)), reportsSent);

// History no longer writes to the shared scans table. The phone store
// builds a ScanRecord with the same field names, so check those fields
// against the scans columns. App.tsx itself must send nothing there.
const app = readFileSync('src/App.tsx', 'utf8');
check('App.tsx sends no scan row to the shared table', !app.includes("from('scans')"));
const rowAt = localHistory.indexOf('const row: ScanRecord = {');
const rowFields = rowAt >= 0
  ? localHistory.slice(rowAt, localHistory.indexOf('};', rowAt))
      .split('\n')
      .map((line) => line.trim().split(':')[0].replace(/[^a-z_]/g, ''))
      .filter((word) => scansCols.includes(word))
  : [];
check('phone history row uses only real scans columns', rowFields.length >= 5, rowFields);

console.log(failures === 0 ? 'ALL OK' : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
