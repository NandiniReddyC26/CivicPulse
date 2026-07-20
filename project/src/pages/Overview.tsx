/**
 * Overview.tsx — Dashboard landing page with KPIs + recent complaints.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, Flame, CheckCircle2, Users, TrendingUp, AlertTriangle,
  ArrowRight, Sparkles, Bot, Activity,
} from 'lucide-react';
import { fetchComplaints } from '../lib/db';
import type { Complaint } from '../lib/types';
import { ComplaintCard } from '../components/ComplaintCard';
import { PriorityBadge } from '../components/Badges';

function Stat({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  return (
    <div className="glass p-5 flex items-center gap-4 animate-slide-up">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <div className="text-2xl font-display font-extrabold text-white">{value}</div>
        <div className="text-xs text-slate-400">{label}</div>
      </div>
    </div>
  );
}

export function Overview() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchComplaints()
      .then(setComplaints)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const total = complaints.length;
  const critical = complaints.filter((c) => c.priority === 'critical').length;
  const resolved = complaints.filter((c) => c.status === 'resolved' || c.status === 'closed').length;
  const totalSupport = complaints.reduce((s, c) => s + c.support_count, 0);
  const recent = complaints.slice(0, 6);
  const topPriority = [...complaints].sort((a, b) => b.priority_score - a.priority_score).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="glass-strong p-6 lg:p-8 relative overflow-hidden animate-fade-in">
        <div className="absolute -top-12 -right-12 w-64 h-64 rounded-full bg-brand-500/10 blur-3xl" />
        <div className="absolute -bottom-16 -left-10 w-64 h-64 rounded-full bg-accent-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 text-brand-300 text-xs font-semibold mb-2">
            <Sparkles className="w-4 h-4" /> AI-POWERED CIVIC GRIEVANCE PLATFORM
          </div>
          <h1 className="font-display text-3xl lg:text-4xl font-extrabold text-white leading-tight">
            Smarter complaints.<br className="hidden sm:block" /> Faster resolutions.
          </h1>
          <p className="text-slate-300 mt-3 max-w-2xl text-sm lg:text-base">
            CivicPulse AI understands every complaint, detects duplicates, predicts priority, and routes issues to the right department — all in real time, right in your browser.
          </p>
          <div className="flex flex-wrap gap-3 mt-5">
            <Link to="/submit" className="btn-primary">
              <FileText className="w-4 h-4" /> Report a Complaint
            </Link>
            <Link to="/priority" className="btn-ghost">
              <Flame className="w-4 h-4" /> View Priority Queue
            </Link>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={FileText} label="Total Complaints" value={total} color="bg-brand-500/20 text-brand-300" />
        <Stat icon={AlertTriangle} label="Critical Priority" value={critical} color="bg-rose-500/20 text-rose-300" />
        <Stat icon={CheckCircle2} label="Resolved" value={resolved} color="bg-accent-500/20 text-accent-300" />
        <Stat icon={Users} label="Community Supports" value={totalSupport} color="bg-amber-500/20 text-amber-300" />
      </div>

      {error && <div className="glass p-4 text-rose-300 text-sm">Error loading complaints: {error}</div>}

      {/* Two columns: top priority + recent */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-title flex items-center gap-2"><Flame className="w-5 h-5 text-rose-400" /> Top Priority</h2>
            <Link to="/priority" className="text-xs text-brand-300 hover:text-brand-200 flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {loading && [0,1,2].map((i) => <div key={i} className="glass h-24 animate-pulse" />)}
            {!loading && topPriority.length === 0 && <div className="glass p-6 text-slate-400 text-sm">No complaints yet.</div>}
            {topPriority.map((c, i) => (
              <Link key={c.id} to={`/complaint/${c.id}`} className="glass p-4 flex items-center gap-3 hover:border-brand-500/40 transition group">
                <div className="w-8 h-8 rounded-lg bg-brand-500/20 text-brand-300 border border-brand-500/40 flex items-center justify-center font-display font-extrabold text-sm">{i+1}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-white truncate group-hover:text-brand-300">{c.title}</div>
                  <div className="text-xs text-slate-400 truncate">{c.locality} · {c.department}</div>
                </div>
                <PriorityBadge level={c.priority} score={c.priority_score} />
              </Link>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-title flex items-center gap-2"><Activity className="w-5 h-5 text-brand-400" /> Recent Complaints</h2>
            <Link to="/complaints" className="text-xs text-brand-300 hover:text-brand-200 flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {loading && [0,1,2].map((i) => <div key={i} className="glass h-24 animate-pulse" />)}
            {!loading && recent.length === 0 && <div className="glass p-6 text-slate-400 text-sm">No complaints yet.</div>}
            {recent.map((c) => <ComplaintCard key={c.id} c={c} />)}
          </div>
        </section>
      </div>

      {/* AI feature strip */}
      <section className="glass p-6">
        <div className="flex items-center gap-2 mb-4">
          <Bot className="w-5 h-5 text-accent-400" />
          <h2 className="section-title">AI Modules Running</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { t: 'Complaint Understanding', d: 'BERT-style NLP classifies category, sentiment, severity, and intent.', icon: Sparkles },
            { t: 'Duplicate Detection', d: 'TF-IDF cosine similarity + GPS distance prevent repeat complaints.', icon: TrendingUp },
            { t: 'Priority Prediction', d: 'Weighted scoring across 8 signals auto-ranks what matters most.', icon: Flame },
            { t: 'Smart Department Routing', d: 'Auto-assigns each complaint to the correct civic department.', icon: ArrowRight },
            { t: 'Complaint Summarization', d: 'Extractive 2-line summaries so officers skip 1000-word essays.', icon: FileText },
            { t: 'Sentiment Analysis', d: 'Detects angry, frustrated, urgent, neutral, and positive tone.', icon: Activity },
          ].map((m) => (
            <div key={m.t} className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
              <m.icon className="w-5 h-5 text-brand-300 mb-2" />
              <div className="font-semibold text-white text-sm">{m.t}</div>
              <div className="text-xs text-slate-400 mt-1 leading-relaxed">{m.d}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
