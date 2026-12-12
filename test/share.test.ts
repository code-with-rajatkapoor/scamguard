// Share-message test — runs with: npx tsx test/share.test.ts
//
// The share text is what a user sends to family, so we check the exact string
// for four cases: a danger result, a safe result, a result with no reason, and
// a result with a very long reason.

import { buildShareText } from '../src/lib/share';
import type { DetectedIndicator } from '../src/types';

interface Case {
  name: string;
  result: Parameters<typeof buildShareText>[0];
  expected?: string;
  // Extra checks for cases where the exact text depends on the input length.
  check?: (out: string) => string | null;
}

function indicator(
  severity: DetectedIndicator['severity'],
  match?: string,
  label = 'Urgency / Time Pressure'
): DetectedIndicator {
  return {
    type: 'urgency',
    label,
    description: 'Creates a false sense of urgency.',
    severity,
    match,
  };
}

const LONG_REASON =
  'your account will be suspended within twenty four hours unless you verify your identity immediately by clicking this link and entering your password and one time code';

// A long reason that already ends with a full stop. The message must end with
// one "..." and must not turn it into "....".
const LONG_STOP_REASON =
  'Alert. Your account will be frozen in two hours unless you verify your identity at the link below.';

/** Split a share message into its reason part and the rest. */
function splitReason(out: string): { reason: string; tail: string } {
  const out2 = out;
  const afterWhy = out2.slice(out2.indexOf('Why: ') + 'Why: '.length);
  const marker = ' Check a message free: ';
  const at = afterWhy.indexOf(marker);
  return { reason: afterWhy.slice(0, at), tail: afterWhy.slice(at) };
}

const cases: Case[] = [
  {
    name: 'danger result',
    result: {
      riskLevel: 'danger',
      riskScore: 82,
      indicators: [indicator('high', 'URGENT'), indicator('medium', 'click here')],
    },
    expected:
      'ScamGuard: DANGER 82/100. Why: URGENT. Check a message free: https://scamguard-omega.vercel.app',
  },
  {
    name: 'safe result',
    result: { riskLevel: 'safe', riskScore: 0, indicators: [] },
    expected:
      'ScamGuard: SAFE 0/100. Why: no scam patterns found. Check a message free: https://scamguard-omega.vercel.app',
  },
  {
    name: 'missing reason',
    result: { riskLevel: 'caution', riskScore: 45, indicators: [] },
    expected:
      'ScamGuard: CAUTION 45/100. Why: scam warning signs found. Check a message free: https://scamguard-omega.vercel.app',
  },
  {
    name: 'no level or score',
    result: {},
    expected: 'ScamGuard: check a message for scam signs free: https://scamguard-omega.vercel.app',
  },
  {
    name: 'very long reason',
    result: { riskLevel: 'danger', riskScore: 95, indicators: [indicator('high', LONG_REASON)] },
    check: (out) => {
      const prefix = 'ScamGuard: DANGER 95/100. Why: ';
      if (!out.startsWith(prefix)) return 'wrong prefix';
      const { reason } = splitReason(out);
      if (reason.length > 80) return `reason too long: ${reason.length} chars`;
      if (!reason.endsWith('...')) return 'reason not marked as cut';
      if (out.includes('....')) return 'doubled stop after the ellipsis';
      const body = reason.slice(0, -3);
      if (!LONG_REASON.startsWith(body)) return 'reason is not the start of the original text';
      if (LONG_REASON[body.length] !== ' ') return 'reason was cut mid-word';
      if (out.length > 200) return `whole message too long: ${out.length} chars`;
      return null;
    },
  },
  {
    name: 'long reason ends with a stop',
    result: {
      riskLevel: 'danger',
      riskScore: 95,
      indicators: [indicator('high', LONG_STOP_REASON)],
    },
    check: (out) => {
      const { reason, tail } = splitReason(out);
      if (out.includes('....')) return 'doubled stop after the ellipsis';
      if (!reason.endsWith('...')) return 'reason not marked as cut';
      if (reason.length > 80) return `reason too long: ${reason.length} chars`;
      if (tail !== ' Check a message free: https://scamguard-omega.vercel.app') return 'wrong tail';
      if (!reason.startsWith('Alert. Your account will be frozen')) return 'reason lost the first sentence';
      if (LONG_STOP_REASON.length <= 80) return 'test input is not long enough to be trimmed';
      if (out.length > 200) return `whole message too long: ${out.length} chars`;
      return null;
    },
  },
];

const failures: string[] = [];
let passed = 0;

for (const c of cases) {
  const actual = buildShareText(c.result);
  const problems: string[] = [];

  if (c.expected !== undefined && actual !== c.expected) {
    problems.push(`expected ${JSON.stringify(c.expected)}`);
  }
  if (c.check) {
    const problem = c.check(actual);
    if (problem) problems.push(problem);
  }

  const ok = problems.length === 0;
  if (ok) passed++;

  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${c.name.padEnd(16)} len=${actual.length} out=${JSON.stringify(actual)}`);
  if (!ok) failures.push(`${c.name}: ${problems.join('; ')}`);
}

console.log(`\n${passed}/${cases.length} share cases passed` + (failures.length ? `\n${failures.length} FAILURE(S)` : ''));
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
} else {
  console.log('All share tests passed.');
}
