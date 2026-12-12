// Finds the identifiers that actually move money out of a victim's account:
// UPI IDs and Indian mobile numbers. Everything here is pure: text in, plain
// data out. Nothing is called a scam on its own.

import { TYPOSQUAT_BRAND_KEYWORDS } from './typosquat';

export type IdentifierKind = 'upi' | 'phone';

export interface FoundIdentifier {
  kind: IdentifierKind;
  /** The text exactly as it appears in the message. */
  value: string;
  start: number;
  end: number;
}

export interface IdentifierVerdict {
  /** 0 to 100. Higher means more unusual, never "confirmed scam". */
  score: number;
  /** One to three plain-English reasons, in the order they were checked. */
  reasons: string[];
}

/** Common Indian UPI handles. Not a complete list: the PSPs add new ones. */
const UPI_HANDLES = new Set([
  'ybl',
  'okaxis',
  'okhdfcbank',
  'oksbi',
  'okicici',
  'okbizaxis',
  'paytm',
  'apl',
  'yapl',
  'ibl',
  'axisb',
  'upi',
  'sbi',
  'hdfcbank',
  'icici',
  'airtel',
  'jupiteraxis',
  'sliceaxis',
  'naviaxis',
  'kotak',
  'idfcbank',
  'federal',
  'rbl',
  'barodampay',
  'unionbank',
  'cnrb',
  'mahb',
]);

/** Mail providers. A name@provider pair is an address, not a UPI ID. */
const EMAIL_HANDLES = new Set([
  'gmail',
  'yahoo',
  'outlook',
  'hotmail',
  'live',
  'icloud',
  'protonmail',
  'proton',
  'rediffmail',
  'rediff',
  'aol',
  'zoho',
  'msn',
  'mail',
  'gmx',
  'yandex',
  'gmail.co',
]);

// The brand list comes from the typosquat check, so both checks agree.
const BRANDS = TYPOSQUAT_BRAND_KEYWORDS;

// name@handle. The handle may hold dots (so gmail.com can be recognised and
// skipped) but it must not end with one, or a sentence full stop would be
// swallowed and a real UPI ID at the end of a sentence would be lost.
const UPI_CANDIDATE =
  /(?<![\w.+-])([A-Za-z0-9][A-Za-z0-9._+-]{0,49})@([A-Za-z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)*)/g;

// 10 digits starting 6-9, with an optional +91 or 0 prefix and optional
// spaces or dashes between groups. A digit on either side blocks the match.
const PHONE_CANDIDATE = /(?<!\d)(?:(?:\+?91|0)[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g;

function collect(text: string, pattern: RegExp, kind: IdentifierKind): FoundIdentifier[] {
  const found: FoundIdentifier[] = [];
  const regex = new RegExp(pattern.source, pattern.flags);
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const value = match[0];
    if (!value) {
      regex.lastIndex += 1;
      continue;
    }

    found.push({ kind, value, start: match.index, end: match.index + value.length });
  }

  return found;
}

/**
 * UPI IDs look like name@handle. An address with a dot after the "@" is an
 * e-mail or a web host, so it is skipped. Known mail handles are skipped too.
 */
export function findUpiIds(text: string): FoundIdentifier[] {
  return collect(text, UPI_CANDIDATE, 'upi').filter((found) => {
    const handle = found.value.slice(found.value.indexOf('@') + 1).toLowerCase();
    if (handle.includes('.')) return false;
    if (EMAIL_HANDLES.has(handle)) return false;
    return true;
  });
}

/** Indian mobile numbers, including +91 and 0 prefixes and grouped digits. */
export function findPhoneNumbers(text: string): FoundIdentifier[] {
  return collect(text, PHONE_CANDIDATE, 'phone');
}

function normalisePhone(value: string): string {
  let digits = value.replace(/[^\d]/g, '');
  if (digits.startsWith('91') && digits.length > 10) digits = digits.slice(2);
  if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1);
  return digits;
}

function rateUpi(value: string): IdentifierVerdict {
  const [rawName, rawHandle = ''] = value.toLowerCase().split('@');
  const handle = rawHandle.trim();
  const reasons: string[] = [];
  let score = 5; // A found identifier is not a scam by itself.

  if (UPI_HANDLES.has(handle)) {
    reasons.push(`the handle "${handle}" is in the known handle list`);
  } else {
    score += 35;
    reasons.push(`the handle "${handle}" is not in the known handle list`);
  }

  const name = rawName.toLowerCase();
  const brand = BRANDS.find((keyword) => name.includes(keyword));
  if (brand) {
    const hasDash = /[-_]/.test(name);
    const hasNumber = /\d/.test(name);
    if (hasDash || hasNumber) {
      score += 45;
      reasons.push(
        `the name uses "${brand}" with a ${hasDash ? 'dash' : 'number'}, a common lookalike pattern`
      );
    }
  }

  return { score: Math.min(100, score), reasons: reasons.slice(0, 3) };
}

function ratePhone(value: string): IdentifierVerdict {
  const digits = normalisePhone(value);
  const isMobile = /^[6-9]\d{9}$/.test(digits);
  const isService = /^1[89]\d{2}/.test(digits);
  const isShortCode = digits.length >= 4 && digits.length <= 6;

  if (isService || isShortCode) {
    return {
      score: 25,
      reasons: ['the number looks like a service or short code, not a personal mobile number'],
    };
  }

  if (!isMobile) {
    return { score: 45, reasons: ['the number is not a valid Indian mobile number'] };
  }

  return { score: 5, reasons: ['the number is a valid Indian mobile number'] };
}

/** A small structured verdict. It never says the identifier is a scam. */
export function rateIdentifier(kind: IdentifierKind, value: string): IdentifierVerdict {
  return kind === 'upi' ? rateUpi(value) : ratePhone(value);
}
