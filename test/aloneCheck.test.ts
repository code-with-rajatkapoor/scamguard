// Alone check test — runs with: npx tsx test/aloneCheck.test.ts
//
// A link or a phone number alone goes through the main check. These cases pin
// the kind, whether it is a short link, the main-check score, and the plain
// note key. Normal messages must stay kind=other with no note, and the main
// check scores must not change.

import { analyzeText } from '../src/lib/detector';
import { aloneKind, aloneNoteKey, isShortLink } from '../src/lib/aloneCheck';

interface Case {
  name: string;
  text: string;
  kind: string;
  short: boolean;
  score: number;
  level: string;
  note: string;
}

const cases: Case[] = [
  { name: 'fake link with https', text: 'https://paytm-verify.com/login', kind: 'link', short: false, score: 84, level: 'danger', note: 'alone_link' },
  { name: 'fake link without https', text: 'paytm-verify.com/login', kind: 'link', short: false, score: 64, level: 'caution', note: 'alone_link' },
  { name: 'real link', text: 'https://www.google.com', kind: 'link', short: false, score: 16, level: 'safe', note: 'alone_link' },
  { name: 'short link with https', text: 'https://bit.ly/verify-account', kind: 'link', short: true, score: 20, level: 'safe', note: 'alone_short_link' },
  { name: 'short link without https', text: 'bit.ly/verify-account', kind: 'link', short: true, score: 0, level: 'safe', note: 'alone_short_link' },
  { name: 'tinyurl link', text: 'https://tinyurl.com/abc123', kind: 'link', short: true, score: 20, level: 'safe', note: 'alone_short_link' },
  { name: 'valid number', text: '9876543210', kind: 'number', short: false, score: 2, level: 'safe', note: 'alone_number_ok' },
  { name: 'valid number with +91', text: '+91 98765 43210', kind: 'number', short: false, score: 2, level: 'safe', note: 'alone_number_ok' },
  { name: 'invalid number', text: '12345 67890', kind: 'number', short: false, score: 0, level: 'safe', note: 'alone_number_bad_safe' },
  { name: 'service number', text: '1800123456', kind: 'number', short: false, score: 0, level: 'safe', note: 'alone_number_bad_safe' },
  { name: 'short code', text: '57575', kind: 'number', short: false, score: 0, level: 'safe', note: 'alone_number_bad_safe' },
  { name: 'helpline number', text: '1930', kind: 'number', short: false, score: 0, level: 'safe', note: 'alone_number_bad_safe' },
  { name: 'normal scam message', text: 'URGENT: Your bank account will be locked today. Share your OTP now or pay Rs 20,000 immediately.', kind: 'other', short: false, score: 100, level: 'danger', note: '' },
  { name: 'normal message with UPI ID', text: 'Please pay to rajat@okhdfcbank today.', kind: 'other', short: false, score: 2, level: 'safe', note: '' },
];

let passed = 0;
for (const c of cases) {
  const r = analyzeText(c.text);
  const kind = aloneKind(c.text);
  const short = isShortLink(c.text);
  const note = aloneNoteKey(c.text, r.riskLevel);
  const ok = kind === c.kind && short === c.short && r.riskScore === c.score && r.riskLevel === c.level && note === c.note;
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${c.name.padEnd(28)} kind=${kind} short=${short} ${r.riskScore} ${r.riskLevel} note=${JSON.stringify(note)}`);
  if (ok) passed++;
  else console.error(`  expected kind=${c.kind} short=${c.short} ${c.score} ${c.level} note=${JSON.stringify(c.note)}`);
}
console.log(`\n${passed}/${cases.length} alone-check cases passed`);
if (passed !== cases.length) process.exitCode = 1;
// Exit code 0 means every case passed; the runner must see a failure above.
