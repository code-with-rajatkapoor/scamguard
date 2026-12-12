// i18n test — runs with: npx tsx test/i18n.test.ts
//
// The result view is the part a scared user reads, so every key must exist in
// every language, in native script only, and a missing key must fall back to
// English instead of showing a blank or a raw key name.

import { LANGS, LATIN_ALLOW_LIST, TRANSLATIONS, t } from '../src/lib/i18n';

const failures: string[] = [];
const nonEnglish = LANGS.filter((language) => language.code !== 'en');
const englishKeys = Object.keys(TRANSLATIONS.en);

function latinLetters(value: string): string {
  let stripped = value;
  for (const word of LATIN_ALLOW_LIST) {
    stripped = stripped.split(word).join('');
  }
  return (stripped.match(/[A-Za-z]/g) ?? []).join('');
}

// 1. English has every key, and no key is empty.
let englishOk = true;
for (const key of englishKeys) {
  if (!TRANSLATIONS.en[key] || !TRANSLATIONS.en[key].trim()) {
    failures.push(`English key "${key}" is empty`);
    englishOk = false;
  }
}
console.log(`[${englishOk ? 'PASS' : 'FAIL'}] English has ${englishKeys.length} keys, all non-empty`);

// 2. Every key exists in every language and is not empty.
for (const language of nonEnglish) {
  const missing = englishKeys.filter((key) => {
    const value = TRANSLATIONS[language.code]?.[key];
    return typeof value !== 'string' || !value.trim();
  });

  const ok = missing.length === 0;
  console.log(
    `[${ok ? 'PASS' : 'FAIL'}] ${language.english.padEnd(8)} ${englishKeys.length - missing.length}/${
      englishKeys.length
    } keys present` + (ok ? '' : ` missing: ${missing.slice(0, 3).join(', ')}`)
  );
  if (!ok) failures.push(`${language.english}: ${missing.length} missing or empty keys`);
}

// 3. Native script only, apart from the allow-list.
for (const language of nonEnglish) {
  const offenders: string[] = [];

  for (const key of englishKeys) {
    const value = TRANSLATIONS[language.code]?.[key];
    if (typeof value !== 'string') continue;
    const latin = latinLetters(value);
    if (latin) offenders.push(`${key}="${latin}"`);
  }

  const ok = offenders.length === 0;
  console.log(
    `[${ok ? 'PASS' : 'FAIL'}] ${language.english.padEnd(8)} native script only` +
      (ok ? ` (allow-list: ${LATIN_ALLOW_LIST.join(', ')})` : ` offenders: ${offenders.slice(0, 3).join('; ')}`)
  );
  if (!ok) failures.push(`${language.english}: Latin letters found in ${offenders.length} strings`);
}

// 4. A missing key falls back to English, then to a dash. Never empty, never the key.
const savedHeading = TRANSLATIONS.hi.heading;
delete TRANSLATIONS.hi.heading;
const fallback = t('hi', 'heading');
TRANSLATIONS.hi.heading = savedHeading;

const unknown = t('hi', 'no_such_key_at_all');
const fallbackOk = fallback === TRANSLATIONS.en.heading;
const unknownOk = unknown.trim() !== '' && unknown !== 'no_such_key_at_all';

console.log(`[${fallbackOk ? 'PASS' : 'FAIL'}] missing key falls back to English out=${JSON.stringify(fallback)}`);
console.log(`[${unknownOk ? 'PASS' : 'FAIL'}] unknown key is never empty or the key itself out=${JSON.stringify(unknown)}`);
if (!fallbackOk) failures.push('fallback to English failed');
if (!unknownOk) failures.push('unknown key returned empty text or the raw key');

// 5. Three readable samples per language.
const samples = ['heading', 'level_danger', 'rule_urgency'];
console.log('\nSamples:');
for (const language of LANGS) {
  const line = samples.map((key) => t(language.code, key)).join(' | ');
  console.log(`  ${language.code} ${language.native}: ${line}`);
}

const total = englishKeys.length * LANGS.length;
console.log(
  `\n${LANGS.length} languages, ${englishKeys.length} keys each (${total} strings), ` +
    (failures.length ? `${failures.length} FAILURE(S)` : 'no failures')
);

if (failures.length) {
  for (const failure of failures) console.error('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('All i18n tests passed.');
}
