// Helpers for checking a photo of a message.
//
// The photo tool reads the words in the photo. This file holds the small,
// pure rules around that reading: which reading language fits the result
// language, how big a photo may be, and how words from a photo are cleaned
// before the normal checker sees them. The reading itself happens in
// PhotoScanner.tsx with tesseract.js, in the browser only.

import type { LangCode } from './i18n';

/** The biggest photo a phone check accepts: 10 MB, in bytes. */
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

const OCR_LANGUAGES: Record<LangCode, string> = {
  en: 'eng',
  hi: 'hin',
  ta: 'tam',
  te: 'tel',
  bn: 'ben',
  mr: 'mar',
};

/**
 * The language code the photo reader needs for a result language.
 * English photos read as eng+hin, so a photo with Hindi words in
 * Latin letters still comes back readable.
 */
export function ocrLanguageFor(lang: LangCode): string {
  const code = OCR_LANGUAGES[lang] ?? 'eng';
  return code === 'eng' ? 'eng+hin' : `${code}+eng`;
}

/** True when the file is a photo the reader can open. */
export function isPhotoFile(file: { type: string; size: number }): boolean {
  return file.type.startsWith('image/') && file.size > 0 && file.size <= MAX_PHOTO_BYTES;
}

/** True when the file is a photo, but too big to accept. */
export function isOversizedPhoto(file: { type: string; size: number }): boolean {
  return file.type.startsWith('image/') && file.size > MAX_PHOTO_BYTES;
}

/**
 * Clean words read from a photo before they go to the checker.
 * Reading often adds soft hyphens, odd spaces and stray control marks.
 * Removing them keeps links and numbers whole, so the checker can
 * still find the real danger words.
 */
export function cleanOcrText(raw: string): string {
  // Soft hyphens and zero-width marks break links and numbers, so drop them.
  const softMarks = new Set(['\u00ad', '\u200b', '\u200c', '\u200d', '\ufeff']);
  const withoutSoftMarks = [...raw].filter((char) => !softMarks.has(char)).join('');
  const withoutControls = [...withoutSoftMarks]
    .map((char) => {
      const code = char.codePointAt(0) ?? 0;
      if ((code <= 0x08 || (code >= 0x0b && code <= 0x1f) || code === 0x7f) && char !== '\n' && char !== '\r' && char !== '\t') {
        return ' ';
      }
      return char;
    })
    .join('');
  return withoutControls
    .replace(/[ \t]+([.!?,;:])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** How much text a photo check sends on: the same cap as the text box. */
export function photoTextForCheck(raw: string, maxChars: number): string {
  return cleanOcrText(raw).slice(0, maxChars);
}
