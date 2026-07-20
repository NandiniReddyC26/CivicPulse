/**
 * OfficerPriorityQueue — /officer/priority
 * AI-ranked list of unresolved complaints by priority score.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Flame, Loader2, ArrowRight } from 'lucide-react';
import { useOfficerAuth } from '../../lib/OfficerAuthContext';
import { listAssignedComplaints, priorityQueue } from '../../lib/officerApi';
import type { Complaint } from '../../lib/types';
import { PageHeader, StatusBadge, PriorityBadge, formatDate, EmptyState } from '../../components/officer/ui';

export function OfficerPriorityQueue() {
  const { officer } = useOfficerAuth();
  const [rows, setRows] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!officer) return;
    listAssignedComplaints(officer.officer_id, officer.department)
      .then((all) => setRows(priorityQueue(all)))
      .finally(() => setLoading(false));
  }, [officer]);

  return (
    <div>
      <PageHeader title="AI Priority Queue" subtitle="Unresolved complaints ranked by AI urgency score." />
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-7 h-7 text-brand-500 animate-spin" /></div>
        ) : rows.length === 0 ? (
          <EmptyState icon={<Flame className="w-6 h-6" />} title="Queue is clear" hint="No open complaints right now." />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((c, i) => (
              <motion.li key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Link to={`/officer/complaints/${c.id}`}
                  className="flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                  <span className="w-8 h-8 rounded-xl bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 font-bold text-sm flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">{c.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {c.category} · {c.support_count} supports · {formatDate(c.created_at)}
                    </p>
                  </div>
                  <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
                    <span className="badge bg-slate-100 dark:bg-slate-800">Score {c.priority_score}</span>
                    <span className="badge bg-slate-100 dark:bg-slate-800">{c.sentiment}</span>
                  </div>
                  <PriorityBadge priority={c.priority} />
                  <StatusBadge status={c.status} />
                  <ArrowRight className="w-4 h-4 text-slate-400 hidden sm:block" />
                </Link>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
