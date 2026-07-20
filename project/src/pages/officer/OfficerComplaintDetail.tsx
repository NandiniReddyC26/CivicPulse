/**
 * OfficerComplaintDetail — /officer/complaints/:id
 * Full complaint view with AI summary, map, media, timeline, comments,
 * and all officer actions (accept/reject/start/resolve/transfer/photos/notes).
 */
import { useCallback, useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Loader2, Check, X, Play, RotateCcw, Send,
  Image as ImageIcon, FileText, MapPin, Sparkles, Copy, Clock,
  MessageSquare, Upload, UserCog, ShieldCheck,
} from 'lucide-react';
import { useOfficerAuth } from '../../lib/OfficerAuthContext';
import {
  getComplaint, updateComplaintStatus, updateWorkNotes, addPhotos,
  listEvents, listComments, addComment, duplicateCount, transferComplaint,
} from '../../lib/officerApi';
import type { Complaint, ComplaintEvent, ComplaintComment, ComplaintStatus } from '../../lib/types';
import { StatusBadge, PriorityBadge, formatDateTime, formatDate } from '../../components/officer/ui';
import { ComplaintMap } from '../../components/officer/ComplaintMap';

export function OfficerComplaintDetail() {
  const { id } = useParams<{ id: string }>();
  const { officer } = useOfficerAuth();
  const navigate = useNavigate();
  const [c, setC] = useState<Complaint | null>(null);
  const [events, setEvents] = useState<ComplaintEvent[]>([]);
  const [comments, setComments] = useState<ComplaintComment[]>([]);
  const [dups, setDups] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [workNote, setWorkNote] = useState('');
  const [comment, setComment] = useState('');
  const [transferTo, setTransferTo] = useState('');
  const [showTransfer, setShowTransfer] = useState(false);
  const [photoKind, setPhotoKind] = useState<'before' | 'after'>('before');

  const reload = useCallback(async () => {
    if (!id) return;
    const [row, evs, cms, dc] = await Promise.all([
      getComplaint(id), listEvents(id), listComments(id), duplicateCount(id),
    ]);
    setC(row); setEvents(evs); setComments(cms); setDups(dc);
    setWorkNote(row?.work_notes ?? '');
  }, [id]);

  useEffect(() => {
    setLoading(true);
    reload().catch((e) => setErr(e.message)).finally(() => setLoading(false));
  }, [reload]);

  async function status(status: ComplaintStatus, successNote?: string) {
    if (!id) return;
    setBusy(true);
    try {
      await updateComplaintStatus(id, status, successNote);
      await reload();
    } catch (e) { alert((e as Error).message); }
    finally { setBusy(false); }
  }

  async function saveNotes() {
    if (!id) return;
    setBusy(true);
    try { await updateWorkNotes(id, workNote); } catch (e) { alert((e as Error).message); }
    finally { setBusy(false); }
  }

  async function submitComment() {
    if (!id || !officer || !comment.trim()) return;
    setBusy(true);
    try {
      await addComment(id, officer.full_name, comment.trim());
      setComment('');
      await reload();
    } catch (e) { alert((e as Error).message); }
    finally { setBusy(false); }
  }

  async function onUploadPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    if (!id || !e.target.files?.length) return;
    setBusy(true);
    try {
      // For this demo we store filenames as the "URLs". A real deployment
      // would push these to a Supabase Storage bucket and store public URLs.
      const urls = Array.from(e.target.files).map((f) => `${photoKind}/${f.name}`);
      await addPhotos(id, photoKind, urls);
      await reload();
    } catch (err) { alert((err as Error).message); }
    finally { setBusy(false); e.target.value = ''; }
  }

  async function doTransfer() {
    if (!id || !transferTo.trim() || !officer) return;
    setBusy(true);
    try {
      await transferComplaint(id, transferTo.trim(), officer.department);
      setShowTransfer(false);
      navigate('/officer/complaints');
    } catch (e) { alert((e as Error).message); }
    finally { setBusy(false); }
  }

  if (loading) return <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-brand-500 animate-spin" /></div>;
  if (err) return <div className="card p-6 text-center text-rose-600">{err}</div>;
  if (!c) return <div className="card p-6 text-center text-slate-500">Complaint not found.</div>;

  return (
    <div>
      <Link to="/officer/complaints" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to complaints
      </Link>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main column */}
        <div className="flex-1 min-w-0 space-y-6">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <StatusBadge status={c.status} />
              <PriorityBadge priority={c.priority} />
              <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{c.category}</span>
              <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-500">{c.department}</span>
            </div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">{c.title}</h1>
            <p className="text-sm font-mono text-slate-400 mt-1">ID: {c.id}</p>
            <p className="text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">{c.description || 'No description provided.'}</p>

            <div className="grid sm:grid-cols-2 gap-3 mt-5 text-sm">
              <InfoRow icon={<MapPin className="w-4 h-4" />} label="Location"
                value={c.address || c.locality || `${c.lat ?? '—'}, ${c.lng ?? '—'}`} />
              <InfoRow icon={<Clock className="w-4 h-4" />} label="Submitted" value={formatDate(c.created_at)} />
              <InfoRow icon={<Copy className="w-4 h-4" />} label="Duplicates" value={`${dups} similar`} />
              <InfoRow icon={<UserCog className="w-4 h-4" />} label="Assigned to" value={c.officer || 'Unassigned'} />
            </div>
          </motion.div>

          {/* AI insights */}
          <Section icon={<Sparkles className="w-5 h-5 text-brand-500" />} title="AI Analysis">
            <div className="grid sm:grid-cols-3 gap-3 mb-3">
              <AiTile label="Priority" value={c.priority} />
              <AiTile label="Sentiment" value={c.sentiment} />
              <AiTile label="Severity" value={c.severity} />
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{c.summary || 'AI summary not available.'}</p>
            {c.keywords.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {c.keywords.map((k) => <span key={k} className="badge bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300">{k}</span>)}
              </div>
            )}
          </Section>

          {/* Map */}
          <Section icon={<MapPin className="w-5 h-5 text-brand-500" />} title="Location">
            <ComplaintMap lat={c.lat} lng={c.lng} address={c.address} />
          </Section>

          {/* Media + attachments */}
          <Section icon={<ImageIcon className="w-5 h-5 text-brand-500" />} title="Images & Attachments">
            {c.image_urls.length === 0 ? (
              <p className="text-sm text-slate-400">No citizen-uploaded media.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {c.image_urls.map((url) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer"
                    className="aspect-square rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center text-slate-400 hover:ring-2 hover:ring-brand-500">
                    <ImageIcon className="w-6 h-6" />
                  </a>
                ))}
              </div>
            )}
          </Section>

          {/* Officer evidence uploads */}
          <Section icon={<Upload className="w-5 h-5 text-brand-500" />} title="Evidence (Before / After Photos)">
            <div className="flex items-center gap-2 mb-3">
              {(['before', 'after'] as const).map((k) => (
                <button key={k} onClick={() => setPhotoKind(k)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                    photoKind === k ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}>
                  {k === 'before' ? 'Before' : 'After'}
                </button>
              ))}
              <label className="btn-ghost !py-1.5 cursor-pointer">
                <Upload className="w-4 h-4" /> Upload {photoKind} photos
                <input type="file" accept="image/*" multiple className="hidden" onChange={onUploadPhotos} />
              </label>
            </div>
            {c.before_photos?.length > 0 && (
              <PhotoRow label="Before" urls={c.before_photos} />
            )}
            {c.after_photos?.length > 0 && (
              <PhotoRow label="After" urls={c.after_photos} />
            )}
          </Section>

          {/* Work notes */}
          <Section icon={<FileText className="w-5 h-5 text-brand-500" />} title="Work Notes">
            <textarea className="input min-h-[100px]" placeholder="Internal notes about this complaint…"
              value={workNote} onChange={(e) => setWorkNote(e.target.value)} />
            <button onClick={saveNotes} disabled={busy} className="btn-primary mt-2 !py-2">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Save Notes
            </button>
          </Section>

          {/* Timeline */}
          <Section icon={<Clock className="w-5 h-5 text-brand-500" />} title="Timeline">
            <ol className="relative border-l-2 border-slate-100 dark:border-slate-800 ml-2 space-y-4">
              {events.map((e) => (
                <li key={e.id} className="ml-4">
                  <span className="absolute -left-[7px] w-3 h-3 rounded-full bg-brand-500 mt-1.5" />
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{e.message}</p>
                  <p className="text-xs text-slate-400">{formatDateTime(e.created_at)}</p>
                </li>
              ))}
            </ol>
          </Section>

          {/* Comments */}
          <Section icon={<MessageSquare className="w-5 h-5 text-brand-500" />} title="Comments">
            <div className="space-y-3 mb-3">
              {comments.length === 0 ? <p className="text-sm text-slate-400">No comments yet.</p> :
                comments.map((cm) => (
                  <div key={cm.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/40 p-3">
                    <p className="text-sm text-slate-800 dark:text-slate-200">{cm.body}</p>
                    <p className="text-xs text-slate-400 mt-1">{cm.author} · {formatDateTime(cm.created_at)}</p>
                  </div>
                ))}
            </div>
            <div className="flex gap-2">
              <input className="input flex-1" placeholder="Add a comment…" value={comment} onChange={(e) => setComment(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitComment()} />
              <button onClick={submitComment} disabled={busy} className="btn-primary !py-2"><Send className="w-4 h-4" /></button>
            </div>
          </Section>
        </div>

        {/* Action rail */}
        <div className="w-full lg:w-80 shrink-0 space-y-4">
          <div className="card p-5 lg:sticky lg:top-20">
            <h2 className="font-display font-bold text-slate-900 dark:text-white mb-4">Officer Actions</h2>
            <div className="grid grid-cols-2 gap-2">
              <ActBtn disabled={c.status !== 'assigned'} busy={busy} onClick={() => status('accepted')} icon={<Check className="w-4 h-4" />}>Accept</ActBtn>
              <ActBtn disabled={c.status !== 'assigned'} busy={busy} onClick={() => status('rejected')} icon={<X className="w-4 h-4" />} danger>Reject</ActBtn>
              <ActBtn disabled={c.status !== 'accepted'} busy={busy} onClick={() => status('in_progress')} icon={<Play className="w-4 h-4" />}>Start Work</ActBtn>
              <ActBtn disabled={c.status !== 'in_progress'} busy={busy} onClick={() => status('resolved')} icon={<RotateCcw className="w-4 h-4" />}>Resolve</ActBtn>
            </div>

            {/* Resolve with note */}
            {c.status === 'in_progress' && (
              <div className="mt-3">
                <input className="input mb-2" placeholder="Resolution note (optional)" value={note}
                  onChange={(e) => setNote(e.target.value)} />
              </div>
            )}

            <button onClick={() => setShowTransfer((s) => !s)} className="btn-ghost w-full mt-3 !py-2">
              <ShieldCheck className="w-4 h-4" /> Transfer Complaint
            </button>
            {showTransfer && (
              <div className="mt-2 flex gap-2">
                <input className="input flex-1" placeholder="New Officer ID" value={transferTo} onChange={(e) => setTransferTo(e.target.value)} />
                <button onClick={doTransfer} disabled={busy || !transferTo.trim()} className="btn-primary !py-2">Go</button>
              </div>
            )}

            {/* Citizen details */}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-semibold uppercase text-slate-400 mb-2">Citizen Details</h3>
              {c.anonymous ? (
                <p className="text-sm text-slate-400">Submitted anonymously</p>
              ) : (
                <div className="text-sm space-y-1">
                  <p className="text-slate-700 dark:text-slate-200">{c.submitted_by || '—'}</p>
                  <p className="text-slate-500">{c.phone || 'No phone'}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h2 className="font-display font-bold text-slate-900 dark:text-white">{title}</h2>
      </div>
      {children}
    </div>
  );
}
function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="text-slate-400 mt-0.5">{icon}</span>
      <div>
        <p className="text-xs text-slate-400">{label}</p>
        <p className="text-slate-700 dark:text-slate-200">{value}</p>
      </div>
    </div>
  );
}
function AiTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/40 p-3 text-center">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="font-semibold capitalize text-slate-800 dark:text-slate-100 mt-0.5">{value}</p>
    </div>
  );
}
function ActBtn({ icon, children, onClick, disabled, busy, danger }: {
  icon: React.ReactNode; children: React.ReactNode; onClick: () => void; disabled?: boolean; busy?: boolean; danger?: boolean;
}) {
  return (
    <button onClick={onClick} disabled={disabled || busy}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed ${
        danger ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50'
               : 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-900/50'
      }`}>
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : icon} {children}
    </button>
  );
}
function PhotoRow({ label, urls }: { label: string; urls: string[] }) {
  return (
    <div className="mb-3">
      <p className="text-xs text-slate-400 mb-1.5">{label}</p>
      <div className="flex flex-wrap gap-2">
        {urls.map((u) => (
          <div key={u} className="w-20 h-20 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 text-xs text-center px-1 break-all">
            {u.split('/').pop()}
          </div>
        ))}
      </div>
    </div>
  );
}
