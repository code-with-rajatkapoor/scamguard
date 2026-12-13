// How many scans the sidebar really shows.
//
// History is kept on the device now (see localHistory.ts). The list holds at
// most HISTORY_QUERY_LIMIT rows, so the header must not claim that number is
// the total count when the list is full.

/** The maximum number of scans this device keeps. */
export const HISTORY_QUERY_LIMIT = 50;

/**
 * The header label for the history list. A full list is described as
 * "latest 50 scans", because the list cannot tell whether older scans exist.
 */
export function historyCountLabel(count: number, limit: number = HISTORY_QUERY_LIMIT): string {
  if (count >= limit) return `latest ${limit} scans`;
  return `${count} scan${count === 1 ? '' : 's'}`;
}

/** True when the user may clear history. No rows means no button use. */
export function canClearHistory(count: number, busy: boolean): boolean {
  return count > 0 && !busy;
}
