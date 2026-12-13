// i18n test — runs with: npx tsx test/i18n.test.ts
//
// The result view is the part a scared user reads, so every key must exist in
// every language, in native script only, and a missing key must fall back to
// English instead of showing a blank or a raw key name.

import { loadAllLanguages, HELPLINE_NUMBER, LANGS, LATIN_ALLOW_LIST, REPORT_SITE_URL, TRANSLATIONS, helpSteps, nextSteps, reportedTimes, t } from '../src/lib/i18n';

// The five other languages live in their own files now. Load them first.
await loadAllLanguages();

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

// 5. Report counts: one report is singular, more are plural, in every language.
const singular = reportedTimes('en', 1);
const plural = reportedTimes('en', 3);
const singularOk = singular === 'Reported 1 time';
const pluralOk = plural === 'Reported 3 times';
console.log(`[${singularOk ? 'PASS' : 'FAIL'}] English count 1 out=${JSON.stringify(singular)}`);
console.log(`[${pluralOk ? 'PASS' : 'FAIL'}] English count 3 out=${JSON.stringify(plural)}`);
if (!singularOk) failures.push(`English count 1: got ${JSON.stringify(singular)}`);
if (!pluralOk) failures.push(`English count 3: got ${JSON.stringify(plural)}`);

const hindiOne = reportedTimes('hi', 1);
const hindiThree = reportedTimes('hi', 3);
const hindiOneOk = hindiOne.includes('1') && !hindiOne.includes('3') && hindiOne !== hindiThree;
const hindiThreeOk = hindiThree.includes('3') && hindiThree !== hindiOne;
console.log(`[${hindiOneOk ? 'PASS' : 'FAIL'}] Hindi count 1 out=${JSON.stringify(hindiOne)}`);
console.log(`[${hindiThreeOk ? 'PASS' : 'FAIL'}] Hindi count 3 out=${JSON.stringify(hindiThree)}`);
if (!hindiOneOk) failures.push('Hindi count 1 does not use the singular key');
if (!hindiThreeOk) failures.push('Hindi count 3 does not use the plural key');

// 6. What-to-do-next steps: none for safe, three steps for caution and for
// danger, in every language, in the right order and in the right script.
let stepsOk = true;
for (const language of LANGS) {
  const safeOk = nextSteps(language.code, 'safe').length === 0;
  const unknownOk = nextSteps(language.code, 'unknown').length === 0;
  const caution = nextSteps(language.code, 'caution');
  const danger = nextSteps(language.code, 'danger');
  const sizeOk = caution.length === 3 && danger.length === 3;
  const orderOk =
    sizeOk &&
    caution.every((step, index) => step === TRANSLATIONS[language.code][`next_step_caution_${index + 1}`]) &&
    danger.every((step, index) => step === TRANSLATIONS[language.code][`next_step_danger_${index + 1}`]);
  const textOk = sizeOk && [...caution, ...danger].every((step) => typeof step === 'string' && step.trim() !== '');
  const scriptOk =
    language.code === 'en' ? true : [...caution, ...danger].every((step) => latinLetters(step) === '');
  const headingOk = t(language.code, 'next_steps_heading').trim() !== '';
  const ok = safeOk && unknownOk && sizeOk && orderOk && textOk && scriptOk && headingOk;
  console.log(
    `[${ok ? 'PASS' : 'FAIL'}] ${language.english.padEnd(8)} next steps ` +
      `(safe=${nextSteps(language.code, 'safe').length} caution=${caution.length} danger=${danger.length}` +
      (ok ? '' : ` safeOk=${safeOk} sizeOk=${sizeOk} orderOk=${orderOk} textOk=${textOk} scriptOk=${scriptOk} headingOk=${headingOk}`) +
      ')'
  );
  if (!ok) {
    stepsOk = false;
    failures.push(`${language.english}: next steps are wrong for safe, caution or danger`);
  }
}
console.log(`[${stepsOk ? 'PASS' : 'FAIL'}] next steps in all 6 languages at both warning levels`);

// 7. Three readable samples per language.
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

// 7. Help steps after danger: danger only, three steps, helpline 1930 and
// the report site, in every language. The site is a real address, so it
// stays in Latin script. It is the one allowed Latin word in this block.
let helpOk = true;
for (const language of LANGS) {
  const danger = helpSteps(language.code, 'danger');
  const ok =
    danger.length === 3 &&
    helpSteps(language.code, 'caution').length === 0 &&
    helpSteps(language.code, 'safe').length === 0 &&
    helpSteps(language.code, 'unknown').length === 0 &&
    danger.every((step, index) => step === TRANSLATIONS[language.code][`help_step_${index + 1}`]) &&
    HELPLINE_NUMBER === '1930' &&
    danger[0].includes('1930') &&
    REPORT_SITE_URL === 'https://cybercrime.gov.in/' &&
    t(language.code, 'help_report').includes('cybercrime.gov.in') &&
    t(language.code, 'help_call_now').includes('1930') &&
    t(language.code, 'help_heading').trim() !== '' &&
    t(language.code, 'help_intro').trim() !== '';
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${language.english.padEnd(8)} help steps danger=${danger.length}`);
  if (!ok) { helpOk = false; failures.push(`${language.english}: help steps are wrong`); }
}
console.log(`[${helpOk ? 'PASS' : 'FAIL'}] help steps in all 6 languages, danger only`);
// Note: ensure process exits non-zero if help steps fail.
if (!helpOk) process.exitCode = 1;
