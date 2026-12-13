// Boot screen test — runs with: npx tsx test/bootScreen.test.ts
//
// The loading screen lives in index.html (no download needed), shows the
// saved language, and the app fades it out after mount. It must never trap
// the user: no-JavaScript hides it, and the dismiss code always runs.

import { readFileSync } from 'node:fs';
import { loadAllLanguages, LANGS, LATIN_ALLOW_LIST, TRANSLATIONS, t } from '../src/lib/i18n';
import { BOOT_FADE_MS, BOOT_MIN_MS } from '../src/lib/bootScreen';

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

const html = readFileSync('index.html', 'utf8');
const main = readFileSync('src/main.tsx', 'utf8');
const bootLib = readFileSync('src/lib/bootScreen.ts', 'utf8');
const bootScript = readFileSync('public/boot-lang.js', 'utf8');

// 1. The screen is in the page before the app script, with plain inline styles.
check('boot screen markup in index.html', /id="boot-screen"/.test(html));
check('boot screen before root', html.indexOf('id="boot-screen"') < html.indexOf('id="root"'));
check('boot screen styles are inline', /<style>[\s\S]*#boot-screen/.test(html));
check('boot screen has a status role', /role="status"/.test(html));
check('boot screen bar has no file request', !/<link[^>]+boot-bar/.test(html) && !/boot-bar[^>]*src=/.test(html));

// 2. No JavaScript: the screen hides itself instead of trapping the user.
check('noscript hides the boot screen', /<noscript><style>#boot-screen \{ display: none; \}<\/style><\/noscript>/.test(html));

// 3. The app fades it out after mount, briefly kept so it does not flash.
check('main dismisses the boot screen', main.includes('dismissBootScreen(bootStartedAt)'));
check('boot lib adds the done class', bootLib.includes("classList.add('boot-done')"));
check('boot lib removes the screen', bootLib.includes('screen.remove()'));
check('minimum show time is short', BOOT_MIN_MS >= 0 && BOOT_MIN_MS <= 1000, `BOOT_MIN_MS=${BOOT_MIN_MS}`);
check('fade time is short', BOOT_FADE_MS > 0 && BOOT_FADE_MS <= 1000, `BOOT_FADE_MS=${BOOT_FADE_MS}`);
check('reduced motion is respected', /prefers-reduced-motion/.test(html));

// 4. Words in all six languages, native script only, exact English.
for (const lang of LANGS) {
  const brand = TRANSLATIONS[lang.code].loading_brand;
  const hint = TRANSLATIONS[lang.code].loading_hint;
  check(`${lang.code} loading words exist`, typeof brand === 'string' && brand.trim() !== '' && typeof hint === 'string' && hint.trim() !== '');
  if (lang.code !== 'en') {
    check(`${lang.code} brand differs from English`, brand !== TRANSLATIONS.en.loading_brand);
    check(`${lang.code} brand is native script`, latinLetters(brand ?? '') === '', latinLetters(brand ?? ''));
    check(`${lang.code} hint is native script`, latinLetters(hint ?? '') === '', latinLetters(hint ?? ''));
    check(`${lang.code} words in boot language file`, bootScript.includes(brand ?? '') && bootScript.includes(hint ?? ''));
  }
}
check('English brand exact', t('en', 'loading_brand') === 'Loading ScamGuard…');
check('English hint exact', t('en', 'loading_hint') === 'Checking for scams…');

// 5. The boot language file reads the same saved-language key as the app.
// It is a plain file request now, not inline code: the security rule
// (script-src 'self') blocks inline scripts, so the words never showed live.
check('boot language file is loaded', html.includes('/boot-lang.js'));
check('boot language file reads saved language', bootScript.includes("localStorage.getItem('scamguard:lang')"));

// 6. The shield that ships is well-formed (no broken numbers).
check('shield path is present', /<path d="M20 13c0 5-3\.5/.test(html));

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
}
