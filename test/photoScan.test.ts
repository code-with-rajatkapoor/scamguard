// Photo check test — runs with: npx tsx test/photoScan.test.ts
//
// A photo check must never send bad words to the main checker, and a
// non-English result must ask the photo reader for that language.
// These tests pin the safe rules: size limits, reader languages,
// and cleaned text that keeps links and numbers whole.

import { cleanOcrText, isOversizedPhoto, isPhotoFile, ocrLanguageFor, photoTextForCheck } from '../src/lib/photoScan';
import { LANGS } from '../src/lib/i18n';

const failures: string[] = [];

function check(name: string, condition: boolean, detail = '') {
  console.log(`[${condition ? 'PASS' : 'FAIL'}] ${name}${detail ? ` ${detail}` : ''}`);
  if (!condition) failures.push(name);
}

// 1. Reader language for every result language.
const expected: Record<string, string> = {
  en: 'eng+hin',
  hi: 'hin+eng',
  ta: 'tam+eng',
  te: 'tel+eng',
  bn: 'ben+eng',
  mr: 'mar+eng',
};
for (const language of LANGS) {
  const got = ocrLanguageFor(language.code);
  check(`reader language for ${language.code}`, got === expected[language.code], `out=${got}`);
}

// 2. File rules: a photo under the limit passes. Text and big files do not.
check('small PNG photo passes', isPhotoFile({ type: 'image/png', size: 1200 }));
check('small JPEG photo passes', isPhotoFile({ type: 'image/jpeg', size: 999 }));
check('text file is not a photo', !isPhotoFile({ type: 'text/plain', size: 1200 }));
check('empty file is not a photo', !isPhotoFile({ type: 'image/png', size: 0 }));
check('photo over the limit fails', !isPhotoFile({ type: 'image/png', size: 11 * 1024 * 1024 }) && isOversizedPhoto({ type: 'image/png', size: 11 * 1024 * 1024 }));
check('small photo is not oversized', !isOversizedPhoto({ type: 'image/png', size: 1200 }));
check('text file over the limit is not a big photo', !isOversizedPhoto({ type: 'text/plain', size: 11 * 1024 * 1024 }));

// 3. Cleaning keeps the danger words, links and numbers whole.
const messy = 'URGENT\u200b :  Your account\u00ad will be locked .  Pay Rs 20 , 000 now — verify at https://paytm-verify.com/login\ufeff';
const cleaned = cleanOcrText(messy);
check('soft marks are removed', !/[\u200b\u00ad\ufeff]/.test(cleaned), `out=${JSON.stringify(cleaned)}`);
check('link stays whole', cleaned.includes('https://paytm-verify.com/login'));
check('amount stays readable', cleaned.includes('Rs 20 , 000') || cleaned.includes('Rs 20'));
check('three or more blank lines shrink', cleanOcrText('a\n\n\n\nb') === 'a\n\nb');
check('empty photo stays empty', cleanOcrText('  \u200b  ') === '');

// 4. The text sent to the checker follows the text box cap.
const long = 'x'.repeat(6000);
check('photo text follows the cap', photoTextForCheck(long, 5000).length === 5000);
check('short photo text is kept whole', photoTextForCheck('Pay now', 5000) === 'Pay now');

if (failures.length) {
  console.error(`\n${failures.length} FAILURE(S)`);
  for (const failure of failures) console.error('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('\nAll photo scan tests passed.');
}
