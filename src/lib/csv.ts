// CSV helpers for exported scan history.
//
// A cell must be quoted when it holds a comma, a double quote or a line break.
// Inner double quotes are doubled, as RFC 4180 requires.

export function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** The fields of a history row that the CSV export writes. */
export interface HistoryCsvRecord {
  created_at?: string | null;
  risk_score?: number | null;
  risk_level?: string | null;
  detected_indicators?: unknown[] | null;
  summary?: string | null;
}

const HISTORY_HEADERS = ['Timestamp', 'Risk Score', 'Risk Level', 'Indicators', 'Summary'];

/**
 * One CSV table for scan history rows. Every cell goes through csvCell, so a
 * comma, a quote or a line break in the input text or the summary cannot move
 * the columns.
 */
export function buildHistoryCsv(records: HistoryCsvRecord[]): string {
  const rows = records.map((record) => [
    record.created_at || '',
    record.risk_score?.toString() || '',
    record.risk_level || '',
    `${record.detected_indicators?.length || 0}`,
    record.summary || '',
  ]);

  return [HISTORY_HEADERS, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
}
