// Identifier test — runs with: npx tsx test/identifiers.test.ts
//
// UPI IDs and phone numbers are where the money leaves. We check what is found
// (and what is skipped) and the exact verdict score and reasons.

import { findPhoneNumbers, findUpiIds, rateIdentifier } from '../src/lib/identifiers';
import type { IdentifierKind } from '../src/lib/identifiers';

interface Case {
  name: string;
  run: () => { values: string[]; verdicts: { value: string; score: number; reasons: string[] }[] };
  expectedValues: string[];
  expectedScores?: number[];
  expectedReasons?: string[];
}

function upiCase(name: string, text: string, expectedValues: string[], scores?: number[]) {
  return {
    name,
    run: () => {
      const found = findUpiIds(text);
      const values = found.map((f) => f.value);
      return {
        values,
        verdicts: values.map((value) => ({ value, ...rateIdentifier('upi', value) })),
      };
    },
    expectedValues,
    expectedScores: scores,
  };
}

function phoneCase(name: string, text: string, expectedValues: string[], scores?: number[]) {
  return {
    name,
    run: () => {
      const found = findPhoneNumbers(text);
      const values = found.map((f) => f.value);
      return {
        values,
        verdicts: values.map((value) => ({ value, ...rateIdentifier('phone', value) })),
      };
    },
    expectedValues,
    expectedScores: scores,
  };
}

function rateCase(name: string, kind: IdentifierKind, value: string, score: number, reasons: string[]) {
  return {
    name,
    run: () => ({ values: [value], verdicts: [{ value, ...rateIdentifier(kind, value) }] }),
    expectedValues: [value],
    expectedScores: [score],
    expectedReasons: reasons,
  };
}

const cases: Case[] = [
  upiCase('clean UPI ID', 'Please pay to rajat@okhdfcbank today.', ['rajat@okhdfcbank'], [5]),
  upiCase('brand-lookalike UPI ID', 'Transfer to paytm-verify@ybl now.', ['paytm-verify@ybl'], [50]),
  upiCase('e-mail must not match', 'Mail me at rajat@gmail.com or rajat@yahoo.co.in.', []),
  upiCase(
    'UPI ID before a full stop',
    'Please transfer to rajat@okhdfcbank.',
    ['rajat@okhdfcbank'],
    [5]
  ),
  phoneCase('phone with +91 and spaces', 'Call +91 98765 43210 now.', ['+91 98765 43210'], [5]),
  phoneCase('phone with dashes', 'Call 98765-43210 now.', ['98765-43210'], [5]),
  rateCase('short code', 'phone', '57575', 25, [
    'the number looks like a service or short code, not a personal mobile number',
  ]),
  rateCase('invalid number', 'phone', '12345 67890', 45, ['the number is not a valid Indian mobile number']),
  rateCase('service number', 'phone', '1800123456', 25, [
    'the number looks like a service or short code, not a personal mobile number',
  ]),
  {
    name: 'UPI ID and number together',
    run: () => {
      const text = 'Send Rs 500 to rajat@ybl or call 9876543210 today.';
      const values = [...findUpiIds(text), ...findPhoneNumbers(text)].map((f) => f.value);
      return {
        values,
        verdicts: [
          { value: values[0], ...rateIdentifier('upi', values[0]) },
          { value: values[1], ...rateIdentifier('phone', values[1]) },
        ],
      };
    },
    expectedValues: ['rajat@ybl', '9876543210'],
    expectedScores: [5, 5],
  },
];

const failures: string[] = [];
let passed = 0;

for (const c of cases) {
  const out = c.run();
  const problems: string[] = [];

  if (JSON.stringify(out.values) !== JSON.stringify(c.expectedValues)) {
    problems.push(`values: expected ${JSON.stringify(c.expectedValues)}, got ${JSON.stringify(out.values)}`);
  }

  out.verdicts.forEach((v, index) => {
    const expectedScore = c.expectedScores?.[index];
    if (typeof expectedScore === 'number' && v.score !== expectedScore) {
      problems.push(`${v.value}: expected score ${expectedScore}, got ${v.score}`);
    }
    if (v.reasons.length < 1 || v.reasons.length > 3) {
      problems.push(`${v.value}: expected 1 to 3 reasons, got ${v.reasons.length}`);
    }
    const expectedReason = c.expectedReasons?.[index];
    if (expectedReason && v.reasons[0] !== expectedReason) {
      problems.push(`${v.value}: expected first reason ${JSON.stringify(expectedReason)}, got ${JSON.stringify(v.reasons[0])}`);
    }
  });

  const ok = problems.length === 0;
  if (ok) passed++;

  console.log(
    `[${ok ? 'PASS' : 'FAIL'}] ${c.name.padEnd(26)} values=${JSON.stringify(out.values)} ` +
      `scores=${JSON.stringify(out.verdicts.map((v) => v.score))}`
  );

  for (const v of out.verdicts) {
    console.log(`         ${v.value} -> ${v.score}: ${v.reasons.join(' | ')}`);
  }
  if (!ok) failures.push(`${c.name}: ${problems.join('; ')}`);
}

console.log(`\n${passed}/${cases.length} identifier cases passed` + (failures.length ? `\n${failures.length} FAILURE(S)` : ''));
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
} else {
  console.log('All identifier tests passed.');
}
