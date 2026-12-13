// Plain spoken words for a scan result.
//
// The written summary from the detector is English only, so speaking it
// back in another language would be wrong. This module is pure: it takes
// a scan result and returns short words in the chosen language — the
// level, the score out of 100, the link-or-number note when there is one,
// then the what-to-do-next steps, and for danger the help steps too.
// It touches no browser API. The speech itself lives in App.tsx.

import type { RiskLevel } from '@/types';
import { helpSteps, nextSteps, t, tCount, type LangCode } from './i18n';

const LEVEL_KEY: Record<RiskLevel, string> = {
  safe: 'level_safe',
  caution: 'level_caution',
  danger: 'level_danger',
};

const LEVELS: RiskLevel[] = ['safe', 'caution', 'danger'];

/** Voice language for each result language, so the phone reads, not spells. */
const SPEECH_LANG: Record<LangCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  bn: 'bn-IN',
  mr: 'mr-IN',
};

/** Slow enough to follow on a first hearing. */
export const SPEECH_RATE = 0.95;

export function speechLangFor(lang: LangCode): string {
  return SPEECH_LANG[lang] ?? SPEECH_LANG.en;
}

export interface SpokenResultInput {
  riskLevel?: RiskLevel | null;
  riskScore?: number | null;
}

function numbered(steps: string[]): string {
  return steps.map((step, index) => `${index + 1}. ${step}`).join(' ');
}

/**
 * The spoken result in plain words. '' when the result has no level or no
 * usable score: we never speak an invented verdict.
 */
export function buildSpokenResult(
  result: SpokenResultInput | null | undefined,
  lang: LangCode = 'en',
  aloneNote = ''
): string {
  const level = result?.riskLevel;
  const score = result?.riskScore;
  if (!level || !LEVELS.includes(level) || typeof score !== 'number' || !Number.isFinite(score)) {
    return '';
  }

  const clamped = Math.min(100, Math.max(0, Math.round(score)));
  const parts = [t(lang, 'speak_result'), t(lang, LEVEL_KEY[level]), tCount(lang, 'speak_score', clamped)];

  const note = aloneNote.trim();
  if (note) parts.push(note);

  const steps = nextSteps(lang, level);
  if (steps.length > 0) {
    parts.push(t(lang, 'next_steps_heading'), numbered(steps));
  }

  // Danger may mean money is gone, so the help steps are spoken too.
  const help = helpSteps(lang, level);
  if (help.length > 0) {
    parts.push(t(lang, 'help_heading'), numbered(help));
  }

  return parts.map((part) => part.trim().replace(/[.!？。।]+$/, '')).join('. ') + '.';
}
