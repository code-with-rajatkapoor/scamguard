// Reason labels test — runs with: npx tsx test/reasonLabels.test.ts
//
// The label and why-line under each result must follow the chosen
// language. Every type the detector can emit must have a label in all six
// languages, in native script only. Real detector output is checked, and
// the scores must stay exactly as before (text change only).

import { readFileSync } from 'node:fs';
import { loadAllLanguages, LANGS, LATIN_ALLOW_LIST, TRANSLATIONS, tLabel, tRule } from '../src/lib/i18n';
import { analyzeText } from '../src/lib/detector';

// The five other languages live in their own files now. Load them first.
await loadAllLanguages();

const failures: string[] = [];
let passed = 0;

function check(name: string, ok: boolean, detail = '') {
  if (ok) { passed++; console.log(`[PASS] ${name}`); }
  else { failures.push(`${name}${detail ? ': ' + detail : ''}`); console.log(`[FAIL] ${name}${detail ? ' ' + detail : ''}`); }
}

function latinLetters(value: string): string {
  let stripped = value;
  for (const word of LATIN_ALLOW_LIST) stripped = stripped.split(word).join('');
  return (stripped.match(/[A-Za-z]/g) ?? []).join('');
}

// Every type the code can emit.
const TYPES = [
  'urgency', 'threat', 'money_request', 'credential_harvest', 'impersonation',
  'suspicious_link', 'personal_info', 'too_good', 'impersonal_greeting',
  'poor_grammar', 'spoofed_contact', 'romance_scam', 'subscription_scam',
  'investment_scam', 'job_scam', 'typosquatting', 'upi_id', 'phone_number', 'fake_screen',
];

// 1. Every type has a label in every language, non-empty, and different
//    from English in non-English languages (no English leak).
for (const lang of LANGS) {
  const missing = TYPES.filter((tp) => {
    const v = TRANSLATIONS[lang.code][`label_${tp}`];
    return typeof v !== 'string' || !v.trim();
  });
  check(`${lang.code} has all ${TYPES.length} labels`, missing.length === 0, missing.join(','));
  if (lang.code !== 'en') {
    const leaked = TYPES.filter((tp) => TRANSLATIONS[lang.code][`label_${tp}`] === TRANSLATIONS.en[`label_${tp}`]);
    check(`${lang.code} labels differ from English`, leaked.length === 0, leaked.join(','));
    const offenders = TYPES.filter((tp) => latinLetters(TRANSLATIONS[lang.code][`label_${tp}`]).length > 0);
    check(`${lang.code} labels are native script only`, offenders.length === 0, offenders.join(','));
  }
}

// 2. Pinned English labels (exact detector labels, unchanged).
const EN_LABELS: Record<string, string> = {
  urgency: 'Urgency / Time Pressure',
  threat: 'Threats & Intimidation',
  money_request: 'Requests for Money / Payment',
  credential_harvest: 'Credential Harvesting',
  impersonation: 'Authority Impersonation',
  suspicious_link: 'Suspicious Links',
  personal_info: 'Personal Information Requests',
  too_good: 'Too Good To Be True',
  impersonal_greeting: 'Impersonal / Vague Greeting',
  poor_grammar: 'Poor Grammar / Formatting',
  spoofed_contact: 'Mismatched Contact Info',
  romance_scam: 'Romance / Emotional Manipulation',
  subscription_scam: 'Fake Subscription / Service',
  investment_scam: 'Cryptocurrency / Investment Scam',
  job_scam: 'Fake Job / Employment Scam',
  typosquatting: 'Typosquatting / Fake Domain',
  upi_id: 'UPI ID found',
  phone_number: 'Phone number found',
  fake_screen: 'Fake Screen',
};
for (const [tp, label] of Object.entries(EN_LABELS)) {
  check(`English label ${tp}`, tLabel('en', tp) === label, JSON.stringify(tLabel('en', tp)));
}

// 3. Unknown type: no label (caller keeps the detector's own label).
check('unknown type gives empty label', tLabel('hi', 'no_such_type') === '' && tLabel('en', '') === '');

// 4. Real detector output: types present, scores pinned, labels translate.
const cases: { text: string; score: number; level: string; types: string[] }[] = [
  {
    text: 'URGENT: Your bank account will be blocked in 2 hours. Verify now at http://paytm-verify.com/login and share your OTP now or lose all money.',
    score: 100, level: 'danger',
    types: ['urgency', 'threat', 'credential_harvest', 'impersonation', 'suspicious_link', 'personal_info', 'typosquatting'],
  },
  {
    text: 'Send Rs 500 to ramesh@ybl now, your prize is waiting',
    score: 32, level: 'caution',
    types: ['money_request', 'upi_id'],
  },
  {
    text: 'Call +91 98765 43210 for your refund',
    score: 16, level: 'safe',
    types: ['spoofed_contact', 'phone_number'],
  },
];

for (const c of cases) {
  const r = analyzeText(c.text);
  const indTypes = r.indicators.map((i) => i.type);
  const matchTypes = [...new Set(r.matches.map((m) => m.type).filter(Boolean))];
  const okScore = r.riskScore === c.score && r.riskLevel === c.level;
  const okTypes = c.types.every((tp) => indTypes.includes(tp)) && c.types.every((tp) => matchTypes.includes(tp));
  check(`detector ${c.score} ${c.level} types`, okScore && okTypes, `score=${r.riskScore}/${c.level} ind=${indTypes.join(',')} match=${matchTypes.join(',')}`);

  // Every indicator label translates in every language.
  for (const lang of LANGS) {
    const ok = r.indicators.every((i) => {
      const shown = tLabel(lang.code, i.type) || i.label;
      return shown.trim() !== '' && (lang.code === 'en' || latinLetters(shown) === '');
    });
    check(`indicators translate ${lang.code} score=${c.score}`, ok);
  }
  // Matches carry a type, so the tooltip can translate too.
  const okMatches = r.matches.every((m) => typeof m.type === 'string' && m.type.length > 0);
  check(`matches carry type score=${c.score}`, okMatches, r.matches.map((m) => m.label).join(','));
}

// 5. The why-line follows the language via tRule (already existed, pinned).
check('Hindi why-line for urgency', tRule('hi', 'urgency', 'fallback') === TRANSLATIONS.hi.rule_urgency);
check('unknown type why-line keeps fallback', tRule('hi', 'nope', 'keep me') === 'keep me');

// 6. The list component shows the translated label, not the raw English one.
const list = readFileSync('src/components/IndicatorList.tsx', 'utf8');
check('IndicatorList uses tLabel', list.includes('tLabel(lang, indicator.type)'));
check('IndicatorList does not print raw label alone', !/\{indicator\.label\}/.test(list));

const app = readFileSync('src/App.tsx', 'utf8');
check('tooltip uses tLabel', app.includes("tLabel(lang, reason.type"));
check('tooltip why-line uses tRule', app.includes("tRule(lang, reason.type"));

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
}
