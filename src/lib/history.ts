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

/** True when the user may clear history. No rows means no button use. */
export function canClearHistory(count: number, busy: boolean): boolean {
  return count > 0 && !busy;
}


/** Ids of the scans now loaded. Clear deletes only these ids, in one call. */
export function loadedScanIds(records: { id: string }[]): string[] {
  return records.map((record) => record.id).filter((id) => typeof id === 'string' && id !== '');
}
