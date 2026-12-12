// Report identifier test — runs with: npx tsx test/reports.test.ts
//
// The shared list only works when every client writes the same value for the
// same identifier, so we check the exact normalised output.

import { canSubmitReport, normaliseIdentifier, reportUiState } from '../src/lib/reports';
import type { ReportKind } from '../src/lib/reports';

interface Case {
  name: string;
  kind: ReportKind;
  input: string;
  expected: string;
}

const cases: Case[] = [
  { name: 'UPI lower case', kind: 'upi', input: 'rajat@okhdfcbank', expected: 'rajat@okhdfcbank' },
  { name: 'UPI upper case', kind: 'upi', input: 'RAJAT@OKHDFCBANK', expected: 'rajat@okhdfcbank' },
  { name: 'UPI with spaces', kind: 'upi', input: '  rajat @ okhdfcbank  ', expected: 'rajat@okhdfcbank' },
  { name: 'phone with +91', kind: 'phone', input: '+91 98765 43210', expected: '9876543210' },
  { name: 'phone with leading 0', kind: 'phone', input: '09876543210', expected: '9876543210' },
  { name: 'phone with dashes', kind: 'phone', input: '98765-43210', expected: '9876543210' },
];

const failures: string[] = [];
let passed = 0;

for (const c of cases) {
  const actual = normaliseIdentifier(c.kind, c.input);
  const ok = actual === c.expected;

  console.log(
    `[${ok ? 'PASS' : 'FAIL'}] ${c.kind.padEnd(5)} ${c.name.padEnd(22)} in=${JSON.stringify(c.input)} -> out=${JSON.stringify(actual)}`
  );

  if (ok) {
    passed++;
  } else {
    failures.push(`${c.name}: expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(actual)}`);
  }
}

// A fast double click must not send the same report twice. The click handler
// and the button's disabled state share this guard.
const guardCases = [
  { name: 'new identifier is allowed', key: 'rajat@okhdfcbank', reported: {}, pending: {}, expected: true },
  { name: 'empty key is refused', key: '', reported: {}, pending: {}, expected: false },
  { name: 'already reported is refused', key: 'rajat@okhdfcbank', reported: { 'rajat@okhdfcbank': true }, pending: {}, expected: false },
  { name: 'in-flight report is refused', key: 'rajat@okhdfcbank', reported: {}, pending: { 'rajat@okhdfcbank': true }, expected: false },
];

for (const c of guardCases) {
  const actual = canSubmitReport(c.key, c.reported, c.pending);
  const ok = actual === c.expected;

  console.log(`[${ok ? 'PASS' : 'FAIL'}] guard ${c.name.padEnd(28)} -> ${actual}`);

  if (ok) {
    passed++;
  } else {
    failures.push(`guard ${c.name}: expected ${c.expected}, got ${actual}`);
  }
}

// A reported row shows one state. The count and the button must disappear.
const stateCases = [
  { name: 'not reported, not sending', reported: false, pending: false, expected: 'ready' },
  { name: 'not reported, sending', reported: false, pending: true, expected: 'sending' },
  { name: 'reported while a request is pending', reported: true, pending: true, expected: 'reported' },
];

for (const c of stateCases) {
  const actual = reportUiState(c.reported, c.pending);
  const ok = actual === c.expected;

  console.log(`[${ok ? 'PASS' : 'FAIL'}] state ${c.name.padEnd(36)} -> ${actual}`);

  if (ok) {
    passed++;
  } else {
    failures.push(`state ${c.name}: expected ${c.expected}, got ${actual}`);
  }
}

const total = cases.length + guardCases.length + stateCases.length;
console.log(`\n${passed}/${total} report cases passed` + (failures.length ? `\n${failures.length} FAILURE(S)` : ''));
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
} else {
  console.log('All report tests passed.');
}
