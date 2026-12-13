/*
# ONE-FILE FIX for project trvvzjpmrmqtlmpjapiw

Run this WHOLE file once in SQL Editor. It does three things, in order:

1. Creates the counts table (scamguard_events) if it is missing.
2. Narrows scans rules to recent rows (harden).
3. Revokes all public access to scans.

Then it runs four CHECK queries. Read the results at the end.

How to run:
- Open project trvvzjpmrmqtlmpjapiw in Supabase.
- Go to SQL Editor. Paste this whole file. Click Run.
- If the top shows red error text: copy that text and send it to me.
  Do not send any secret key.
- If it succeeds: the CHECK results print at the bottom. Send me
  those four results. You can copy them as text, or send a screenshot
  that shows no key.

What good looks like:
- CHECK 1: 3 rows (scans, scamguard_events, scam_reports).
- CHECK 2: no row with grantee anon on scans.
- CHECK 3: 0 rows.
- CHECK 4: a count, 0 or more. An error here means the counts
  table is still missing.

Safe to run more than once. It does not touch scam_reports.
It does not delete any scan row.
*/

-- =====================================================================
-- PART 1 of 3: counts table
-- =====================================================================

/*
# Create scamguard_events table (private counters and right/wrong feedback)

1. New Table
- `scamguard_events`
- `id` (uuid, primary key)
- `event` (text, not null, one of: scan, share, feedback_right,
  feedback_wrong, whatsapp_check)
- `level` (text, null or safe/caution/danger)
- `lang` (text, null or en/hi/ta/te/bn/mr)
- `score` (small integer, null or 0-100, feedback rows only)
- `visitor` (text, a random code made on the device, counters only)
- `created_at` (timestamptz, defaults to now)

2. Privacy rules (enforced here, not only in app code)
- event must be one of the five fixed words. No free text is stored.
- level, lang and score are checked to fixed values only.
- No message text, no name, no phone number and no UPI ID column exists.
- Anonymous INSERT allowed. No SELECT for anon: nobody reads these rows
  from the browser. The owner reads counts in the Supabase dashboard.

3. Security
- Enable RLS. Revoke all, then grant INSERT only.
- One insert policy with the same fixed-value checks.
- No UPDATE, no DELETE, no SELECT for anon or authenticated.
*/

CREATE TABLE IF NOT EXISTS scamguard_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event text NOT NULL
    CHECK (event IN ('scan', 'share', 'feedback_right', 'feedback_wrong', 'whatsapp_check')),
  level text CHECK (level IS NULL OR level IN ('safe', 'caution', 'danger')),
  lang text CHECK (lang IS NULL OR lang IN ('en', 'hi', 'ta', 'te', 'bn', 'mr')),
  score smallint CHECK (score IS NULL OR (score >= 0 AND score <= 100)),
  visitor text CHECK (visitor IS NULL OR length(visitor) <= 64),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS scamguard_events_event_idx ON scamguard_events (event);
CREATE INDEX IF NOT EXISTS scamguard_events_created_idx ON scamguard_events (created_at);

ALTER TABLE scamguard_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON scamguard_events FROM anon, authenticated;

GRANT INSERT ON scamguard_events TO anon, authenticated;

DROP POLICY IF EXISTS "anon_insert_scamguard_events" ON scamguard_events;
CREATE POLICY "anon_insert_scamguard_events" ON scamguard_events FOR INSERT
TO anon, authenticated
WITH CHECK (
  event IN ('scan', 'share', 'feedback_right', 'feedback_wrong', 'whatsapp_check')
  AND (level IS NULL OR level IN ('safe', 'caution', 'danger'))
  AND (lang IS NULL OR lang IN ('en', 'hi', 'ta', 'te', 'bn', 'mr'))
  AND (score IS NULL OR (score >= 0 AND score <= 100))
  AND (visitor IS NULL OR length(visitor) <= 64)
);


-- =====================================================================
-- PART 2 of 3: harden scans (recent rows only)
-- =====================================================================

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


-- =====================================================================
-- PART 3 of 3: revoke all public access to scans
-- =====================================================================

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


-- Refresh the API cache, so the site sees the new table at once.
notify pgrst, 'reload schema';

-- =====================================================================
-- CHECKS: send me these four results
-- =====================================================================

-- CHECK 1 - which tables exist (expect 3 rows: scans, scamguard_events, scam_reports)
select table_schema, table_name
from information_schema.tables
where table_name in ('scans', 'scamguard_events', 'scam_reports')
order by table_name;

-- CHECK 2 - who can use scans and scamguard_events (expect NO anon row on scans)
select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_name in ('scans', 'scamguard_events')
order by table_name, grantee, privilege_type;

-- CHECK 3 - scans rules left (expect 0 rows)
select tablename, policyname, cmd, roles
from pg_policies
where tablename = 'scans'
order by policyname;

-- CHECK 4 - counts rows so far (expect a count of 0 or more; error here means the table is missing)
select count(*) as scamguard_events_rows from public.scamguard_events;
