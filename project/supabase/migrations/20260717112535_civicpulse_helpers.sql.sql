/*
# CivicPulse helpers: updated_at trigger + support increment function

1. Trigger that auto-updates complaints.updated_at on any UPDATE.
2. increment_support(uuid): bumps support_count by 1 for a complaint.
*/

CREATE OR REPLACE FUNCTION civic_set_updated() RETURNS trigger AS $func$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$func$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_complaints_updated ON complaints;
CREATE TRIGGER trg_complaints_updated
  BEFORE UPDATE ON complaints
  FOR EACH ROW EXECUTE FUNCTION civic_set_updated();

CREATE OR REPLACE FUNCTION increment_support(p_complaint_id uuid) RETURNS void AS $func$
BEGIN
  UPDATE complaints SET support_count = support_count + 1, updated_at = now()
  WHERE id = p_complaint_id;
END;
$func$ LANGUAGE plpgsql;
