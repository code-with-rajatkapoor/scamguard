// Phone-only scan history.
//
// Pasted messages stay on this device. Nothing here calls the network.
// The list lives in localStorage under one key, newest first, capped at
// HISTORY_LIMIT rows. Clear removes the whole key. Single delete removes
// one row by id. If storage is full or blocked, the list still works in
// memory for this page view.
//
// This replaces the old shared table path. The shared table is left in
// place in Supabase, but the app no longer reads or writes it. Reports
// and counts are separate paths and are not touched here.

import { HISTORY_QUERY_LIMIT } from './history';
import type { ScanRecord } from '@/types';

const STORAGE_KEY = 'scamguard:local-history';
const ID_PREFIX = 'local-';

/** How many scans this device keeps. Matches the old sidebar page size. */
export const LOCAL_HISTORY_LIMIT = HISTORY_QUERY_LIMIT;

function nowId(): string {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${ID_PREFIX}${stamp}-${rand}`;
}

function readStore(): ScanRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (row): row is ScanRecord =>
        typeof row === 'object' &&
        row !== null &&
        typeof (row as ScanRecord).id === 'string' &&
        typeof (row as ScanRecord).input_text === 'string',
    );
  } catch {
    return [];
  }
}

function writeStore(rows: ScanRecord[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rows.slice(0, LOCAL_HISTORY_LIMIT)));
    return true;
  } catch {
    return false;
  }
}

/** In-memory copy for when storage is blocked. Same newest-first order. */
let memoryRows: ScanRecord[] | null = null;

function loadRows(): ScanRecord[] {
  if (memoryRows) return memoryRows;
  const stored = readStore();
  memoryRows = stored;
  return memoryRows;
}

function saveRows(rows: ScanRecord[]): void {
  memoryRows = rows.slice(0, LOCAL_HISTORY_LIMIT);
  writeStore(memoryRows);
}

/** Newest first, at most LOCAL_HISTORY_LIMIT rows. */
export function loadLocalHistory(): ScanRecord[] {
  return [...loadRows()].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export interface NewLocalScan {
  input_text: string;
  risk_score: number;
  risk_level: ScanRecord['risk_level'];
  detected_indicators: ScanRecord['detected_indicators'];
  summary: string;
}

/** Add one scan at the front. Returns the stored row, or null if empty. */
export function addLocalScan(scan: NewLocalScan): ScanRecord | null {
  if (!scan.input_text.trim()) return null;
  const row: ScanRecord = {
    id: nowId(),
    input_text: scan.input_text,
    risk_score: scan.risk_score,
    risk_level: scan.risk_level,
    detected_indicators: scan.detected_indicators ?? [],
    summary: scan.summary ?? '',
    created_at: new Date().toISOString(),
  };
  const next = [row, ...loadRows()].slice(0, LOCAL_HISTORY_LIMIT);
  saveRows(next);
  return row;
}

/** Remove one scan by id. True only when a row was removed. */
export function deleteLocalScan(id: string): boolean {
  const rows = loadRows();
  const next = rows.filter((row) => row.id !== id);
  if (next.length === rows.length) return false;
  saveRows(next);
  return true;
}

/** Remove every stored scan. True only when at least one row was there. */
export function clearLocalHistory(): boolean {
  const had = loadRows().length > 0;
  memoryRows = [];
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Blocked storage: the empty in-memory list above still stands.
  }
  return had;
}
