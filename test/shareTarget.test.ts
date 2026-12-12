// Share-target test — runs with: npx tsx test/shareTarget.test.ts
//
// Android puts the shared message on the URL as share_text and share_url.
// We check the exact text that comes out, including the decoding of "+" and
// percent-encoded characters.

import { readShareTarget } from '../src/lib/shareTarget';

interface Case {
  name: string;
  query: string;
  expected: string;
}

const cases: Case[] = [
  {
    name: 'both fields',
    query: 'share_title=Hi&share_text=Your+account+is+blocked&share_url=https%3A%2F%2Fpaytm-verify.com%2Flogin',
    expected: 'Your account is blocked https://paytm-verify.com/login',
  },
  {
    name: 'text only',
    query: 'share_text=URGENT%3A+verify+your+OTP+now',
    expected: 'URGENT: verify your OTP now',
  },
  {
    name: 'url only',
    query: 'share_url=https%3A%2F%2Fbit.ly%2Fverify-account',
    expected: 'https://bit.ly/verify-account',
  },
  {
    name: 'empty',
    query: '',
    expected: '',
  },
  {
    name: 'title only is ignored',
    query: 'share_title=WhatsApp',
    expected: '',
  },
  {
    name: 'encoded characters and a plus sign',
    query: 'share_text=50%25+off+caf%C3%A9+%26+bar%2C+call+%2B1+800+555&share_url=https%3A%2F%2Fx.io%2Fa%3Fb%3D1',
    expected: '50% off café & bar, call +1 800 555 https://x.io/a?b=1',
  },
];

const failures: string[] = [];
let passed = 0;

for (const c of cases) {
  const actual = readShareTarget(new URLSearchParams(c.query));
  const ok = actual === c.expected;

  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${c.name.padEnd(28)} out=${JSON.stringify(actual)}`);
  if (ok) {
    passed++;
  } else {
    failures.push(`${c.name}: expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(actual)}`);
  }
}

console.log(`\n${passed}/${cases.length} share-target cases passed` + (failures.length ? `\n${failures.length} FAILURE(S)` : ''));
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
} else {
  console.log('All share-target tests passed.');
}
