// CSV cell-quoting test — runs with: npx tsx test/csv.test.ts
//
// The exported history is a CSV file. A summary that holds a comma, a double
// quote or a line break must not break the columns, so we check the exact
// output string for each case.

import { buildHistoryCsv, csvCell } from '../src/lib/csv';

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

// Whole-row checks for the history export. The filtered export used to add a
// closing quote to every summary, and it did not quote commas or line breaks.
const HEADER = 'Timestamp,Risk Score,Risk Level,Indicators,Summary';
const baseRow = {
  created_at: '2026-12-12T10:00:00.000Z',
  risk_score: 82,
  risk_level: 'danger',
  detected_indicators: [{}, {}],
  summary: 'Score 82, suspicious',
};

type RowCase = { name: string; actual: string; expected: string };

const rowCases: RowCase[] = [
  {
    name: 'header only',
    actual: buildHistoryCsv([]),
    expected: HEADER,
  },
  {
    name: 'comma in the summary keeps one row',
    actual: buildHistoryCsv([baseRow]),
    expected: `${HEADER}\n2026-12-12T10:00:00.000Z,82,danger,2,"Score 82, suspicious"`,
  },
  {
    name: 'quote in the summary is doubled',
    actual: buildHistoryCsv([{ ...baseRow, summary: 'He said "verify" now' }]),
    expected: `${HEADER}\n2026-12-12T10:00:00.000Z,82,danger,2,"He said ""verify"" now"`,
  },
  {
    name: 'line break in the summary stays quoted',
    actual: buildHistoryCsv([{ ...baseRow, summary: 'line one\nline two' }]),
    expected: `${HEADER}\n2026-12-12T10:00:00.000Z,82,danger,2,"line one\nline two"`,
  },
  {
    name: 'plain summary has no stray quote',
    actual: buildHistoryCsv([{ ...baseRow, summary: 'Safe' }]),
    expected: `${HEADER}\n2026-12-12T10:00:00.000Z,82,danger,2,Safe`,
  },
];

for (const c of rowCases) {
  const ok = c.actual === c.expected;
  console.log(`[${ok ? 'PASS' : 'FAIL'}] history row: ${c.name}`);
  if (ok) {
    passed++;
  } else {
    failures.push(
      `history row ${c.name}: expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(c.actual)}`
    );
  }
}

const total = cases.length + rowCases.length;
console.log(`\n${passed}/${total} csv cases passed` + (failures.length ? `\n${failures.length} FAILURE(S)` : ''));
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
} else {
  console.log('All csv tests passed.');
}
