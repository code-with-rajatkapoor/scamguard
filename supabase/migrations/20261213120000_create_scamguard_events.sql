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
