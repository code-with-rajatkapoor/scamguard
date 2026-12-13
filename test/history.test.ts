// History header test — runs with: npx tsx test/history.test.ts
//
// The sidebar query loads at most 50 rows. A full list must say "latest 50",
// not claim that 50 is the total number of scans.

import { HISTORY_QUERY_LIMIT, canClearHistory, historyCountLabel, loadedScanIds } from '../src/lib/history';
import { LANGS, TRANSLATIONS } from '../src/lib/i18n';

interface Case {
  name: string;
  count: number;
  limit?: number;
  expected: string;
}

const cases: Case[] = [
  { name: 'empty list', count: 0, expected: '0 scans' },
  { name: 'one scan is singular', count: 1, expected: '1 scan' },
  { name: 'two scans', count: 2, expected: '2 scans' },
  { name: 'below the limit', count: 49, expected: '49 scans' },
  { name: 'exactly the limit', count: HISTORY_QUERY_LIMIT, expected: 'latest 50 scans' },
  { name: 'a full page', count: HISTORY_QUERY_LIMIT + 1, expected: 'latest 50 scans' },
  { name: 'custom limit', count: 5, limit: 5, expected: 'latest 5 scans' },
];

const failures: string[] = [];
let passed = 0;

for (const c of cases) {
  const actual = historyCountLabel(c.count, c.limit);
  const ok = actual === c.expected;

  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${c.name.padEnd(26)} count=${c.count} -> ${JSON.stringify(actual)}`);

  if (ok) {
    passed++;
  } else {
    failures.push(`${c.name}: expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(actual)}`);
  }
}

console.log(`\n${passed}/${cases.length} history cases passed` + (failures.length ? `\n${failures.length} FAILURE(S)` : ''));
if (failures.length) {
  for (const f of failures) console.error('  - ' + f);
  process.exitCode = 1;
} else {
  console.log('All history tests passed.');
}

// Clear-all history: one tap opens the confirm box, the second tap deletes.
// Both taps must be true before anything is removed. An empty list or a
// busy clear must not allow the button.

const clearCases: { name: string; actual: boolean; expected: boolean }[] = [
  { name: 'no rows, not busy', actual: canClearHistory(0, false), expected: false },
  { name: 'one row, not busy', actual: canClearHistory(1, false), expected: true },
  { name: 'many rows, not busy', actual: canClearHistory(50, false), expected: true },
  { name: 'rows but busy', actual: canClearHistory(5, true), expected: false },
];

let clearPassed = 0;
for (const c of clearCases) {
  const ok = c.actual === c.expected;
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${c.name.padEnd(26)} -> ${c.actual}`);
  if (ok) clearPassed++;
  else failures.push(`clear-all ${c.name}: expected ${c.expected}, got ${c.actual}`);
}
console.log(`\n${clearPassed}/${clearCases.length} clear-all cases passed`);

// Clear deletes only the loaded scans, by id. Empty ids are dropped.
const idCases: { name: string; actual: string[]; expected: string[] }[] = [
  { name: 'no rows', actual: loadedScanIds([]), expected: [] },
  { name: 'two rows', actual: loadedScanIds([{ id: 'a' }, { id: 'b' }]), expected: ['a', 'b'] },
  { name: 'blank id dropped', actual: loadedScanIds([{ id: '' }, { id: 'x' }]), expected: ['x'] },
];
let idsPassed = 0;
for (const c of idCases) {
  const ok = JSON.stringify(c.actual) === JSON.stringify(c.expected);
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${c.name.padEnd(26)} -> ${JSON.stringify(c.actual)}`);
  if (ok) idsPassed++;
  else failures.push(`loaded ids ${c.name}: expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(c.actual)}`);
}
console.log(`\n${idsPassed}/${idCases.length} loaded-id cases passed`);
if (idsPassed !== idCases.length) process.exitCode = 1;

// Confirm words exist in all six languages, native script, with no Latin
// words except the allow-list checked by test:i18n.
const clearKeys = ['clear_history_button', 'clear_history_confirm', 'clear_history_yes', 'clear_history_no', 'clearing_history'];
let clearWordsOk = true;
for (const language of LANGS) {
  const ok = clearKeys.every((key) => {
    const value = TRANSLATIONS[language.code]?.[key];
    return typeof value === 'string' && value.trim() !== '';
  });
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${language.english.padEnd(8)} clear words present`);
  if (!ok) { clearWordsOk = false; failures.push(`${language.english}: clear words missing`); }
}
console.log(`[${clearWordsOk ? 'PASS' : 'FAIL'}] clear words in all 6 languages`);
if (!clearWordsOk) process.exitCode = 1;
if (clearPassed !== clearCases.length) process.exitCode = 1;
