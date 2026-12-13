/*
# Revoke all public access to the old scans table

History is phone-only now. The app reads no row from scans and writes
no row to scans (see src/lib/localHistory.ts). So the public key needs
nothing on this table.

This file ends public access completely:

- REVOKE ALL on scans from anon and authenticated. With no grant, the
  public key cannot read, insert, update or delete. The table stays in
  the database as an archive. The owner still reads it in the dashboard
  with the secret key.
- Every scans policy is dropped, including the recent-row rules from
  the harden file. With no grant, no policy can let the public key in.

Run this file in the Supabase dashboard SQL editor, after the earlier
scans files. It is safe to run more than once. Reports and counts are
not touched: they keep their own rules.
*/

ALTER TABLE scans ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON scans FROM anon, authenticated;

DROP POLICY IF EXISTS "anon_select_scans" ON scans;
DROP POLICY IF EXISTS "anon_insert_scans" ON scans;
DROP POLICY IF EXISTS "anon_delete_scans" ON scans;
DROP POLICY IF EXISTS "anon_select_recent_scans" ON scans;
DROP POLICY IF EXISTS "anon_delete_recent_scan" ON scans;
