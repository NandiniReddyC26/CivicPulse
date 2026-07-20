/**
 * OfficerComplaints — /officer/complaints
 * Table of complaints assigned to the logged-in officer, with filters and actions.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ListTodo, Search, Eye, Loader2, Check, X, Play, RotateCcw } from 'lucide-react';
import { useOfficerAuth } from '../../lib/OfficerAuthContext';
import { listAssignedComplaints, updateComplaintStatus } from '../../lib/officerApi';
import type { Complaint, ComplaintStatus } from '../../lib/types';
import { PageHeader, StatusBadge, PriorityBadge, formatDate, EmptyState } from '../../components/officer/ui';

const FILTERS: { key: string; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'resolved', label: 'Resolved' },
];

export function OfficerComplaints() {
  const { officer } = useOfficerAuth();
  const [rows, setRows] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    if (!officer) return;
    setLoading(true);
    try {
      setRows(await listAssignedComplaints(officer.officer_id, officer.department));
    } catch (e) { setErr((e as Error).message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [officer]);

  const filtered = useMemo(() => {
    let list = rows;
    if (filter === 'pending') list = list.filter((c) => ['submitted', 'assigned', 'accepted'].includes(c.status));
    else if (filter === 'in_progress') list = list.filter((c) => c.status === 'in_progress');
    else if (filter === 'resolved') list = list.filter((c) => ['resolved', 'verified'].includes(c.status));
    if (q.trim()) {
      const s = q.toLowerCase();
      list = list.filter((c) => c.title.toLowerCase().includes(s) || c.id.toLowerCase().includes(s) || c.category.toLowerCase().includes(s));
    }
    return list;
  }, [rows, filter, q]);

  async function act(id: string, status: ComplaintStatus) {
    setBusyId(id);
    try {
      await updateComplaintStatus(id, status);
      await load();
    } catch (e) { alert((e as Error).message); }
    finally { setBusyId(null); }
  }

  return (
    <div>
      <PageHeader title="Assigned Complaints" subtitle="Complaints routed to you or your department." />

      <div className="card p-4 mb-4 flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input className="input pl-10" placeholder="Search by title, ID, category…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex gap-1.5">
          {FILTERS.map((f) => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                filter === f.key
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-7 h-7 text-brand-500 animate-spin" /></div>
        ) : err ? (
          <div className="p-6 text-center text-rose-600">{err}</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<ListTodo className="w-6 h-6" />} title="No complaints match" hint="Try a different filter or search." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Complaint ID</th>
                  <th className="text-left font-semibold px-4 py-3">Title</th>
                  <th className="text-left font-semibold px-4 py-3">Category</th>
                  <th className="text-left font-semibold px-4 py-3">Priority</th>
                  <th className="text-left font-semibold px-4 py-3">Status</th>
                  <th className="text-left font-semibold px-4 py-3">Submitted</th>
                  <th className="text-left font-semibold px-4 py-3">Location</th>
                  <th className="text-right font-semibold px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((c) => (
                  <motion.tr key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{c.id.slice(0, 8)}</td>
                    <td className="px-4 py-3 max-w-xs">
                      <Link to={`/officer/complaints/${c.id}`} className="font-medium text-slate-900 dark:text-white hover:text-brand-600 dark:hover:text-brand-300 truncate block">
                        {c.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{c.category}</td>
                    <td className="px-4 py-3"><PriorityBadge priority={c.priority} /></td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(c.created_at)}</td>
                    <td className="px-4 py-3 text-slate-500 max-w-[160px] truncate">{c.locality || c.address || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <IconLink to={`/officer/complaints/${c.id}`} title="View"><Eye className="w-4 h-4" /></IconLink>
                        {c.status === 'assigned' && <IconBtn title="Accept" busy={busyId === c.id} onClick={() => act(c.id, 'accepted')}><Check className="w-4 h-4" /></IconBtn>}
                        {c.status === 'assigned' && <IconBtn title="Reject" busy={busyId === c.id} onClick={() => act(c.id, 'rejected')}><X className="w-4 h-4" /></IconBtn>}
                        {c.status === 'accepted' && <IconBtn title="Start Work" busy={busyId === c.id} onClick={() => act(c.id, 'in_progress')}><Play className="w-4 h-4" /></IconBtn>}
                        {c.status === 'in_progress' && <IconBtn title="Resolve" busy={busyId === c.id} onClick={() => act(c.id, 'resolved')}><RotateCcw className="w-4 h-4" /></IconBtn>}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function IconLink({ to, title, children }: { to: string; title: string; children: React.ReactNode }) {
  return (
    <Link to={to} title={title}
      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand-600">
      {children}
    </Link>
  );
}
function IconBtn({ title, onClick, busy, children }: { title: string; onClick: () => void; busy?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} disabled={busy} title={title}
      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand-600 disabled:opacity-50">
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : children}
    </button>
  );
}
