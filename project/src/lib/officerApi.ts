/**
 * officerApi.ts — data-access functions the Officer UI uses.
 * These stand in for the requested REST endpoints by going straight
 * through the Supabase JS client (RLS enforces ownership on the server).
 *
 * Maps to the spec's endpoints:
 *   GET  /officer/profile          -> useOfficerAuth().officer
 *   PUT  /officer/profile          -> useOfficerAuth().updateOfficerProfile()
 *   GET  /officer/complaints       -> listAssignedComplaints()
 *   GET  /officer/complaints/:id   -> getComplaint()
 *   PUT  /officer/complaints/status -> updateComplaintStatus()
 *   (+ comments, events, photo uploads, stats, priority queue)
 */
import { supabase } from './supabase';
import type { Complaint, ComplaintComment, ComplaintEvent, ComplaintStatus, OfficerStats } from './types';

/** List complaints assigned to this officer (by officer_id) or to their dept. */
export async function listAssignedComplaints(officerId: string, department: string): Promise<Complaint[]> {
  const { data, error } = await supabase
    .from('complaints')
    .select('*')
    .or(`officer.eq.${officerId},department.eq.${department}`)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as Complaint[]) ?? [];
}

export async function getComplaint(id: string): Promise<Complaint | null> {
  const { data, error } = await supabase
    .from('complaints')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as Complaint | null;
}

/** Update a complaint's status and log an event + return the refreshed row. */
export async function updateComplaintStatus(
  id: string,
  status: ComplaintStatus,
  note?: string,
): Promise<Complaint> {
  const patch: Record<string, unknown> = { status, updated_at: new Date().toISOString() };
  if (status === 'in_progress') patch.accepted_at = new Date().toISOString();
  if (status === 'resolved') {
    patch.resolved_at = new Date().toISOString();
    if (note) patch.resolution_note = note;
  }

  const { data, error } = await supabase
    .from('complaints')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);

  // Log a timeline event so the history stays auditable.
  const messages: Record<ComplaintStatus, string> = {
    submitted: 'Complaint re-submitted',
    assigned: 'Complaint assigned',
    accepted: 'Complaint accepted by officer',
    rejected: 'Complaint rejected by officer',
    in_progress: 'Work started on complaint',
    resolved: note ? `Complaint resolved — ${note}` : 'Complaint marked as resolved',
    verified: 'Resolution verified',
  };
  await supabase.from('complaint_events').insert({
    complaint_id: id,
    event_type: status,
    message: messages[status] ?? `Status updated to ${status}`,
  });

  return data as Complaint;
}

/** Transfer a complaint to another officer (by officer_id) and re-assign dept. */
export async function transferComplaint(id: string, newOfficerId: string, department: string): Promise<void> {
  const { error } = await supabase
    .from('complaints')
    .update({ officer: newOfficerId, department, status: 'assigned', updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
  await supabase.from('complaint_events').insert({
    complaint_id: id,
    event_type: 'transferred',
    message: `Complaint transferred to officer ${newOfficerId}`,
  });
}

/** Append a work note (overwrites the single work_notes field for simplicity). */
export async function updateWorkNotes(id: string, notes: string): Promise<void> {
  const { error } = await supabase
    .from('complaints')
    .update({ work_notes: notes, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

/** Push before/after photo URLs onto the complaint's array columns. */
export async function addPhotos(id: string, kind: 'before' | 'after', urls: string[]): Promise<void> {
  if (!urls.length) return;
  const col = kind === 'before' ? 'before_photos' : 'after_photos';
  const { data, error } = await supabase
    .from('complaints')
    .select(`${col}`)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const row = data as Record<string, string[] | null> | null;
  const existing = row?.[col] ?? [];
  const { error: upErr } = await supabase
    .from('complaints')
    .update({ [col]: [...existing, ...urls], updated_at: new Date().toISOString() })
    .eq('id', id);
  if (upErr) throw new Error(upErr.message);
  await supabase.from('complaint_events').insert({
    complaint_id: id,
    event_type: kind === 'before' ? 'before_photos' : 'after_photos',
    message: `${urls.length} ${kind} photo(s) uploaded`,
  });
}

export async function listEvents(complaintId: string): Promise<ComplaintEvent[]> {
  const { data, error } = await supabase
    .from('complaint_events')
    .select('*')
    .eq('complaint_id', complaintId)
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data as ComplaintEvent[]) ?? [];
}

export async function listComments(complaintId: string): Promise<ComplaintComment[]> {
  const { data, error } = await supabase
    .from('complaint_comments')
    .select('*')
    .eq('complaint_id', complaintId)
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data as ComplaintComment[]) ?? [];
}

export async function addComment(complaintId: string, author: string, body: string): Promise<void> {
  const { error } = await supabase.from('complaint_comments').insert({
    complaint_id: complaintId, author, body,
  });
  if (error) throw new Error(error.message);
}

/** Count duplicates (complaints sharing this one as master or marked duplicate_of). */
export async function duplicateCount(complaintId: string): Promise<number> {
  const { count, error } = await supabase
    .from('complaints')
    .select('id', { count: 'exact', head: true })
    .or(`master_id.eq.${complaintId},duplicate_of.eq.${complaintId}`);
  if (error) return 0;
  return count ?? 0;
}

/** Compute the seven dashboard stat cards from the officer's complaint list. */
export function computeStats(complaints: Complaint[]): OfficerStats {
  const now = Date.now();
  let assigned = complaints.length;
  let pending = 0, inProgress = 0, resolved = 0, critical = 0, slaBreaches = 0;
  let resolutionMsSum = 0, resolutionCount = 0;

  for (const c of complaints) {
    if (['submitted', 'assigned', 'accepted'].includes(c.status)) pending++;
    if (c.status === 'in_progress') inProgress++;
    if (['resolved', 'verified'].includes(c.status)) resolved++;
    if (c.priority === 'critical') critical++;
    // SLA breach: an open complaint past its sla_due_at (we treat created_at+72h as default SLA).
    const sla = c.sla_due_at ? new Date(c.sla_due_at).getTime() : new Date(c.created_at).getTime() + 72 * 3600 * 1000;
    if (!['resolved', 'verified'].includes(c.status) && sla < now) slaBreaches++;
    if (c.resolved_at && c.created_at) {
      resolutionMsSum += new Date(c.resolved_at).getTime() - new Date(c.created_at).getTime();
      resolutionCount++;
    }
  }
  const avgResolutionHours = resolutionCount ? (resolutionMsSum / resolutionCount) / 3600000 : 0;
  return { assigned, pending, inProgress, resolved, critical, slaBreaches, avgResolutionHours };
}

/** Priority queue = complaints not yet resolved, sorted by priority_score desc. */
export function priorityQueue(complaints: Complaint[]): Complaint[] {
  const rank: Record<Complaint['priority'], number> = { critical: 4, high: 3, medium: 2, low: 1 };
  return complaints
    .filter((c) => !['resolved', 'verified'].includes(c.status))
    .sort((a, b) =>
      (rank[b.priority] - rank[a.priority]) ||
      (b.priority_score - a.priority_score)
    );
}
