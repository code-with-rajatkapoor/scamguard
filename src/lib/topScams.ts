// Public "Top scams this week" data.
//
// Pure functions only: rows in, masked list out. Nothing here touches the
// network, and nothing here returns a full identifier: a report is not proof
// and must not publish a number or a UPI ID as an accusation.

import { normaliseIdentifier, type ReportKind } from './reports';

export interface ReportRow {
  identifier: string;
  identifier_kind: string;
  created_at: string | null;
}

export interface TopScam {
  /** The normalised identifier. Mask it before showing it. */
  identifier: string;
  kind: ReportKind;
  count: number;
  /** ISO timestamp of the newest report in the group. */
  lastReportedAt: string;
}

/** Minimum reports before an identifier may appear in public. */
export const MIN_REPORTS = 2;

/** The list never grows past this many rows. */
export const MAX_TOP_SCAMS = 20;

/** How far back a report still counts. */
export const WINDOW_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Keep the last 7 days, group by identifier and kind, drop groups with fewer
 * than two reports, sort by count then newest first, and cap at 20.
 */
export function groupReports(rows: ReportRow[], now: Date): TopScam[] {
  const nowMs = now.getTime();
  const cutoff = nowMs - WINDOW_DAYS * DAY_MS;
  const groups = new Map<string, TopScam>();

  for (const row of rows) {
    if (row.identifier_kind !== 'upi' && row.identifier_kind !== 'phone') continue;

    const kind: ReportKind = row.identifier_kind;
    const created = row.created_at ? new Date(row.created_at) : null;
    const createdMs = created ? created.getTime() : Number.NaN;

    // No usable date, outside the window, or a future date: skip.
    if (!created || !Number.isFinite(createdMs) || createdMs < cutoff || createdMs > nowMs) continue;

    const identifier = normaliseIdentifier(kind, row.identifier);
    if (!identifier) continue;

    const key = `${kind}:${identifier}`;
    const existing = groups.get(key);

    if (existing) {
      existing.count += 1;
      if (createdMs > Date.parse(existing.lastReportedAt)) {
        existing.lastReportedAt = created.toISOString();
      }
    } else {
      groups.set(key, {
        identifier,
        kind,
        count: 1,
        lastReportedAt: created.toISOString(),
      });
    }
  }

  return [...groups.values()]
    .filter((group) => group.count >= MIN_REPORTS)
    .sort(
      (a, b) => b.count - a.count || Date.parse(b.lastReportedAt) - Date.parse(a.lastReportedAt)
    )
    .slice(0, MAX_TOP_SCAMS);
}

/**
 * Never returns the full value. A phone keeps the first and last two digits; a
 * UPI ID keeps the first and last character of the name part plus the handle.
 */
export function maskIdentifier(kind: ReportKind, value: string): string {
  if (kind === 'phone') {
    const digits = normaliseIdentifier('phone', value);
    if (digits.length <= 4) return '*'.repeat(Math.max(4, digits.length));
    return `${digits.slice(0, 2)}${'*'.repeat(digits.length - 4)}${digits.slice(-2)}`;
  }

  const normalised = normaliseIdentifier('upi', value);
  const at = normalised.indexOf('@');
  if (at < 0) return '***';

  const name = normalised.slice(0, at);
  const handle = normalised.slice(at);

  if (name.length <= 2) return `${'*'.repeat(Math.max(3, name.length))}${handle}`;

  return `${name[0]}${'*'.repeat(name.length - 2)}${name[name.length - 1]}${handle}`;
}

/** "today", "yesterday", or "N days ago". */
export function describeAge(createdAt: Date | string, now: Date): string {
  const created = typeof createdAt === 'string' ? new Date(createdAt) : createdAt;
  const elapsed = now.getTime() - created.getTime();

  if (!Number.isFinite(elapsed) || elapsed <= 0) return 'today';

  const days = Math.floor(elapsed / DAY_MS);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}
