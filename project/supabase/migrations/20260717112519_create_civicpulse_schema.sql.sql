/*
# CivicPulse AI - Core Schema

Creates the core data model for an AI-powered civic complaint management system.
Single-tenant (no auth): any visitor can submit, support, and view complaints.
AI analysis (category, sentiment, priority, department, duplicate cluster) is
computed in the browser and stored alongside each complaint.

## Tables
1. complaints - master record with AI fields, geo, images, priority, dup clustering.
2. supports - community votes (one per named supporter).
3. complaint_events - timeline events.

## Security
RLS enabled on all tables. TO anon, authenticated with USING(true)/WITH CHECK(true)
because this is a public no-auth civic app.
*/

CREATE TABLE IF NOT EXISTS complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL DEFAULT 'others',
  department text NOT NULL DEFAULT 'Municipality',
  sentiment text NOT NULL DEFAULT 'neutral',
  sentiment_score numeric NOT NULL DEFAULT 0,
  severity text NOT NULL DEFAULT 'low',
  priority text NOT NULL DEFAULT 'low',
  priority_score numeric NOT NULL DEFAULT 0,
  summary text NOT NULL DEFAULT '',
  keywords text[] NOT NULL DEFAULT '{}',
  intent text NOT NULL DEFAULT 'complaint',
  status text NOT NULL DEFAULT 'submitted',
  address text NOT NULL DEFAULT '',
  lat numeric,
  lng numeric,
  locality text NOT NULL DEFAULT '',
  image_urls text[] NOT NULL DEFAULT '{}',
  support_count integer NOT NULL DEFAULT 0,
  is_master boolean NOT NULL DEFAULT true,
  master_id uuid REFERENCES complaints(id) ON DELETE SET NULL,
  duplicate_of uuid REFERENCES complaints(id) ON DELETE SET NULL,
  submitted_by text,
  phone text,
  anonymous boolean NOT NULL DEFAULT false,
  officer text,
  officer_rating integer,
  resolution_note text,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_complaints" ON complaints;
CREATE POLICY "anon_select_complaints" ON complaints FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_complaints" ON complaints;
CREATE POLICY "anon_insert_complaints" ON complaints FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_complaints" ON complaints;
CREATE POLICY "anon_update_complaints" ON complaints FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_complaints" ON complaints;
CREATE POLICY "anon_delete_complaints" ON complaints FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS supports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  supporter_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT no_dup_named_support UNIQUE (complaint_id, supporter_name)
);

ALTER TABLE supports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_supports" ON supports;
CREATE POLICY "anon_select_supports" ON supports FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_supports" ON supports;
CREATE POLICY "anon_insert_supports" ON supports FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_supports" ON supports;
CREATE POLICY "anon_delete_supports" ON supports FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS complaint_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE complaint_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_events" ON complaint_events;
CREATE POLICY "anon_select_events" ON complaint_events FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_events" ON complaint_events;
CREATE POLICY "anon_insert_events" ON complaint_events FOR INSERT
  TO anon, authenticated WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_priority ON complaints(priority);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category);
CREATE INDEX IF NOT EXISTS idx_complaints_created ON complaints(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_master ON complaints(master_id);
CREATE INDEX IF NOT EXISTS idx_supports_complaint ON supports(complaint_id);
CREATE INDEX IF NOT EXISTS idx_events_complaint ON complaint_events(complaint_id, created_at);
