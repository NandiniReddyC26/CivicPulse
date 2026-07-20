/**
 * PriorityQueue.tsx — Continuously re-ranked list of the most urgent complaints.
 * Includes the "auto re-prioritisation" action that re-scores every active
 * complaint (priority rises as complaints age — Module 6).
 */
import { useEffect, useState } from 'react';
import { Flame, RefreshCw, Loader2, TrendingUp, AlertTriangle } from 'lucide-react';
import { fetchComplaints, recomputeAllPriorities } from '../lib/db';
import type { Complaint } from '../lib/types';
import { ComplaintCard } from '../components/ComplaintCard';
import { rankByPriority } from '../lib/priority';

export function PriorityQueue() {
  const [all, setAll] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [msg, setMsg] = useState('');

  async function load() {
    setLoading(true);
    try {
      const list = await fetchComplaints();
      // Re-score locally for display freshness before render.
      const scored = list.map((c) => ({ ...c }));
      setAll(rankByPriority(scored));
    } finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function rerank() {
    setActing(true); setMsg('');
    try {
      const n = await recomputeAllPriorities();
      setMsg(`Re-scored ${n} active complaints. Priority auto-escalated where needed.`);
      await load();
    } catch (e) {
      setMsg(`Error: ${(e as Error).message}`);
    } finally { setActing(false); }
  }

  const active = all.filter((c) => c.status !== 'resolved' && c.status !== 'closed');
  const critical = active.filter((c) => c.priority === 'critical').length;

  return (
    <div className="space-y-5">
      <div className="glass-strong p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="section-title flex items-center gap-2"><Flame className="w-5 h-5 text-rose-400" /> Priority Queue</h2>
          <p className="text-sm text-slate-400 mt-1">
            AI-ranked by severity, sentiment, age, public impact, emergency words, evidence, location risk, and SLA status. {critical} critical.
          </p>
        </div>
        <button onClick={rerank} disabled={acting} className="btn-primary shrink-0">
          {acting ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          Re-rank now
        </button>
      </div>

      {msg && (
        <div className="glass p-3 text-sm text-accent-300 flex items-center gap-2 animate-fade-in">
          <TrendingUp className="w-4 h-4" /> {msg}
        </div>
      )}

      {loading && <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-brand-400" /></div>}

      {!loading && (
        <div className="space-y-3">
          {active.length === 0 && <div className="glass p-10 text-center text-slate-400">No active complaints. Everything is resolved!</div>}
          {active.map((c, i) => <ComplaintCard key={c.id} c={c} rank={i + 1} />)}
        </div>
      )}

      <div className="glass p-5">
        <div className="flex items-center gap-2 mb-3 text-amber-300">
          <AlertTriangle className="w-4 h-4" />
          <h3 className="font-semibold text-sm">How auto re-prioritisation works</h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Every time you press <strong>Re-rank now</strong>, the AI re-scores each active complaint. A complaint that has been ignored for days automatically climbs from Low → Medium → High → Critical based on its age, growing supporter count, and department SLA. Officers get a timeline event each time priority escalates.
        </p>
      </div>
    </div>
  );
}
