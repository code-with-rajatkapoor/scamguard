// Stylesheet and manifest test — runs with: npx tsx test/assets.test.ts
//
// Two live-site defects are checked here:
//   1. index.css used the invalid at-rule "@keyframe", so four animations
//      never ran, and it requested a Satoshi font file that returned 404.
//   2. The share target had no enctype, so Chromium logged a manifest warning.
// These are source checks because the defects live in the source files.

import fs from 'node:fs';

const failures: string[] = [];
let passed = 0;

function check(name: string, ok: boolean, detail: string) {
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}` + (ok ? '' : ` -> ${detail}`));
  if (ok) passed++;
  else failures.push(`${name}: ${detail}`);
}

const css = fs.readFileSync('src/index.css', 'utf8');
const viteConfig = fs.readFileSync('vite.config.js', 'utf8');

const singular = css.match(/@keyframe\s/g) ?? [];
check('no invalid @keyframe at-rule', singular.length === 0, `found ${singular.length}`);

// The four names the old typo left without a definition.
const missing = ['orbFloat', 'gradientFlow', 'gradientFlow2', 'particleFloat'].filter(
  (name) => !new RegExp(`@keyframes\\s+${name}\\b`).test(css)
);
check('the four animated names have @keyframes rules', missing.length === 0, `missing: ${missing.join(', ')}`);

const fontRequests = css.match(/fonts\.gstatic\.com/g) ?? [];
check('no dead Satoshi font request', fontRequests.length === 0, `found ${fontRequests.length}`);

check(
  'share target declares enctype for a GET target',
  /enctype:\s*'application\/x-www-form-urlencoded'/.test(viteConfig),
  'enctype missing or wrong in vite.config.js'
);

const total = 4;
console.log(`\n${passed}/${total} asset cases passed` + (failures.length ? `\n${failures.length} FAILURE(S)` : ''));
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
} else {
  console.log('All asset tests passed.');
}
