// Top-scams test — runs with: npx tsx test/topScams.test.ts
//
// The public page must never show a group with fewer than two reports, must
// never show a full identifier, and must drop anything older than 7 days.

import { describeAge, groupReports, maskIdentifier } from '../src/lib/topScams';
import type { ReportRow } from '../src/lib/topScams';
import type { ReportKind } from '../src/lib/reports';

const now = new Date('2026-12-12T12:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

function daysAgo(days: number): string {
  return new Date(now.getTime() - days * DAY).toISOString();
}

function row(identifier: string, kind: ReportKind, days: number): ReportRow {
  return { identifier, identifier_kind: kind, created_at: daysAgo(days) };
}

interface Case {
  name: string;
  run: () => unknown;
  expected: unknown;
}

const cases: Case[] = [
  {
    name: 'two reports of the same identifier',
    run: () => groupReports([row('rajat@ybl', 'upi', 1), row('rajat@ybl', 'upi', 2)], now),
    expected: [{ identifier: 'rajat@ybl', kind: 'upi', count: 2, lastReportedAt: daysAgo(1) }],
  },
  {
    name: 'one report is dropped',
    run: () => groupReports([row('solo@ybl', 'upi', 1)], now),
    expected: [],
  },
  {
    name: 'report older than 7 days is dropped',
    run: () => groupReports([row('old@ybl', 'upi', 8), row('old@ybl', 'upi', 9)], now),
    expected: [],
  },
  {
    name: 'sorted by count then newest',
    run: () =>
      groupReports(
        [row('a@ybl', 'upi', 1), row('a@ybl', 'upi', 3), row('b@ybl', 'upi', 2), row('b@ybl', 'upi', 3), row('b@ybl', 'upi', 4)],
        now
      ),
    expected: [
      { identifier: 'b@ybl', kind: 'upi', count: 3, lastReportedAt: daysAgo(2) },
      { identifier: 'a@ybl', kind: 'upi', count: 2, lastReportedAt: daysAgo(1) },
    ],
  },
  {
    name: 'cap at 20 items',
    run: () => {
      const rows: ReportRow[] = [];
      for (let i = 0; i < 25; i += 1) {
        const number = `98765432${String(i).padStart(2, '0')}`;
        rows.push(row(number, 'phone', 1), row(number, 'phone', 2));
      }
      const list = groupReports(rows, now);
      return { length: list.length, first: list[0]?.count, last: list[list.length - 1]?.count };
    },
    expected: { length: 20, first: 2, last: 2 },
  },
  {
    name: 'phone masking',
    run: () => maskIdentifier('phone', '9876543210'),
    expected: '98******10',
  },
  {
    name: 'UPI masking',
    run: () => maskIdentifier('upi', 'rajat@ybl'),
    expected: 'r***t@ybl',
  },
  {
    name: 'describeAge today and 3 days ago',
    run: () => [describeAge(daysAgo(0), now), describeAge(daysAgo(3), now), describeAge(daysAgo(1), now)],
    expected: ['today', '3 days ago', 'yesterday'],
  },
];

const failures: string[] = [];
let passed = 0;

for (const c of cases) {
  const actual = c.run();
  const ok = JSON.stringify(actual) === JSON.stringify(c.expected);

  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${c.name.padEnd(32)} out=${JSON.stringify(actual)}`);
  if (ok) {
    passed++;
  } else {
    failures.push(`${c.name}: expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(actual)}`);
  }
}

console.log(`\n${passed}/${cases.length} top-scams cases passed` + (failures.length ? `\n${failures.length} FAILURE(S)` : ''));
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
} else {
  console.log('All top-scams tests passed.');
}
