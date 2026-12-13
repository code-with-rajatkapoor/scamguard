// One short message a user can send to family on WhatsApp.
//
// The text must stay short enough to read on a phone lock screen, so it is
// plain text, no emoji, and about 200 characters at most. This module is pure:
// it takes a scan result and returns a string. It touches no browser API.

import type { DetectedIndicator, RiskLevel } from '@/types';
import { t, type LangCode } from './i18n';

export const SHARE_URL = 'https://scamguard-omega.vercel.app';

/** Longest reason we allow inside the message, so the whole text stays short. */
const MAX_REASON = 80;

export interface ShareResultInput {
  riskLevel?: RiskLevel | null;
  riskScore?: number | null;
  indicators?: DetectedIndicator[] | null;
}

const LEVEL_KEY: Record<RiskLevel, string> = {
  safe: 'level_safe',
  caution: 'level_caution',
  danger: 'level_danger',
};

/** Used when the result has no level or no score: we never invent a verdict. */
const GENERIC_TEXT = `ScamGuard: check a message for scam signs free: ${SHARE_URL}`;

const SEVERITY_RANK: Record<DetectedIndicator['severity'], number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function clean(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/[.,;:!?]+$/, '').trim();
}

/** Cut at a word boundary and mark the cut with "...". */
function trimToWord(value: string, max: number): string {
  if (value.length <= max) return value;

  const cut = value.slice(0, max - 3);
  const lastSpace = cut.lastIndexOf(' ');
  // Drop a stop, question mark or exclamation mark at the cut so the text does
  // not end with "word....". The ellipsis replaces it.
  const base = (lastSpace > 20 ? cut.slice(0, lastSpace) : cut)
    .replace(/[.,;:!?]+$/, '')
    .trimEnd();
  return `${base}...`;
}

/** A reason that already ends in a stop takes a space, not another stop. */
function separatorAfter(reason: string): string {
  return /[.!?]$/.test(reason) ? ' ' : '. ';
}

/**
 * The reason is the top matched phrase the detector already found (the real
 * words from the message), then the indicator label, then a plain fallback.
 */
function pickReason(indicators: DetectedIndicator[] | null | undefined): string {
  if (!indicators || indicators.length === 0) return '';

  const ordered = [...indicators].sort(
    (a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
  );

  for (const indicator of ordered) {
    const match = indicator.match ? clean(indicator.match) : '';
    if (match) return match;
  }

  for (const indicator of ordered) {
    const label = indicator.label ? clean(indicator.label) : '';
    if (label) return label;
  }

  return '';
}

export function buildShareText(
  result: ShareResultInput | null | undefined,
  lang: LangCode = 'en'
): string {
  const level = result?.riskLevel;
  const score = result?.riskScore;

  // No level or no usable score: say only what we know, without a verdict.
  if (!level || !LEVEL_KEY[level] || typeof score !== 'number' || !Number.isFinite(score)) {
    return GENERIC_TEXT;
  }

  const reason =
    pickReason(result?.indicators) ||
    (level === 'safe' ? 'no scam patterns found' : 'scam warning signs found');

  const trimmed = trimToWord(reason, MAX_REASON);

  // The product name stays as it is; the words around it follow the language.
  const levelWord = t(lang, LEVEL_KEY[level]);

  return `ScamGuard: ${levelWord.toUpperCase()} ${Math.round(score)}/100. ${t(lang, 'why')}: ${trimmed}${separatorAfter(
    trimmed
  )}${t(lang, 'check_message_free')}: ${SHARE_URL}`;
}

/**
 * Link that opens WhatsApp with the warning text typed in.
 * One tap here drops the user straight into WhatsApp to pick a person
 * and send. WhatsApp reads the text from the address, so it is encoded.
 * No phone number is used, so WhatsApp asks who to send it to.
 */
export function whatsappShareUrl(result: ShareResultInput | null | undefined, lang: LangCode = 'en'): string {
  return `https://wa.me/?text=${encodeURIComponent(buildShareText(result, lang))}`;
}
