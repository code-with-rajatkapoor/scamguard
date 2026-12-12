// Reads the query string that Android puts on the URL when a user shares a
// message into ScamGuard. The manifest declares the names:
//   share_title, share_text, share_url
//
// This module is pure. It takes the parsed query and returns the text to scan,
// so it can be tested without a browser. URLSearchParams already decodes the
// percent-encoding and turns "+" back into a space.

const TITLE_PARAM = 'share_title';
const TEXT_PARAM = 'share_text';
const URL_PARAM = 'share_url';

export const SHARE_TARGET_PARAMS = {
  title: TITLE_PARAM,
  text: TEXT_PARAM,
  url: URL_PARAM,
} as const;

/**
 * The message to scan: the shared text, the shared link, or both joined with a
 * space. Returns an empty string when the user shared neither, so a plain visit
 * never starts a scan.
 */
export function readShareTarget(params: URLSearchParams): string {
  const text = (params.get(TEXT_PARAM) ?? '').trim();
  const url = (params.get(URL_PARAM) ?? '').trim();

  if (!text && !url) return '';

  // Do not shorten anything: the whole message goes to the detector.
  return [text, url].filter(Boolean).join(' ');
}
