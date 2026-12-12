// History header test — runs with: npx tsx test/history.test.ts
//
// The sidebar query loads at most 50 rows. A full list must say "latest 50",
// not claim that 50 is the total number of scans.

import { HISTORY_QUERY_LIMIT, historyCountLabel } from '../src/lib/history';

interface Case {
  name: string;
  count: number;
  limit?: number;
  expected: string;
}

const cases: Case[] = [
  { name: 'empty list', count: 0, expected: '0 scans' },
  { name: 'one scan is singular', count: 1, expected: '1 scan' },
  { name: 'two scans', count: 2, expected: '2 scans' },
  { name: 'below the limit', count: 49, expected: '49 scans' },
  { name: 'exactly the limit', count: HISTORY_QUERY_LIMIT, expected: 'latest 50 scans' },
  { name: 'a full page', count: HISTORY_QUERY_LIMIT + 1, expected: 'latest 50 scans' },
  { name: 'custom limit', count: 5, limit: 5, expected: 'latest 5 scans' },
];

const failures: string[] = [];
let passed = 0;

for (const c of cases) {
  const actual = historyCountLabel(c.count, c.limit);
  const ok = actual === c.expected;

  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${c.name.padEnd(26)} count=${c.count} -> ${JSON.stringify(actual)}`);

  if (ok) {
    passed++;
  } else {
    failures.push(`${c.name}: expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(actual)}`);
  }
}

console.log(`\n${passed}/${cases.length} history cases passed` + (failures.length ? `\n${failures.length} FAILURE(S)` : ''));
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
} else {
  console.log('All history tests passed.');
}
