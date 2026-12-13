// Detector engine test suite — runs with: npx tsx test/detector.test.ts
//
// The invariant we verify here is the one that matters for a scam detector:
//   1. Every scam text is flagged at least "caution" (score >= 30) -- never "safe".
//   2. Egregious scams with several strong indicators reach "danger" (>= 65).
//   3. Clean, legitimate texts stay "safe" (score < 30).
//   4. Empty input yields a 0-score "safe" result and scores are capped at 100.
//
// Each case also pins the exact score, so a pattern change cannot move an old
// verdict by even one point.
//
// Run: npx tsx test/detector.test.ts

import { analyzeText } from '../src/lib/detector';

type ScamCase = {
  kind: 'scam';
  name: string;
  text: string;
  expectLevel: 'danger' | 'caution';
  minScore: number;
  exactScore: number;
};

type SafeCase = {
  kind: 'safe';
  name: string;
  text: string;
  maxScore: number;
  exactScore: number;
};

type Case = ScamCase | SafeCase;

function scam(
  name: string,
  text: string,
  expectLevel: 'danger' | 'caution',
  minScore: number,
  exactScore: number
): ScamCase {
  return { kind: 'scam', name, text, expectLevel, minScore, exactScore };
}

function safe(name: string, text: string, maxScore: number, exactScore: number): SafeCase {
  return { kind: 'safe', name, text, maxScore, exactScore };
}

const scamCases: ScamCase[] = [
  scam(
    'bank phishing (account lock + OTP + fake domain)',
    'Dear Customer, your HDFC account is locked due to suspicious activity. Verify now at http://hdfc-bank-verify.xyz and confirm your OTP and password.',
    'danger',
    65,
    100
  ),
  scam(
    'credential harvest (fake login link)',
    'Click here to verify your account: http://login-verify.top and enter your password, OTP and CVV immediately.',
    'danger',
    65,
    94
  ),
  scam(
    'lottery / prize scam (gift card + processing fee)',
    'You have been chosen to win a $5,000 gift card. Send your credit card number plus a $20 processing fee to claim.',
    'danger',
    65,
    68
  ),
];

const borderlineScamCases: ScamCase[] = [
  scam(
    'romance / money-transfer scam (mild indicators)',
    'I am a soldier deployed overseas and need help transferring $2,000. Send your bank card and $300 for fees to complete this.',
    'caution',
    30,
    32
  ),
  scam(
    'urgent payment to an unknown UPI ID (rupee amount)',
    'URGENT: verify now, pay Rs 500 to demo-check@ybl immediately.',
    'caution',
    56,
    56
  ),
  scam(
    'fake job / check-deposit scam',
    'You have been hired. Deposit this check and wire the remaining balance to our Bitcoin wallet at http://google-jobs-offer.online.',
    'danger',
    65,
    100
  ),
  scam(
    'urgency / legal threat',
    'Your bank account will be suspended in 2 hours. Legal action and arrest will follow if you fail to verify now.',
    'danger',
    65,
    86
  ),
  // Realistic shapes: transliterated Hindi, no brand, no link. Scores pinned.
  scam(
    'matrimonial visa fee (Rs amount first)',
    'Namaste aunty ji, ladka America mein job karta hai. Shaadi pakki karne ke liye pehle Rs 15,000 bhejo, visa ki fee hai. Kal ticket bhej dunga.',
    'caution',
    30,
    30
  ),
  scam(
    'investment paisa double (Hinglish)',
    'Sirf 7 din mein paisa double! Rs 10,000 dalo, Rs 20,000 milega. Daily profit screenshot group mein hai. Join karo abhi.',
    'caution',
    30,
    54
  ),
  scam(
    'electricity disconnect (turant)',
    'Bijli vibhag: Aapka bill pending hai, kal connection kat jayega. Call karo 98765 43210 par aur turant payment karo.',
    'caution',
    30,
    54
  ),
  scam(
    'family emergency (bhej do Rs)',
    'Mummy, main accident mein hoon, hospital mein paisa chahiye. Turant Rs 20,000 bhej do is number par, call mat karo.',
    'danger',
    65,
    70
  ),
  scam(
    'polite collect request (bhej dijiye Rs)',
    'Namaste, aapko ek payment request bheji hai. Pehle Rs 199 bhej dijiye, baaki paisa kal milega. Dhanyavaad.',
    'caution',
    30,
    30
  ),
];

