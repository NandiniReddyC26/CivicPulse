/**
 * OfficerDashboard — /officer/dashboard
 * Seven stat cards + recent assigned complaints + a small priority chart.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ListTodo, Clock, Loader2 as Spinner, CheckCircle2, AlertTriangle,
  TimerReset, Gauge, ArrowRight, Flame,
} from 'lucide-react';
import { useOfficerAuth } from '../../lib/OfficerAuthContext';
import { listAssignedComplaints, computeStats, priorityQueue } from '../../lib/officerApi';
import type { Complaint, OfficerStats } from '../../lib/types';
import { PageHeader, StatusBadge, PriorityBadge, formatDate, EmptyState } from '../../components/officer/ui';
import { StatCard } from '../../components/officer/StatCard';

export function OfficerDashboard() {
  const { officer } = useOfficerAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [stats, setStats] = useState<OfficerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!officer) return;
    setLoading(true);
    listAssignedComplaints(officer.officer_id, officer.department)
      .then((rows) => {
        setComplaints(rows);
        setStats(computeStats(rows));
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [officer]);

  const queue = useMemo(() => priorityQueue(complaints).slice(0, 5), [complaints]);
  const recent = complaints.slice(0, 6);

  if (loading) return <CenteredSpinner />;
  if (err) return <ErrorBox msg={err} />;

  return (
    <div>
      <PageHeader
        title={`Welcome, ${officer?.full_name.split(' ')[0]}`}
        subtitle={`${officer?.department} department · ${officer?.designation}`}
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        <StatCard icon={<ListTodo className="w-5 h-5" />} label="Assigned Complaints" value={stats?.assigned ?? 0} tone="brand" />
        <StatCard icon={<Clock className="w-5 h-5" />} label="Pending" value={stats?.pending ?? 0} tone="amber" />
        <StatCard icon={<Spinner className="w-5 h-5" />} label="In Progress" value={stats?.inProgress ?? 0} tone="indigo" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Resolved" value={stats?.resolved ?? 0} tone="emerald" />
        <StatCard icon={<AlertTriangle className="w-5 h-5" />} label="Critical" value={stats?.critical ?? 0} tone="rose" />
        <StatCard icon={<TimerReset className="w-5 h-5" />} label="SLA Breaches" value={stats?.slaBreaches ?? 0} tone="orange" />
        <StatCard icon={<Gauge className="w-5 h-5" />} label="Avg Resolution"
          value={stats ? `${stats.avgResolutionHours.toFixed(1)}h` : '0h'} tone="teal" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        {/* Recent assigned */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-slate-900 dark:text-white">Recent Complaints</h2>
            <Link to="/officer/complaints" className="text-sm text-brand-600 dark:text-brand-300 font-semibold flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState icon={<ListTodo className="w-6 h-6" />} title="No complaints assigned yet" hint="New complaints will appear here." />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recent.map((c) => (
                <Link key={c.id} to={`/officer/complaints/${c.id}`}
                  className="flex items-center gap-3 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg transition">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{c.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{c.category} · {c.locality || 'No location'} · {formatDate(c.created_at)}</p>
                  </div>
                  <PriorityBadge priority={c.priority} />
                  <StatusBadge status={c.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* AI priority queue preview */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Flame className="w-5 h-5 text-orange-500" />
            <h2 className="font-display font-bold text-slate-900 dark:text-white">AI Priority Queue</h2>
          </div>
          {queue.length === 0 ? (
            <EmptyState icon={<Flame className="w-6 h-6" />} title="Queue is clear" />
          ) : (
            <ol className="space-y-2">
              {queue.map((c, i) => (
                <motion.li key={c.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                  <Link to={`/officer/complaints/${c.id}`}
                    className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                    <span className="w-6 h-6 rounded-lg bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 text-xs font-bold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{c.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">Score {c.priority_score} · {c.support_count} supports</p>
                    </div>
                    <PriorityBadge priority={c.priority} />
                  </Link>
                </motion.li>
              ))}
            </ol>
          )}
          <Link to="/officer/priority" className="mt-4 block text-center text-sm text-brand-600 dark:text-brand-300 font-semibold">
            Open full queue
          </Link>
        </div>
      </div>
    </div>
  );
}

function CenteredSpinner() {
  return (
    <div className="flex items-center justify-center py-24">
      <Spinner className="w-7 h-7 text-brand-500 animate-spin" />
    </div>
  );
}
function ErrorBox({ msg }: { msg: string }) {
  return (
    <div className="card p-6 text-center text-rose-600 dark:text-rose-400">{msg}</div>
  );
}
