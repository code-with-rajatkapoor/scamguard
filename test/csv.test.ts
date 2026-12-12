// CSV cell-quoting test — runs with: npx tsx test/csv.test.ts
//
// The exported history is a CSV file. A summary that holds a comma, a double
// quote or a line break must not break the columns, so we check the exact
// output string for each case.

import { csvCell } from '../src/lib/csv';

type Case = { name: string; input: string; expected: string };

const cases: Case[] = [
  { name: 'plain value', input: 'Safe message', expected: 'Safe message' },
  { name: 'value with a comma', input: 'Score 82, suspicious', expected: '"Score 82, suspicious"' },
  { name: 'value with a double quote', input: 'He said "verify" now', expected: '"He said ""verify"" now"' },
  { name: 'value with a line break', input: 'line one\nline two', expected: '"line one\nline two"' },
];

const failures: string[] = [];
let passed = 0;

for (const c of cases) {
  const actual = csvCell(c.input);
  const ok = actual === c.expected;

  console.log(
    `[${ok ? 'PASS' : 'FAIL'}] ${c.name.padEnd(26)} in=${JSON.stringify(c.input)} -> out=${JSON.stringify(actual)}`
  );

  if (ok) {
    passed++;
  } else {
    failures.push(`${c.name}: expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(actual)}`);
  }
}

console.log(`\n${passed}/${cases.length} csv cases passed` + (failures.length ? `\n${failures.length} FAILURE(S)` : ''));
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
} else {
  console.log('All csv tests passed.');
}
