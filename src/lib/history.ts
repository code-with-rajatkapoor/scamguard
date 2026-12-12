// How many scans the sidebar really shows.
//
// The history query returns at most HISTORY_QUERY_LIMIT rows, so the header
// must not claim that number is the total count when the list is full.

/** The maximum number of rows the history query loads. */
export const HISTORY_QUERY_LIMIT = 50;

/**
 * The header label for the history list. A full list is described as
 * "latest 50 scans", because the query cannot tell whether more rows exist
 * without a second count query.
 */
export function historyCountLabel(count: number, limit: number = HISTORY_QUERY_LIMIT): string {
  if (count >= limit) return `latest ${limit} scans`;
  return `${count} scan${count === 1 ? '' : 's'}`;
}
