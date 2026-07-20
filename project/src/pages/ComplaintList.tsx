/**
 * ComplaintList.tsx — All complaints with search + filter sidebar.
 */
import { useEffect, useMemo, useState } from 'react';
import { Search, Filter, Loader2, SlidersHorizontal } from 'lucide-react';
import { fetchComplaints } from '../lib/db';
import type { Complaint, PriorityLevel, ComplaintStatus } from '../lib/types';
import { ComplaintCard } from '../components/ComplaintCard';
import { CATEGORY_LABELS, CATEGORY_MODEL } from '../lib/classifier';

const PRIORITIES: PriorityLevel[] = ['critical', 'high', 'medium', 'low', 'very_low'];
const STATUSES: ComplaintStatus[] = ['submitted', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected'];

export function ComplaintList() {
  const [all, setAll] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [priority, setPriority] = useState<PriorityLevel | 'all'>('all');
  const [status, setStatus] = useState<ComplaintStatus | 'all'>('all');
  const [category, setCategory] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => { fetchComplaints().then(setAll).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);

  const filtered = useMemo(() => {
    return all.filter((c) => {
      if (priority !== 'all' && c.priority !== priority) return false;
      if (status !== 'all' && c.status !== status) return false;
      if (category !== 'all' && c.category !== category) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${c.title} ${c.description} ${c.locality} ${c.department} ${c.keywords.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [all, priority, status, category, query]);

  const FilterPanel = (
    <div className="space-y-5">
      <div>
        <div className="label">Priority</div>
        <div className="flex flex-wrap gap-1.5">
          <Chip active={priority === 'all'} onClick={() => setPriority('all')}>All</Chip>
          {PRIORITIES.map((p) => <Chip key={p} active={priority === p} onClick={() => setPriority(p)}>{p.replace('_', ' ')}</Chip>)}
        </div>
      </div>
      <div>
        <div className="label">Status</div>
        <div className="flex flex-wrap gap-1.5">
          <Chip active={status === 'all'} onClick={() => setStatus('all')}>All</Chip>
          {STATUSES.map((s) => <Chip key={s} active={status === s} onClick={() => setStatus(s)}>{s.replace('_', ' ')}</Chip>)}
        </div>
      </div>
      <div>
        <div className="label">Category</div>
        <div className="flex flex-wrap gap-1.5">
          <Chip active={category === 'all'} onClick={() => setCategory('all')}>All</Chip>
          {CATEGORY_MODEL.map((m) => <Chip key={m.category} active={category === m.category} onClick={() => setCategory(m.category)}>{CATEGORY_LABELS[m.category]}</Chip>)}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input className="input pl-10" placeholder="Search title, description, locality, keywords…"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <button onClick={() => setShowFilters((v) => !v)} className="btn-ghost lg:hidden">
          <SlidersHorizontal className="w-4 h-4" /> Filters
        </button>
      </div>

      <div className="grid lg:grid-cols-[260px_1fr] gap-5">
        <aside className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
          <div className="glass p-5 sticky top-4">
            <div className="flex items-center gap-2 mb-4">
              <Filter className="w-4 h-4 text-brand-300" />
              <h3 className="font-semibold text-white">Filters</h3>
            </div>
            {FilterPanel}
          </div>
        </aside>

        <div>
          {loading && <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-brand-400" /></div>}
          {error && <div className="glass p-4 text-rose-300 text-sm">{error}</div>}
          {!loading && !error && (
            <>
              <div className="text-sm text-slate-400 mb-3">{filtered.length} complaint{filtered.length !== 1 ? 's' : ''}</div>
              <div className="grid sm:grid-cols-2 gap-4">
                {filtered.map((c) => <ComplaintCard key={c.id} c={c} />)}
              </div>
              {filtered.length === 0 && <div className="glass p-10 text-center text-slate-400">No complaints match your filters.</div>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`chip capitalize transition ${active ? 'bg-brand-500/25 text-brand-200 border border-brand-500/50' : 'bg-white/5 text-slate-400 border border-white/10 hover:bg-white/10'}`}>
      {children}
    </button>
  );
}
