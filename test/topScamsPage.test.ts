// Top-scams page words test — runs with: npx tsx test/topScamsPage.test.ts
//
// Every word on the /top-scams page must exist in all six languages, in
// native script only (UPI is the one allowed Latin word). The age words
// must say today / yesterday / N days in the chosen language, and the
// page must not keep hard-coded English strings.

import { readFileSync } from 'node:fs';
import { loadAllLanguages, LANGS, LATIN_ALLOW_LIST, TRANSLATIONS, describeAgeFor, t, tCount } from '../src/lib/i18n';
import { WINDOW_DAYS } from '../src/lib/topScams';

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

const KEYS = [
  'top_intro', 'top_caution', 'top_loading',
  'top_col_identifier', 'top_col_type', 'top_col_reports', 'top_col_last',
  'top_empty_title', 'top_empty_hint', 'top_scan_button', 'top_footer',
  'age_today', 'age_yesterday', 'age_days', 'type_upi', 'type_phone',
];

for (const lang of LANGS) {
  const ok = KEYS.every((k) => typeof TRANSLATIONS[lang.code][k] === 'string' && TRANSLATIONS[lang.code][k].trim() !== '');
  check(`${lang.code} has all ${KEYS.length} page words`, ok);
  if (lang.code !== 'en') {
    const offenders = KEYS.filter((k) => latinLetters(TRANSLATIONS[lang.code][k]).length > 0);
    check(`${lang.code} page words are native script only`, offenders.length === 0, offenders.join(','));
    // No English leak: the string must not equal the English string.
    const leaked = KEYS.filter((k) => TRANSLATIONS[lang.code][k] === TRANSLATIONS.en[k]);
    check(`${lang.code} page words differ from English`, leaked.length === 0, leaked.join(','));
  }
}

// Exact English words (pinned).
check('English intro is exact',
  tCount('en', 'top_intro', WINDOW_DAYS) === 'Phone numbers and UPI IDs that people reported in the last 7 days. An identifier appears here only after at least two separate reports. Every identifier is partly hidden.',
  JSON.stringify(tCount('en', 'top_intro', WINDOW_DAYS)));
check('English caution is exact',
  t('en', 'top_caution') === 'A report is not proof. These are identifiers that people found suspicious, and the reports are not checked by anyone. Verify through official channels before you act, and never send money or codes to a number or UPI ID just because it is not listed here.',
  JSON.stringify(t('en', 'top_caution')));
check('English empty hint is exact',
  tCount('en', 'top_empty_hint', WINDOW_DAYS) === 'An identifier needs at least two reports in the last 7 days to appear here.',
  JSON.stringify(tCount('en', 'top_empty_hint', WINDOW_DAYS)));
check('English footer is exact',
  t('en', 'top_footer') === 'Reported identifiers are stored without names, accounts or message text.',
  JSON.stringify(t('en', 'top_footer')));

// The window number fills in, never a raw #.
for (const lang of LANGS) {
  const intro = tCount(lang.code, 'top_intro', WINDOW_DAYS);
  const hint = tCount(lang.code, 'top_empty_hint', WINDOW_DAYS);
  check(`${lang.code} intro and hint have the window number`, intro.includes(String(WINDOW_DAYS)) && hint.includes(String(WINDOW_DAYS)) && !intro.includes('#') && !hint.includes('#'), JSON.stringify(intro.slice(0, 40)));
}

// Age words in every language.
const now = new Date('2026-12-12T12:00:00Z');
const DAY = 24 * 60 * 60 * 1000;
const ago = (d: number) => new Date(now.getTime() - d * DAY).toISOString();

check('English ages', describeAgeFor('en', ago(0), now) === 'today' && describeAgeFor('en', ago(1), now) === 'yesterday' && describeAgeFor('en', ago(3), now) === '3 days ago');
for (const lang of LANGS) {
  const today = describeAgeFor(lang.code, ago(0), now);
  const yday = describeAgeFor(lang.code, ago(1), now);
  const three = describeAgeFor(lang.code, ago(3), now);
  const ok =
    today === t(lang.code, 'age_today') &&
    yday === t(lang.code, 'age_yesterday') &&
    three === tCount(lang.code, 'age_days', 3) &&
    three.includes('3') &&
    (lang.code === 'en' || (latinLetters(today + yday + three) === '' && today !== 'today' && yday !== 'yesterday'));
  check(`${lang.code} ages`, ok, `today=${today} yesterday=${yday} three=${three}`);
}

// The page component must not keep hard-coded English user text.
const page = readFileSync('src/components/TopScamsPage.tsx', 'utf8');
const banned = [
  'Phone numbers and UPI IDs that people reported',
  'A report is not proof.',
  'Loading reports',
  'Not enough reports yet.',
  'Scan a message',
  '>Last reported<',
  '>Identifier<',
  'Reported identifiers are stored without names',
];
for (const text of banned) {
  check(`page has no hard-coded "${text.slice(0, 24)}"`, !page.includes(text));
}
check('page uses describeAgeFor', page.includes('describeAgeFor(lang'));
check('page uses top keys', ['top_intro', 'top_caution', 'top_empty_title', 'top_footer', 'top_scan_button'].every((k) => page.includes(k)));

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
}