const safeCases: SafeCase[] = [
  safe(
    'normal follow-up email',
    'Hi, just following up on the project timeline. Can we meet Thursday to review the design mockups? No action needed until next week.',
    30,
    0
  ),
  safe(
    'work thanks message',
    'Thanks for the Q3 update. The notes look solid and I agree with the Thursday review slot.',
    30,
    0
  ),
  safe(
    'personal message',
    'Dear Sarah, I hope you are well. The meeting went well yesterday and I look forward to our call.',
    30,
    0
  ),
  // A plain amount of money with no payment verb must not trip the new rule.
  safe('chat about a price', 'The tickets cost 500 rupees each, we can book on Thursday.', 30, 0),
  // No money verb and no doom word: a plain Hindi chat stays safe.
  safe('office meeting (Hinglish, no urgency verb)', 'Kal subah 10 baje meeting hai, design review karenge. Koi kaam nahi hai.', 30, 0),
  safe('friend repay (future, no bhej Rs form)', 'Hi, I will return the Rs 500 I borrowed tomorrow evening when I reach home.', 30, 0),
];

const emptyCase: SafeCase = {
  kind: 'safe',
  name: 'empty string',
  text: '',
  maxScore: 30,
  exactScore: 0,
};

const cases: Case[] = [...scamCases, ...borderlineScamCases, ...safeCases, emptyCase];
const failures: string[] = [];
let passed = 0;

for (const c of cases) {
  const r = analyzeText(c.text);
  let ok: boolean;

  if (c.kind === 'scam') {
    const levelOK = r.riskLevel === c.expectLevel && r.riskScore >= c.minScore;
    ok = levelOK && r.riskScore === c.exactScore;
    if (!ok) {
      const reasons: string[] = [];
      if (r.riskLevel !== c.expectLevel) reasons.push(`level: expected ${c.expectLevel}, got ${r.riskLevel}`);
      if (r.riskScore < c.minScore) reasons.push(`score: expected >= ${c.minScore}, got ${r.riskScore}`);
      if (r.riskScore !== c.exactScore) reasons.push(`exact score: expected ${c.exactScore}, got ${r.riskScore}`);
      failures.push(`[${c.name}]\n  ${c.text.slice(0, 60)}...\n  ${reasons.join('; ')}`);
    }
  } else {
    const levelOK = r.riskLevel === 'safe' && r.riskScore < c.maxScore;
    ok = levelOK && r.riskScore === c.exactScore;
    if (!ok) {
      const reasons: string[] = [];
      if (r.riskLevel !== 'safe') reasons.push(`level: expected safe, got ${r.riskLevel}`);
      if (r.riskScore >= c.maxScore) reasons.push(`score: expected < ${c.maxScore}, got ${r.riskScore}`);
      if (r.riskScore !== c.exactScore) reasons.push(`exact score: expected ${c.exactScore}, got ${r.riskScore}`);
      failures.push(`[${c.name}]\n  ${c.text.slice(0, 60)}...\n  ${reasons.join('; ')}`);
    }
  }

  if (ok) passed++;
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${c.name.padEnd(46)} => level=${r.riskLevel.padEnd(7)} score=${r.riskScore}`);
}

// Max-length cap check
const long = 'A'.repeat(10000) + 'SCAM';
const longResult = analyzeText(long);
console.log(`[INFO] 10000-char text => score=${longResult.riskScore} (cap <= 100)${longResult.riskScore > 100 ? '  <-- CAP BROKEN' : ''}`);
const capOk = longResult.riskScore <= 100;
if (!capOk) failures.push('[max-length cap] score exceeds 100 on a 10000-char input');

console.log(`\n${passed}/${cases.length} detector cases passed` + (failures.length ? `\n${failures.length} FAILURE(S)` : ''));
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
} else {
  console.log('All detector tests passed.');
}
