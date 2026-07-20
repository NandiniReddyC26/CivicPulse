/**
 * OfficerAnalytics — /officer/analytics
 * Charts: status breakdown (pie), resolutions over time (area), priority mix.
 */
import { useEffect, useMemo, useState } from 'react';
import { Loader2, BarChart3 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useOfficerAuth } from '../../lib/OfficerAuthContext';
import { listAssignedComplaints } from '../../lib/officerApi';
import type { Complaint } from '../../lib/types';
import { PageHeader, EmptyState } from '../../components/officer/ui';

const COLORS = ['#3385fc', '#f59e0b', '#6366f1', '#10b981', '#f43f5e', '#14b8a6', '#94a3b8'];

export function OfficerAnalytics() {
  const { officer } = useOfficerAuth();
  const [rows, setRows] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!officer) return;
    listAssignedComplaints(officer.officer_id, officer.department)
      .then(setRows).finally(() => setLoading(false));
  }, [officer]);

  const statusData = useMemo(() => {
    const map = new Map<string, number>();
    rows.forEach((c) => map.set(c.status, (map.get(c.status) ?? 0) + 1));
    return Array.from(map, ([name, value]) => ({ name: name.replace('_', ' '), value }));
  }, [rows]);

  const trendData = useMemo(() => {
    const days: Record<string, { date: string; resolved: number; submitted: number }> = {};
    const fmt = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      days[fmt(d)] = { date: fmt(d), resolved: 0, submitted: 0 };
    }
    rows.forEach((c) => {
      const s = fmt(new Date(c.created_at));
      if (days[s]) days[s].submitted++;
      if (c.resolved_at) { const r = fmt(new Date(c.resolved_at)); if (days[r]) days[r].resolved++; }
    });
    return Object.values(days);
  }, [rows]);

  if (loading) return <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-brand-500 animate-spin" /></div>;

  return (
    <div>
      <PageHeader title="Analytics" subtitle="Your complaint handling performance over the last 14 days." />
      {rows.length === 0 ? (
        <div className="card"><EmptyState icon={<BarChart3 className="w-6 h-6" />} title="No data yet" hint="Analytics appear once complaints are assigned." /></div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card p-5">
            <h2 className="font-display font-bold text-slate-900 dark:text-white mb-4">Status Breakdown</h2>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                  {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-5">
            <h2 className="font-display font-bold text-slate-900 dark:text-white mb-4">Submissions vs Resolutions</h2>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3385fc" stopOpacity={0.4} /><stop offset="100%" stopColor="#3385fc" stopOpacity={0} /></linearGradient>
                  <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.4} /><stop offset="100%" stopColor="#10b981" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip />
                <Area type="monotone" dataKey="submitted" stroke="#3385fc" fill="url(#g1)" />
                <Area type="monotone" dataKey="resolved" stroke="#10b981" fill="url(#g2)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
