// UI strings for the result view, in six languages.
//
// English lives here in the main file, because every missing key falls back
// to it. The other five languages are separate files, loaded only when the
// user picks them, so a page does not carry all six languages at once.
//
// Scope: only text that already exists in the app. The user's own pasted
// message is never translated, and the detector's language rules in
// languages.ts are not touched.
//
// Native script only. The only Latin letters allowed inside a non-English
// string are the brand and protocol names ScamGuard, UPI and SMS.

import EN from './i18n/en';

export type LangCode = 'en' | 'hi' | 'ta' | 'te' | 'bn' | 'mr';

export interface LanguageInfo {
  code: LangCode;
  /** The name in its own script. */
  native: string;
  /** The name in English. */
  english: string;
}

export const LANGS: LanguageInfo[] = [
  { code: 'en', native: 'English', english: 'English' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu' },
  { code: 'bn', native: 'বাংলা', english: 'Bengali' },
  { code: 'mr', native: 'मराठी', english: 'Marathi' },
];

/** Languages loaded so far. English is always here, as the fallback. */
const registry: Partial<Record<LangCode, Record<string, string>>> = { en: EN };

/**
 * The strings that are loaded now. Use loadLanguage() first to have a
 * language in here. English is always present.
 */
export const TRANSLATIONS = registry as Record<LangCode, Record<string, string>>;

/** One small file per language, fetched only when that language is picked. */
const LOADERS: Record<Exclude<LangCode, 'en'>, () => Promise<{ default: Record<string, string> }>> = {
  hi: () => import('./i18n/hi'),
  ta: () => import('./i18n/ta'),
  te: () => import('./i18n/te'),
  bn: () => import('./i18n/bn'),
  mr: () => import('./i18n/mr'),
};

/**
 * Fetch the strings for one language. English needs no fetch. A failed
 * fetch keeps English strings in place, so the page never shows nothing.
 */
export async function loadLanguage(lang: LangCode): Promise<void> {
  if (lang === 'en' || registry[lang]) return;
  try {
    const file = await LOADERS[lang]();
    registry[lang] = file.default;
  } catch {
    // Offline or a broken file: stay on English.
  }
}

/** Load every language. Used by the tests, not by the app. */
export async function loadAllLanguages(): Promise<void> {
  await Promise.all(LANGS.map((language) => loadLanguage(language.code)));
}

/** Latin words allowed inside a non-English string. */
export const LATIN_ALLOW_LIST = ['ScamGuard', 'UPI', 'SMS', 'cybercrime.gov.in', 'WhatsApp', 'OTP', 'PIN', 'KYC', 'QR'];

export const DEFAULT_LANG: LangCode = 'en';

const FALLBACK_TEXT = '—';
const STORAGE_KEY = 'scamguard:lang';

export function isLangCode(value: string): value is LangCode {
  return LANGS.some((language) => language.code === value);
}

/**
 * The string for a language. Falls back to English, then to a dash. Never
 * returns an empty string or the raw key.
 */
export function t(lang: LangCode, key: string): string {
  const chosen = TRANSLATIONS[lang]?.[key];
  if (typeof chosen === 'string' && chosen.trim()) return chosen;

  const english = EN[key];
  if (typeof english === 'string' && english.trim()) return english;

  return FALLBACK_TEXT;
}

/** Short label for a detector type in the chosen language, or '' when none exists. */
export function tLabel(lang: LangCode, type: string): string {
  const key = `label_${type}`;
  const value = TRANSLATIONS[lang]?.[key];
  return typeof value === 'string' && value.trim() ? value : EN[key] && typeof EN[key] === 'string' && EN[key].trim() ? EN[key] : '';
}

/** Rule explanation for a detector type, with the detector's own text as the last resort. */
export function tRule(lang: LangCode, type: string, fallback: string): string {
  const key = `rule_${type}`;
  const value = TRANSLATIONS[lang]?.[key] ?? EN[key];
  return typeof value === 'string' && value.trim() ? value : fallback;
}

/** "Reported # times" with the number filled in. "#" keeps every script clean. */
export function tCount(lang: LangCode, key: string, n: number): string {
  return t(lang, key).replace('#', String(n));
}

/** "Reported 1 time" for one report, "Reported 3 times" for more. */
export function reportedTimes(lang: LangCode, n: number): string {
  return n === 1 ? t(lang, 'reported_once') : tCount(lang, 'reported_times', n);
}

/**
 * Short what-to-do-next steps for a result. Safe results get no steps,
 * so a clean result stays clean. Caution and danger each get three steps.
 */
export function nextSteps(lang: LangCode, level: string): string[] {
  if (level !== 'caution' && level !== 'danger') return [];
  return [1, 2, 3].map((step) => t(lang, `next_step_${level}_${step}`));
}

/** The national helpline shown after a danger result. Digits only, so dialling works. */
export const HELPLINE_NUMBER = '1930';

/** The official place to report a cyber crime online. */
export const REPORT_SITE_URL = 'https://cybercrime.gov.in/';

/**
 * Help steps shown after a danger result only. Caution is a warning.
 * Danger may mean money is gone, so the user gets help steps too.
 */
export function helpSteps(lang: LangCode, level: string): string[] {
  if (level !== 'danger') return [];
  return [1, 2, 3].map((step) => t(lang, `help_step_${step}`));
}

/** The one plain line shown when the whole check was one link or one number. */
export function aloneNote(lang: LangCode, key: string): string {
  return key ? t(lang, key) : '';
}

/** "today", "yesterday", or "N days ago" in the chosen language. */
export function describeAgeFor(lang: LangCode, createdAt: Date | string, now: Date): string {
  const created = typeof createdAt === 'string' ? new Date(createdAt) : createdAt;
  const elapsed = now.getTime() - created.getTime();
  if (!Number.isFinite(elapsed) || elapsed <= 0) return t(lang, 'age_today');
  const days = Math.floor(elapsed / (24 * 60 * 60 * 1000));
  if (days <= 0) return t(lang, 'age_today');
  if (days === 1) return t(lang, 'age_yesterday');
  return tCount(lang, 'age_days', days);
}

/** The saved language, or English. */
export function loadLang(): LangCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && isLangCode(saved)) return saved;
  } catch {
    // No storage: stay on English.
  }
  return DEFAULT_LANG;
}

export function saveLang(lang: LangCode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // The choice still applies to this page view.
  }
}
