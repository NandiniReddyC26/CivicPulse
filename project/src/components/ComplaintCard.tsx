/**
 * ComplaintCard.tsx — Reusable card showing a complaint with its AI metadata.
 */
import { Link } from 'react-router-dom';
import { MapPin, Users, Clock, ImageIcon, AlertTriangle } from 'lucide-react';
import type { Complaint } from '../lib/types';
import { PriorityBadge, StatusBadge, SentimentBadge, CategoryBadge } from './Badges';

function timeAgo(iso: string): string {
  const d = new Date(iso).getTime();
  const diff = Date.now() - d;
  const h = Math.floor(diff / 3600000);
  if (h < 1) return 'just now';
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function ComplaintCard({ c, rank }: { c: Complaint; rank?: number }) {
  const img = c.image_urls?.[0];
  return (
    <Link
      to={`/complaint/${c.id}`}
      className="glass group hover:border-brand-500/40 hover:shadow-glow transition-all duration-200 p-5 flex flex-col gap-3 animate-slide-up"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {rank != null && (
            <div className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center font-display font-extrabold text-sm ${
              rank <= 3 ? 'bg-brand-500/20 text-brand-300 border border-brand-500/40' : 'bg-white/5 text-slate-400 border border-white/10'
            }`}>{rank}</div>
          )}
          <div className="min-w-0">
            <h3 className="font-semibold text-white truncate group-hover:text-brand-300 transition">{c.title}</h3>
            <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{c.summary || c.description}</p>
          </div>
        </div>
        {img && (
          <img src={img} alt="" className="w-16 h-16 rounded-lg object-cover shrink-0 border border-white/10" />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <PriorityBadge level={c.priority} score={c.priority_score} />
        <StatusBadge status={c.status} />
        <CategoryBadge category={c.category} />
        <SentimentBadge label={c.sentiment} />
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 pt-1 border-t border-white/5">
        <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{c.locality || 'No location'}</span>
        <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{c.support_count} supporters</span>
        <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{timeAgo(c.created_at)}</span>
        {c.image_urls.length > 0 && (
          <span className="flex items-center gap-1"><ImageIcon className="w-3.5 h-3.5" />{c.image_urls.length}</span>
        )}
        {c.intent === 'emergency' && (
          <span className="flex items-center gap-1 text-rose-300 font-semibold"><AlertTriangle className="w-3.5 h-3.5" />Emergency</span>
        )}
      </div>
    </Link>
  );
}
