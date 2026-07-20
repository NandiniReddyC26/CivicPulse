/**
 * OfficerNotifications — /officer/notifications
 * Derived from complaint_events for complaints assigned to the officer.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, Loader2 } from 'lucide-react';
import { useOfficerAuth } from '../../lib/OfficerAuthContext';
import { supabase } from '../../lib/supabase';
import { listAssignedComplaints } from '../../lib/officerApi';
import type { Complaint, ComplaintEvent } from '../../lib/types';
import { PageHeader, EmptyState, formatDateTime } from '../../components/officer/ui';

export function OfficerNotifications() {
  const { officer } = useOfficerAuth();
  const [items, setItems] = useState<(ComplaintEvent & { title: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!officer) return;
    (async () => {
      const complaints: Complaint[] = await listAssignedComplaints(officer.officer_id, officer.department);
      const ids = complaints.map((c) => c.id);
      if (!ids.length) { setLoading(false); return; }
      const { data } = await supabase
        .from('complaint_events')
        .select('*')
        .in('complaint_id', ids)
        .order('created_at', { ascending: false })
        .limit(40);
      const byId = new Map(complaints.map((c) => [c.id, c.title]));
      setItems((data as ComplaintEvent[]).map((e) => ({ ...e, title: byId.get(e.complaint_id) ?? 'Complaint' })));
      setLoading(false);
    })();
  }, [officer]);

  return (
    <div>
      <PageHeader title="Notifications" subtitle="Recent activity on complaints assigned to you." />
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-7 h-7 text-brand-500 animate-spin" /></div>
        ) : items.length === 0 ? (
          <EmptyState icon={<Bell className="w-6 h-6" />} title="No notifications" hint="Activity on your complaints will show here." />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((n, i) => (
              <motion.li key={n.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}>
                <Link to={`/officer/complaints/${n.complaint_id}`}
                  className="flex items-start gap-3 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <span className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-300 flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-800 dark:text-slate-200"><span className="font-semibold">{n.title}</span> — {n.message}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDateTime(n.created_at)}</p>
                  </div>
                </Link>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
