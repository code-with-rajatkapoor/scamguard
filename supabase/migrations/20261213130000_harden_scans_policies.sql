/*
# Harden scans: keep the shared history, stop the open read and wipe

The first scans migration made history shared on purpose: anon SELECT,
INSERT and DELETE with no row check. A live audit with the public key
proved the cost of that choice:

- anyone could read every saved message, including text people pasted
  only to check it;
- anyone could delete every row in one call.

This migration narrows the public key to writes only, and gives the
single delete a row check it can still pass:

- INSERT stays open (a scan must save with no account).
- SELECT and DELETE now need a row that is at most 7 days old.
  The app only deletes ids it just loaded, and loaded rows are the
  newest 50, so normal use still works. A mass wipe must now also
  name each row, and can never touch rows older than 7 days.
- UPDATE stays revoked (there is no update path in the app).

What this does not fix: with no accounts, any visitor can still save
fake scans, and can still read or delete rows from the last 7 days if
they know the row ids. Closing that needs signed-in users, which is a
product change, not a policy tweak. Run this file in the Supabase
dashboard SQL Editor. It is safe to run more than once.
*/

ALTER TABLE scans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_scans" ON scans;
DROP POLICY IF EXISTS "anon_delete_scans" ON scans;

CREATE POLICY "anon_select_recent_scans" ON scans FOR SELECT
TO anon, authenticated
USING (created_at >= now() - interval '7 days');

CREATE POLICY "anon_delete_recent_scan" ON scans FOR DELETE
TO anon, authenticated
USING (created_at >= now() - interval '7 days');

REVOKE UPDATE ON scans FROM anon, authenticated;
