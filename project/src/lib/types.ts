/**
 * Shared domain types used across the Officer module.
 * These mirror the existing Supabase schema for `complaints` and
 * the new `officers` / `complaint_comments` tables.
 */

export type Department =
  | 'Roads' | 'Water' | 'Electricity' | 'Municipality' | 'Sanitation'
  | 'Health' | 'Traffic' | 'Parks' | 'Others';

export const DEPARTMENTS: Department[] = [
  'Roads', 'Water', 'Electricity', 'Municipality', 'Sanitation',
  'Health', 'Traffic', 'Parks', 'Others',
];

export type ComplaintStatus =
  | 'submitted' | 'assigned' | 'accepted' | 'rejected'
  | 'in_progress' | 'resolved' | 'verified';

export type Priority = 'low' | 'medium' | 'high' | 'critical';

export interface Officer {
  id: string;
  officer_id: string;       // human-readable official ID, e.g. RDS-1024
  email: string;
  full_name: string;
  phone: string;
  department: Department;
  designation: string;
  office_location: string;
  avatar_url: string | null;
  role: 'officer';
  created_at: string;
}

/** Row from the existing `complaints` table (subset used by the officer UI). */
export interface Complaint {
  id: string;
  title: string;
  description: string;
  category: string;
  department: string;
  status: ComplaintStatus;
  priority: Priority;
  priority_score: number;
  sentiment: string;
  sentiment_score: number;
  severity: string;
  summary: string;
  keywords: string[];
  address: string;
  lat: number | null;
  lng: number | null;
  locality: string;
  image_urls: string[];
  support_count: number;
  anonymous: boolean;
  submitted_by: string | null;
  phone: string | null;
  officer: string | null;        // officer_id string stored on the complaint
  officer_rating: number | null;
  resolution_note: string | null;
  resolved_at: string | null;
  duplicate_of: string | null;
  before_photos: string[];
  after_photos: string[];
  work_notes: string | null;
  assigned_at: string | null;
  accepted_at: string | null;
  sla_due_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComplaintEvent {
  id: string;
  complaint_id: string;
  event_type: string;
  message: string;
  created_at: string;
}

export interface ComplaintComment {
  id: string;
  complaint_id: string;
  author: string;
  body: string;
  created_at: string;
}

/** Stats used by the dashboard cards. */
export interface OfficerStats {
  assigned: number;
  pending: number;
  inProgress: number;
  resolved: number;
  critical: number;
  slaBreaches: number;
  avgResolutionHours: number;
}
