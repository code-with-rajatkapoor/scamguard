// Shared scam reports: send one UPI ID or phone number, read how many times an
// identifier was reported.
//
// Every function fails soft. If Supabase is not configured, or the table is
// missing, the caller gets false, an empty map, or 0, with one console line.
// A failed report must never break the scan result.

import type { SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './supabase';

// The no-op fallback in supabase.ts covers the calls App.tsx already makes.
// The report calls need the full client type, so the cast lives here only.
const db = supabase as unknown as SupabaseClient;

const TABLE = 'scam_reports';
const STORAGE_PREFIX = 'scamguard:reported:';

export interface RecentReportRow {
  identifier: string;
  identifier_kind: string;
  created_at: string;
}

/**
 * Reports since a given time, newest first. One query, and only the three
 * columns the database lets an anonymous reader see.
 */
export async function getRecentReports(since: Date): Promise<RecentReportRow[]> {
  if (!isSupabaseConfigured) {
    console.warn('ScamGuard reports: Supabase is not configured, no recent reports loaded.');
    return [];
  }

  try {
    const { data, error } = await db
      .from(TABLE)
      .select('identifier, identifier_kind, created_at')
      .gte('created_at', since.toISOString())
      .order('created_at', { ascending: false })
      .limit(500);

    if (error || !data) {
      console.warn('ScamGuard reports: recent reports query failed:', error?.message ?? 'no data');
      return [];
    }

    return data as RecentReportRow[];
  } catch (error) {
    console.warn('ScamGuard reports: recent reports query failed:', error);
    return [];
  }
}

export type ReportKind = 'upi' | 'phone';

/**
 * Lower-case a UPI ID and remove spaces. Strip spaces, dashes and brackets from
 * a phone number, then drop a +91 or a leading 0.
 */
export function normaliseIdentifier(kind: ReportKind, value: string): string {
  const trimmed = value.trim();

  if (kind === 'upi') {
    return trimmed.toLowerCase().replace(/\s+/g, '');
  }

  let digits = trimmed.replace(/[\s\-()]/g, '');
  if (digits.startsWith('+91')) {
    digits = digits.slice(3);
  } else if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
}

/** A UPI ID has no dot in its handle. An e-mail address is not accepted. */
function isValidUpi(normalised: string): boolean {
  return /^[a-z0-9._+-]{1,64}@[a-z][a-z0-9]{1,30}$/.test(normalised);
}

function isValidPhone(normalised: string): boolean {
  return /^[6-9]\d{9}$/.test(normalised);
}

function isValid(kind: ReportKind, normalised: string): boolean {
  return kind === 'upi' ? isValidUpi(normalised) : isValidPhone(normalised);
}

function anyKindNormalise(value: string): string {
  return normaliseIdentifier(value.includes('@') ? 'upi' : 'phone', value);
}

/**
 * Insert one report. Returns true when the row was written, false when it was
 * refused or Supabase is unavailable.
 */
export async function submitReport(
  kind: ReportKind,
  value: string,
  level: string | null
): Promise<boolean> {
  const normalised = normaliseIdentifier(kind, value);

  if (!isValid(kind, normalised)) {
    console.warn('ScamGuard reports: refused, the value is not a UPI ID or a mobile number.');
    return false;
  }

  if (!isSupabaseConfigured) {
    console.warn('ScamGuard reports: Supabase is not configured, the report was not sent.');
    return false;
  }

  try {
    const { error } = await db.from(TABLE).insert({
      identifier: normalised,
      identifier_kind: kind,
      scan_level: level ?? null,
    });

    if (error) {
      console.warn('ScamGuard reports: insert failed:', error.message);
      return false;
    }

    return true;
  } catch (error) {
    console.warn('ScamGuard reports: insert failed:', error);
    return false;
  }
}

/**
 * One query for a small list of identifiers. Returns normalised identifier to
 * the number of reports. An empty map means "no data", never "not a scam".
 */
export async function getReportCounts(values: string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const wanted = [...new Set(values.map(anyKindNormalise).filter(Boolean))];

  if (wanted.length === 0) return counts;

  if (!isSupabaseConfigured) {
    console.warn('ScamGuard reports: Supabase is not configured, no report counts loaded.');
    return counts;
  }

  try {
    const { data, error } = await db.from(TABLE).select('identifier').in('identifier', wanted);

    if (error || !data) {
      console.warn('ScamGuard reports: count query failed:', error?.message ?? 'no data');
      return counts;
    }

    for (const row of data as { identifier: string }[]) {
      counts.set(row.identifier, (counts.get(row.identifier) ?? 0) + 1);
    }

    return counts;
  } catch (error) {
    console.warn('ScamGuard reports: count query failed:', error);
    return counts;
  }
}

/**
 * One report per identifier, and never a second request while the first is
 * still in flight. The click handler and the button's disabled state both use
 * this, so a fast double click cannot send the row twice.
 */
export function canSubmitReport(
  key: string,
  reported: Record<string, boolean>,
  pending: Record<string, boolean>
): boolean {
  return Boolean(key) && reported[key] !== true && pending[key] !== true;
}

/** The one state a report row shows: confirmed, sending, or ready to send. */
export type ReportUiState = 'reported' | 'sending' | 'ready';

/**
 * A reported identifier shows only the thank-you line, even if a count exists
 * and a request is somehow still marked pending. One state, never two.
 */
export function reportUiState(alreadyReported: boolean, pending: boolean): ReportUiState {
  if (alreadyReported) return 'reported';
  return pending ? 'sending' : 'ready';
}

/** True when this browser already reported the identifier. */
export function hasReported(kind: ReportKind, value: string): boolean {
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + normaliseIdentifier(kind, value)) === '1';
  } catch {
    return false;
  }
}

/** Remember the report on this browser, so it cannot be sent twice. */
export function markReported(kind: ReportKind, value: string): void {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + normaliseIdentifier(kind, value), '1');
  } catch (error) {
    console.warn('ScamGuard reports: could not save the local report mark:', error);
  }
}
