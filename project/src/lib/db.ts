/**
 * db.ts — Data access helpers for Supabase.
 * Thin wrappers around the supabase client so pages don't repeat query code.
 */

import { supabase } from './supabase';
import type { Complaint, ComplaintEvent, NewComplaintInput } from './types';
import { analyzeComplaint, recomputePriority } from './ai';
import { findDuplicates, type CandidateComplaint, type DuplicateMatch } from './duplicate';

/** Fetch all complaints, newest first. */
export async function fetchComplaints(): Promise<Complaint[]> {
  const { data, error } = await supabase
    .from('complaints')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Complaint[];
}

/** Fetch a single complaint by id. Returns null if not found. */
export async function fetchComplaintById(id: string): Promise<Complaint | null> {
  const { data, error } = await supabase
    .from('complaints')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return (data as Complaint) ?? null;
}

/** Fetch timeline events for a complaint, oldest first. */
export async function fetchEvents(complaintId: string): Promise<ComplaintEvent[]> {
  const { data, error } = await supabase
    .from('complaint_events')
    .select('*')
    .eq('complaint_id', complaintId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as ComplaintEvent[];
}

/** Fetch all supports for a complaint. */
export async function fetchSupports(complaintId: string) {
  const { data, error } = await supabase
    .from('supports')
    .select('*')
    .eq('complaint_id', complaintId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/**
 * Run duplicate detection BEFORE inserting a new complaint.
 * Returns a list of matches (exact + similar) so the UI can decide whether to
 * merge (support existing) or proceed with a fresh complaint.
 */
export async function detectDuplicates(
  title: string,
  description: string,
  category: string,
  lat: number | null,
  lng: number | null
): Promise<DuplicateMatch[]> {
  // Only need active complaints with geo for the candidate pool.
  const { data, error } = await supabase
    .from('complaints')
    .select('id, title, description, category, lat, lng, created_at, status, support_count')
    .in('status', ['submitted', 'assigned', 'in_progress']);
  if (error) throw error;
  const candidates = (data ?? []) as CandidateComplaint[];
  return findDuplicates(
    title,
    description,
    category as CandidateComplaint['category'] as never,
    lat,
    lng,
    candidates
  );
}

export interface SubmitResult {
  complaint: Complaint | null;
  mergedInto: Complaint | null; // if the user chose to support an existing one
}

/**
 * Insert a new complaint with full AI analysis, then write a "submitted"
 * timeline event. Returns the created row.
 */
export async function submitComplaint(input: NewComplaintInput): Promise<Complaint> {
  const ai = analyzeComplaint({
    title: input.title,
    description: input.description,
    hasImages: input.image_urls.length > 0,
    createdAt: new Date(),
  });

  const row = {
    title: input.title,
    description: input.description,
    category: ai.category,
    department: ai.department,
    sentiment: ai.sentiment,
    sentiment_score: ai.sentiment_score,
    severity: ai.severity,
    priority: ai.priority,
    priority_score: ai.priority_score,
    summary: ai.summary,
    keywords: ai.keywords,
    intent: ai.intent,
    status: 'submitted',
    address: input.address,
    lat: input.lat,
    lng: input.lng,
    locality: input.locality,
    image_urls: input.image_urls,
    submitted_by: input.submitted_by ?? null,
    phone: input.phone ?? null,
    anonymous: input.anonymous ?? false,
  };

  const { data, error } = await supabase
    .from('complaints')
    .insert(row)
    .select()
    .single();
  if (error) throw error;
  const complaint = data as Complaint;

  // Write the first timeline event.
  await supabase.from('complaint_events').insert({
    complaint_id: complaint.id,
    event_type: 'submitted',
    message: `Complaint filed and routed to ${ai.department} (AI category: ${ai.category}).`,
  });

  return complaint;
}

/**
 * Add a community "support" to a complaint. Increments support_count and
 * writes a timeline event, then re-scores priority (more supporters => higher
 * priority). Returns the updated complaint.
 */
export async function supportComplaint(
  complaintId: string,
  supporterName: string | null
): Promise<Complaint> {
  const { error: supErr } = await supabase.from('supports').insert({
    complaint_id: complaintId,
    supporter_name: supporterName,
  });
  if (supErr) {
    // Unique violation => this named user already supported.
    if (supErr.code === '23505') throw new Error('You already supported this complaint.');
    throw supErr;
  }
  await supabase.rpc('increment_support', { p_complaint_id: complaintId });

  // Re-read and re-score.
  const updated = await fetchComplaintById(complaintId);
  if (!updated) throw new Error('Complaint disappeared after support.');
  await updateStatusOrPriority(updated, {
    event_type: 'supported',
    message: `A citizen supported this complaint (${updated.support_count} supporters total). Priority re-scored.`,
  });
  return updated;
}

/**
 * Update a complaint's status (officer action). Writes a timeline event.
 */
export async function updateComplaintStatus(
  complaintId: string,
  status: Complaint['status'],
  extra?: { officer?: string; resolutionNote?: string; rating?: number }
): Promise<Complaint> {
  const patch: Record<string, unknown> = { status };
  if (extra?.officer) patch.officer = extra.officer;
  if (extra?.resolutionNote) patch.resolution_note = extra.resolutionNote;
  if (extra?.rating != null) patch.officer_rating = extra.rating;
  if (status === 'resolved' || status === 'closed') patch.resolved_at = new Date().toISOString();

  const { data, error } = await supabase
    .from('complaints')
    .update(patch)
    .eq('id', complaintId)
    .select()
    .single();
  if (error) throw error;
  const updated = data as Complaint;

  const messages: Record<string, string> = {
    assigned: `Assigned to ${extra?.officer ?? 'an officer'}.`,
    in_progress: 'Status updated to: In Progress.',
    resolved: `Marked resolved by ${extra?.officer ?? 'officer'}.`,
    closed: 'Complaint closed.',
    rejected: 'Complaint rejected.',
  };
  await supabase.from('complaint_events').insert({
    complaint_id: complaintId,
    event_type: status,
    message: messages[status] ?? `Status changed to ${status}.`,
  });
  return updated;
}

/**
 * Persist a freshly recomputed priority back to the DB and optionally log a
 * timeline event when the level changed (e.g. Low -> High).
 */
export async function updateStatusOrPriority(
  complaint: Complaint,
  event?: { event_type: string; message: string }
): Promise<void> {
  const prio = recomputePriority(complaint);
  const patch: Record<string, unknown> = {
    priority: prio.level,
    priority_score: prio.score,
    severity: prio.severity,
  };
  await supabase.from('complaints').update(patch).eq('id', complaint.id);

  if (event) {
    await supabase.from('complaint_events').insert({
      complaint_id: complaint.id,
      event_type: event.event_type,
      message: event.message,
    });
  } else if (complaint.priority !== prio.level && prio.score > complaint.priority_score) {
    // Priority auto-escalated — log it.
    await supabase.from('complaint_events').insert({
      complaint_id: complaint.id,
      event_type: 'priority_changed',
      message: `Priority auto-escalated from ${complaint.priority} to ${prio.level} (score ${prio.score}).`,
    });
  }
}

/**
 * Re-score every active complaint's priority. Called by the Priority Dashboard
 * "Re-rank now" button and the daily auto re-prioritisation action.
 */
export async function recomputeAllPriorities(): Promise<number> {
  const active = await fetchComplaints();
  let changed = 0;
  for (const c of active) {
    if (c.status === 'resolved' || c.status === 'closed') continue;
    await updateStatusOrPriority(c);
    changed += 1;
  }
  return changed;
}
