// Plain words for a link or a number checked alone.
//
// The main check already scores a lone link or number. This file only names
// what the whole check was, in simple words, so the result can explain itself
// and stay honest: a short link hides its real address, and a number alone
// proves nothing about who owns it.

import { findPhoneNumbers } from './identifiers';
import { rateIdentifier } from './identifiers';

export type AloneKind = 'link' | 'number' | 'other';

const SHORT_LINK_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'short.st',
  'is.gd',
  'buff.ly',
  'rebrand.ly',
  'cutt.ly',
]);

/** The host of a link, or '' when the text is not a link. */
export function linkHostOf(raw: string): string {
  const text = raw.trim();
  if (!text || /\s/.test(text)) return '';
  const candidate = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  try {
    const host = new URL(candidate).hostname.toLowerCase().replace(/^www\./, '');
    return host.includes('.') ? host : '';
  } catch {
    return '';
  }
}

/** True when the link is a known short link that hides its real address. */
export function isShortLink(raw: string): boolean {
  return SHORT_LINK_HOSTS.has(linkHostOf(raw));
}

/**
 * What the whole check was. It is a link when the text is one link, a number
 * when the text is one phone number (valid or not), else other.
 */
export function aloneKind(raw: string): AloneKind {
  const text = raw.trim();
  if (!text) return 'other';
  // Digits first: a bare number is read as a web address by the URL reader.
  const digits = text.replace(/[^\d]/g, '');
  const numberLike = /^[+\d][\d\s-]*$/.test(text) && digits.length >= 4;
  if (numberLike) return 'number';
  if (linkHostOf(text)) return 'link';
  return 'other';
}

/** The one-line note key for this check, or '' when no note is needed. */
export function aloneNoteKey(raw: string, level: string): string {
  const kind = aloneKind(raw);
  if (kind === 'link') return isShortLink(raw) ? 'alone_short_link' : 'alone_link';
  if (kind === 'number') {
    const found = findPhoneNumbers(raw.trim());
    const valid = found.length > 0 && rateIdentifier('phone', found[0].value).score === 5;
    return valid ? 'alone_number_ok' : level === 'safe' ? 'alone_number_bad_safe' : 'alone_number_bad';
  }
  return '';
}
