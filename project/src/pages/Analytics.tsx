/**
 * Analytics.tsx — Charts & insights dashboard built with Recharts.
 * Shows complaints per department, status distribution, priority breakdown,
 * monthly trend, and top localities.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area, CartesianGrid,
} from 'recharts';
import { Loader2, BarChart3, TrendingUp, PieChart as PieIcon } from 'lucide-react';
import { fetchComplaints } from '../lib/db';
import type { Complaint, PriorityLevel } from '../lib/types';

const PRIORITY_COLORS: Record<PriorityLevel, string> = {
  critical: '#fb7185', high: '#fb923c', medium: '#fbbf24', low: '#38bdf8', very_low: '#94a3b8',
};
const STATUS_COLORS: Record<string, string> = {
  submitted: '#38bdf8', assigned: '#a78bfa', in_progress: '#fbbf24',
  resolved: '#10b981', closed: '#64748b', rejected: '#fb7185',
};
const DEPT_COLORS = ['#2f7ff5', '#10b981', '#fbbf24', '#fb923c', '#a78bfa', '#fb7185', '#38bdf8', '#34d399', '#f472b6', '#94a3b8', '#facc15'];

function ChartCard({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="glass p-5">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-brand-300" />
        <h3 className="font-semibold text-white text-sm">{title}</h3>
      </div>
      {children}
    </div>
  );
}

export function Analytics() {
  const [all, setAll] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchComplaints().then(setAll).finally(() => setLoading(false)); }, []);

  const byDepartment = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of all) map[c.department] = (map[c.department] || 0) + 1;
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [all]);

  const byPriority = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of all) map[c.priority] = (map[c.priority] || 0) + 1;
    return (['critical', 'high', 'medium', 'low', 'very_low'] as PriorityLevel[])
      .filter((p) => map[p]).map((p) => ({ name: p.replace('_', ' '), value: map[p], key: p }));
  }, [all]);

  const byStatus = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of all) map[c.status] = (map[c.status] || 0) + 1;
    return Object.entries(map).map(([name, value]) => ({ name: name.replace('_', ' '), value, key: name }));
  }, [all]);

  const monthly = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of all) {
      const d = new Date(c.created_at);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      map[k] = (map[k] || 0) + 1;
    }
    return Object.entries(map).sort().map(([name, value]) => ({ name, value }));
  }, [all]);

  const topLocalities = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of all) if (c.locality) map[c.locality] = (map[c.locality] || 0) + 1;
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, value]) => ({ name, value }));
  }, [all]);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-brand-400" /></div>;

  if (all.length === 0) {
    return <div className="glass p-10 text-center text-slate-400">No complaints yet. Analytics will appear once complaints are filed.</div>;
  }

  return (
    <div className="space-y-5">
      <div className="glass-strong p-5">
        <h2 className="section-title flex items-center gap-2"><BarChart3 className="w-5 h-5 text-brand-300" /> Analytics Dashboard</h2>
        <p className="text-sm text-slate-400 mt-1">{all.length} total complaints analysed by the AI engine.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <ChartCard title="Complaints per Department" icon={BarChart3}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byDepartment} layout="vertical" margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis type="number" stroke="#64748b" fontSize={11} />
              <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={11} width={120} tick={{ fill: '#cbd5e1' }} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#e2e8f0' }} />
              <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                {byDepartment.map((_, i) => <Cell key={i} fill={DEPT_COLORS[i % DEPT_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Priority Distribution" icon={PieIcon}>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={byPriority} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} innerRadius={50} paddingAngle={3}>
                {byPriority.map((p) => <Cell key={p.key} fill={PRIORITY_COLORS[p.key as PriorityLevel]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#e2e8f0' }} />
              <Legend wrapperStyle={{ fontSize: 12, color: '#cbd5e1' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Status Breakdown" icon={PieIcon}>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={byStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} paddingAngle={3}>
                {byStatus.map((s) => <Cell key={s.key} fill={STATUS_COLORS[s.key] ?? '#64748b'} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#e2e8f0' }} />
              <Legend wrapperStyle={{ fontSize: 12, color: '#cbd5e1' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Monthly Trend" icon={TrendingUp}>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={monthly} margin={{ left: 0, right: 10, top: 10 }}>
              <defs>
                <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2f7ff5" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#2f7ff5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#e2e8f0' }} />
              <Area type="monotone" dataKey="value" stroke="#2f7ff5" strokeWidth={2} fill="url(#g)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {topLocalities.length > 0 && (
        <ChartCard title="Top Affected Localities" icon={BarChart3}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={topLocalities} margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={11} tick={{ fill: '#cbd5e1' }} />
              <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#e2e8f0' }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
    </div>
  );
}
