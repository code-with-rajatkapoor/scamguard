/*
# Create scam_reports table (shared report list for UPI IDs and phone numbers)

1. New Table
- `scam_reports`
- `id` (uuid, primary key)
- `identifier` (text, not null, the normalised UPI ID or mobile number)
- `identifier_kind` (text, not null, "upi" or "phone")
- `scan_level` (text, the risk level of the scan that produced the report)
- `created_at` (timestamptz, defaults to now)

2. Index
- `scam_reports_identifier_idx` on the normalised `identifier` column, so the
  count query and the duplicate lookup stay fast.

3. Security
- Enable RLS on `scam_reports`.
- Anonymous INSERT allowed, so a visitor can report without an account.
- Anonymous SELECT allowed, but only on `identifier`, `identifier_kind` and
  `created_at`: column privileges narrow the read, because RLS works per row,
  not per column. The `id` and `scan_level` columns stay unreadable.
- No UPDATE and no DELETE for anyone.

4. Note
- The existing `scans` table is not touched.
*/

CREATE TABLE IF NOT EXISTS scam_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier text NOT NULL,
  identifier_kind text NOT NULL CHECK (identifier_kind IN ('upi', 'phone')),
  scan_level text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS scam_reports_identifier_idx ON scam_reports (identifier);

ALTER TABLE scam_reports ENABLE ROW LEVEL SECURITY;

-- Start from no access, then grant only what the app needs.
REVOKE ALL ON scam_reports FROM anon, authenticated;

-- Insert: whole-row privilege, but RLS still checks the row below.
GRANT INSERT ON scam_reports TO anon, authenticated;

-- Select: only the three columns the app reads. No id, no scan_level.
GRANT SELECT (identifier, identifier_kind, created_at) ON scam_reports TO anon, authenticated;

DROP POLICY IF EXISTS "anon_insert_scam_reports" ON scam_reports;
CREATE POLICY "anon_insert_scam_reports" ON scam_reports FOR INSERT
TO anon, authenticated
WITH CHECK (
  identifier_kind IN ('upi', 'phone')
  AND length(identifier) BETWEEN 3 AND 64
);

DROP POLICY IF EXISTS "anon_select_scam_reports" ON scam_reports;
CREATE POLICY "anon_select_scam_reports" ON scam_reports FOR SELECT
TO anon, authenticated USING (true);
