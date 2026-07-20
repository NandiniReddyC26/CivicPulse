/**
 * Badges.tsx — Small reusable status/priority/sentiment chips.
 * Colours are chosen for readability on the dark glass UI.
 */
import type { PriorityLevel, SentimentLabel, ComplaintStatus, Severity } from '../lib/types';

const PRIORITY_STYLES: Record<PriorityLevel, string> = {
  critical: 'bg-rose-500/20 text-rose-300 border border-rose-500/40',
  high: 'bg-orange-500/20 text-orange-300 border border-orange-500/40',
  medium: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
  low: 'bg-sky-500/20 text-sky-300 border border-sky-500/40',
  very_low: 'bg-slate-500/20 text-slate-300 border border-slate-500/40',
};

const PRIORITY_DOT: Record<PriorityLevel, string> = {
  critical: 'bg-rose-400', high: 'bg-orange-400', medium: 'bg-amber-400',
  low: 'bg-sky-400', very_low: 'bg-slate-400',
};

const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', very_low: 'Very Low',
};

export function PriorityBadge({ level, score }: { level: PriorityLevel; score?: number }) {
  return (
    <span className={`chip ${PRIORITY_STYLES[level]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[level]}`} />
      {PRIORITY_LABELS[level]}
      {score != null && <span className="opacity-60">· {score}</span>}
    </span>
  );
}

const SENTIMENT_STYLES: Record<SentimentLabel, string> = {
  angry: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
  frustrated: 'bg-orange-500/20 text-orange-300 border border-orange-500/30',
  urgent: 'bg-red-500/20 text-red-300 border border-red-500/40 animate-pulse-soft',
  neutral: 'bg-slate-500/20 text-slate-300 border border-slate-500/30',
  positive: 'bg-accent-500/20 text-accent-300 border border-accent-500/30',
};

const SENTIMENT_ICONS: Record<SentimentLabel, string> = {
  angry: '😠', frustrated: '😣', urgent: '🚨', neutral: '😐', positive: '🙂',
};

export function SentimentBadge({ label }: { label: SentimentLabel }) {
  return (
    <span className={`chip ${SENTIMENT_STYLES[label]}`}>
      <span>{SENTIMENT_ICONS[label]}</span>
      <span className="capitalize">{label}</span>
    </span>
  );
}

const STATUS_STYLES: Record<ComplaintStatus, string> = {
  submitted: 'bg-sky-500/20 text-sky-300 border border-sky-500/30',
  assigned: 'bg-violet-500/20 text-violet-300 border border-violet-500/30',
  in_progress: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  resolved: 'bg-accent-500/20 text-accent-300 border border-accent-500/30',
  closed: 'bg-slate-500/20 text-slate-300 border border-slate-500/30',
  rejected: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
};

const STATUS_LABELS: Record<ComplaintStatus, string> = {
  submitted: 'Submitted', assigned: 'Assigned', in_progress: 'In Progress',
  resolved: 'Resolved', closed: 'Closed', rejected: 'Rejected',
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  return <span className={`chip ${STATUS_STYLES[status]}`}>{STATUS_LABELS[status]}</span>;
}

const SEVERITY_STYLES: Record<Severity, string> = {
  critical: 'bg-rose-500/20 text-rose-300 border border-rose-500/40',
  high: 'bg-orange-500/20 text-orange-300 border border-orange-500/40',
  medium: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
  low: 'bg-sky-500/20 text-sky-300 border border-sky-500/40',
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <span className={`chip capitalize ${SEVERITY_STYLES[severity]}`}>{severity}</span>;
}

/** Generic category chip. */
export function CategoryBadge({ category }: { category: string }) {
  return (
    <span className="chip bg-brand-500/15 text-brand-300 border border-brand-500/30 capitalize">
      {category.replace('_', ' ')}
    </span>
  );
}
