// Spoken result test — runs with: npx tsx test/speakResult.test.ts
//
// The spoken words must stay in the chosen language: level, score out of
// 100, numbered steps, help steps for danger only, and '' (no invented
// verdict) when the result has no level or no usable score.

import { loadAllLanguages, TRANSLATIONS, nextSteps, helpSteps, t } from '../src/lib/i18n';
import { buildSpokenResult, speechLangFor, SPEECH_RATE } from '../src/lib/speakResult';
import { analyzeText } from '../src/lib/detector';
import { aloneNoteKey, aloneKind } from '../src/lib/aloneCheck';
import { loadAllLanguages, aloneNote } from '../src/lib/i18n';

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
  for (const word of ['ScamGuard', 'UPI', 'SMS', 'cybercrime.gov.in', 'WhatsApp']) stripped = stripped.split(word).join('');
  return (stripped.match(/[A-Za-z]/g) ?? []).join('');
}

// 1. Exact English words for a danger result.
const danger = buildSpokenResult({ riskLevel: 'danger', riskScore: 84 }, 'en');
const expectedDanger =
  'Result. Danger. Risk score 84 out of 100. What to do now. ' +
  '1. Do not pay, reply, or tap any link in this message. ' +
  '2. Block the sender and do not call the number in the message. ' +
  '3. If you already paid or shared a code, call your bank now. ' +
  'Get help now. ' +
  '1. Call the national cyber crime helpline on 1930. It is free, and you can call any time. ' +
  '2. Call your bank and ask them to stop the payment and block the account. ' +
  '3. Keep the message. Do not delete it. It is proof.';
check('English danger words are exact', danger === expectedDanger, `got ${JSON.stringify(danger)}`);
check('English danger contains no double stop', !danger.includes('..'), JSON.stringify(danger));

// 2. Caution: steps spoken, help steps not spoken.
const caution = buildSpokenResult({ riskLevel: 'caution', riskScore: 56 }, 'en');
check('English caution has steps but no help heading',
  caution.includes('What to do now') && !caution.includes('Get help now') && !caution.includes('1930'),
  JSON.stringify(caution));

// 3. Safe: level and score only, hand-checkable.
const safe = buildSpokenResult({ riskLevel: 'safe', riskScore: 2 }, 'en');
check('English safe words are exact', safe === 'Result. Safe. Risk score 2 out of 100.', JSON.stringify(safe));

// 4. The link-or-number note is spoken only when there is one.
const withNote = buildSpokenResult({ riskLevel: 'danger', riskScore: 84 }, 'en', TRANSLATIONS.en.alone_link);
check('link note is spoken after the score',
  withNote.includes('Risk score 84 out of 100.') && withNote.includes(TRANSLATIONS.en.alone_link.replace(/\.$/, '')),
  JSON.stringify(withNote));
check('no note when none is passed', !withNote.includes(TRANSLATIONS.en.alone_number_ok));

// 5. No invented verdict: no level, no score, NaN, bad level -> ''.
check('null result speaks nothing', buildSpokenResult(null, 'en') === '');
check('missing level speaks nothing', buildSpokenResult({ riskScore: 80 }, 'en') === '');
check('missing score speaks nothing', buildSpokenResult({ riskLevel: 'danger' }, 'en') === '');
check('NaN score speaks nothing', buildSpokenResult({ riskLevel: 'danger', riskScore: NaN }, 'en') === '');
check('unknown level speaks nothing', buildSpokenResult({ riskLevel: 'unknown' as never, riskScore: 10 }, 'en') === '');

// 6. Score is rounded and held between 0 and 100.
check('score is rounded', buildSpokenResult({ riskLevel: 'caution', riskScore: 55.6 }, 'en').includes('56 out of 100'));
check('score is held at 100', buildSpokenResult({ riskLevel: 'danger', riskScore: 140 }, 'en').includes('100 out of 100'));
check('score is held at 0', buildSpokenResult({ riskLevel: 'safe', riskScore: -5 }, 'en').includes('0 out of 100'));

// 7. Every language: level word, score number, steps in order, no Latin leak.
const langs = ['en', 'hi', 'ta', 'te', 'bn', 'mr'] as const;
for (const lang of langs) {
  for (const level of ['safe', 'caution', 'danger'] as const) {
    const out = buildSpokenResult({ riskLevel: level, riskScore: 42 }, lang);
    const levelWord = TRANSLATIONS[lang][`level_${level}`];
    const steps = nextSteps(lang, level);
    const help = helpSteps(lang, level);
    const latinOk = lang === 'en' ? true : latinLetters(out) === '';
    const ok =
      out.startsWith(t(lang, 'speak_result')) &&
      out.includes(levelWord) &&
      out.includes('42') &&
      steps.every((s) => out.includes(s.replace(/[.!।]+$/, ''))) &&
      (level === 'danger'
        ? help.every((s) => out.includes(s.replace(/[.!।]+$/, ''))) && out.includes('1930')
        : !out.includes('1930')) &&
      !out.includes('..') &&
      latinOk;
    check(`${lang}/${level} spoken words`, ok, `latin=${JSON.stringify(latinLetters(out))} out=${JSON.stringify(out.slice(0, 80))}`);
  }
}

// 8. Voice language and rate.
check('voice languages', speechLangFor('en') === 'en-IN' && speechLangFor('hi') === 'hi-IN' && speechLangFor('ta') === 'ta-IN' && speechLangFor('te') === 'te-IN' && speechLangFor('bn') === 'bn-IN' && speechLangFor('mr') === 'mr-IN');
check('rate is slow and steady', SPEECH_RATE === 0.95, String(SPEECH_RATE));

// 9. Real detector results through the alone path, pinned scores.
const loneCases: [string, number, string][] = [
  ['https://paytm-verify.com/login', 84, 'alone_link'],
  ['https://bit.ly/verify-account', 20, 'alone_short_link'],
  ['9876543210', 2, 'alone_number_ok'],
  ['12345 67890', 0, 'alone_number_bad_safe'],
];
for (const [text, score, noteKey] of loneCases) {
  const r = analyzeText(text);
  const keyOrEmpty = aloneKind(text) !== 'other' ? aloneNoteKey(text, r.riskLevel) : '';
  const note = aloneNote('en', keyOrEmpty);
  const spoken = buildSpokenResult(r, 'en', note);
  const ok = r.riskScore === score && keyOrEmpty === noteKey && spoken.includes(`${score} out of 100`) && spoken.includes(note.replace(/\.$/, ''));
  check(`alone ${text} score=${score} note=${noteKey}`, ok, `got score=${r.riskScore} key=${keyOrEmpty}`);
}

// 10. Button and unavailable words exist in all six languages.
for (const lang of langs) {
  const ok = ['speak_button', 'stop_speaking', 'speak_unavailable', 'speak_result', 'speak_score']
    .every((k) => typeof TRANSLATIONS[lang][k] === 'string' && TRANSLATIONS[lang][k].trim() !== '');
  check(`${lang} speak words present`, ok);
}

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
}
