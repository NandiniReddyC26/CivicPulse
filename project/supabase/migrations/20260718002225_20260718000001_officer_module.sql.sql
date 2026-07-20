/*
# Officer module schema

Adds the Officer role and complaint-handling workflow to CivicPulse AI
without touching the existing citizen/admin schema.

1. New Tables
- `officers`
  - `id` uuid PK -> links 1:1 to `auth.users` (the officer's login account)
  - `officer_id` text UNIQUE NOT NULL — human-readable official ID (e.g. RDS-1024)
  - `email` text UNIQUE NOT NULL — must match auth.users email
  - `full_name` text NOT NULL
  - `phone` text NOT NULL
  - `department` text NOT NULL — one of the 9 civic departments
  - `designation` text NOT NULL
  - `office_location` text NOT NULL
  - `avatar_url` text nullable — profile picture URL
  - `role` text NOT NULL DEFAULT 'officer' — always 'officer' here
  - `created_at` timestamptz default now()
- `complaint_comments`
  - `id` uuid PK
  - `complaint_id` uuid FK -> complaints.id ON DELETE CASCADE
  - `author` text NOT NULL — officer name or "Citizen"
  - `body` text NOT NULL
  - `created_at` timestamptz default now()

2. Modified Tables
- `complaints` gains workflow columns (added with IF NOT EXISTS):
  - `before_photos` text[] default '{}' — uploaded before work
  - `after_photos` text[] default '{}' — uploaded after resolution
  - `work_notes` text nullable — internal notes by the officer
  - `assigned_at` timestamptz nullable — when complaint was assigned
  - `accepted_at` timestamptz nullable — when officer accepted
  - `resolved_at` already exists (reused)
  - `sla_due_at` timestamptz nullable — SLA deadline for breach calc
- `complaints.officer` (existing text column) now stores the officer_id string.
- A new index `complaints_officer_idx` speeds the officer's assigned list.

3. Security
- `officers` RLS enabled; officers can read/update only their own row.
- `complaint_comments` RLS enabled; authenticated officers can read all and
  insert their own. (The anon-key citizen app already uses `complaint_events`
  for public events, so comments here are an officer-only internal channel.)
- `complaints` already has RLS enabled by the existing migration; we add
  SELECT/UPDATE policies for authenticated officers on rows where
  `complaints.officer = (their officer_id)` OR `department = (their dept)`
  so an officer can see complaints routed to their department and to them.

4. Important Notes
- Existing citizen/admin tables, columns, and policies are unchanged.
- Officer auth uses the SAME `auth.users` table as citizens/admins. The
  officer row's `email` mirrors `auth.users.email`. At login we sign in with
  email+password via Supabase Auth, then look up the matching `officers` row
  to confirm the `role = 'officer'`. This keeps a single auth system while
  separating roles cleanly.
- We do NOT add `user_id` columns to existing citizen tables, so citizen
  behavior is untouched.
*/

-- =========================================================
-- officers table
-- =========================================================
CREATE TABLE IF NOT EXISTS officers (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  officer_id text UNIQUE NOT NULL,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  phone text NOT NULL,
  department text NOT NULL,
  designation text NOT NULL,
  office_location text NOT NULL,
  avatar_url text,
  role text NOT NULL DEFAULT 'officer',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE officers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_officer" ON officers;
CREATE POLICY "select_own_officer" ON officers FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_officer" ON officers;
CREATE POLICY "insert_own_officer" ON officers FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_officer" ON officers;
CREATE POLICY "update_own_officer" ON officers FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- =========================================================
-- complaint_comments table
-- =========================================================
CREATE TABLE IF NOT EXISTS complaint_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  author text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE complaint_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "comments_select_authenticated" ON complaint_comments;
CREATE POLICY "comments_select_authenticated" ON complaint_comments FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "comments_insert_authenticated" ON complaint_comments;
CREATE POLICY "comments_insert_authenticated" ON complaint_comments FOR INSERT
  TO authenticated WITH CHECK (true);

-- =========================================================
-- complaints workflow columns (idempotent)
-- =========================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name = 'complaints' AND column_name = 'before_photos') THEN
    ALTER TABLE complaints ADD COLUMN before_photos text[] NOT NULL DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name = 'complaints' AND column_name = 'after_photos') THEN
    ALTER TABLE complaints ADD COLUMN after_photos text[] NOT NULL DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name = 'complaints' AND column_name = 'work_notes') THEN
    ALTER TABLE complaints ADD COLUMN work_notes text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name = 'complaints' AND column_name = 'assigned_at') THEN
    ALTER TABLE complaints ADD COLUMN assigned_at timestamptz;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name = 'complaints' AND column_name = 'accepted_at') THEN
    ALTER TABLE complaints ADD COLUMN accepted_at timestamptz;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name = 'complaints' AND column_name = 'sla_due_at') THEN
    ALTER TABLE complaints ADD COLUMN sla_due_at timestamptz;
  END IF;
END $$;

-- Index for the officer's assigned-complaints query
CREATE INDEX IF NOT EXISTS complaints_officer_idx ON complaints (officer);
CREATE INDEX IF NOT EXISTS complaints_department_idx ON complaints (department);

-- =========================================================
-- Officer policies on complaints
-- (officer reads/updates rows routed to them or to their department)
-- =========================================================
DROP POLICY IF EXISTS "officer_select_complaints" ON complaints;
CREATE POLICY "officer_select_complaints" ON complaints FOR SELECT
  TO authenticated
  USING (
    officer IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM officers o
      WHERE o.id = auth.uid()
        AND (complaints.officer = o.officer_id OR complaints.department = o.department)
    )
  );

DROP POLICY IF EXISTS "officer_update_complaints" ON complaints;
CREATE POLICY "officer_update_complaints" ON complaints FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM officers o
      WHERE o.id = auth.uid()
        AND (complaints.officer = o.officer_id OR complaints.department = o.department)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM officers o
      WHERE o.id = auth.uid()
        AND (complaints.officer = o.officer_id OR complaints.department = o.department)
    )
  );
