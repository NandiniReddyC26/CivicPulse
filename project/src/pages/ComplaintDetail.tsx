/**
 * ComplaintDetail.tsx — Full view of one complaint with AI analysis breakdown,
 * timeline, officer controls, community support, and a mini map.
 */
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import {
  ArrowLeft, Bot, Users, Clock, MapPin, Building2, Flame, Sparkles,
  CheckCircle2, Loader2, AlertTriangle, Hash, Tag, Activity, FileText,
} from 'lucide-react';
import { fetchComplaintById, fetchEvents, supportComplaint,
  updateComplaintStatus, updateStatusOrPriority,
} from '../lib/db';
import type { Complaint, ComplaintEvent } from '../lib/types';
import {
  PriorityBadge, StatusBadge, SentimentBadge, CategoryBadge,
} from '../components/Badges';
import { CATEGORY_LABELS } from '../lib/classifier';
import { DEPARTMENT_SLA } from '../lib/priority';
import { recomputePriority } from '../lib/ai';

// Fix leaflet's default marker icon under Vite.
const pinIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = pinIcon;

const PRIORITY_COLORS: Record<string, string> = {
  critical: '#fb7185', high: '#fb923c', medium: '#fbbf24', low: '#38bdf8', very_low: '#94a3b8',
};

export function ComplaintDetail() {
  const { id } = useParams();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [events, setEvents] = useState<ComplaintEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [acting, setActing] = useState(false);
  const [officerName, setOfficerName] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');

  async function load() {
    if (!id) return;
    try {
      const c = await fetchComplaintById(id);
      if (!c) { setError('Complaint not found.'); setLoading(false); return; }
      setComplaint(c);
      const [evs] = await Promise.all([fetchEvents(id)]);
      setEvents(evs);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  async function handleSupport() {
    if (!complaint) return;    setActing(true);
    try {
      const updated = await supportComplaint(complaint.id, null);
      setComplaint(updated);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally { setActing(false); }
  }

  async function handleStatus(status: Complaint['status']) {
    if (!complaint) return;
    setActing(true);
    try {
      const updated = await updateComplaintStatus(complaint.id, status, {
        officer: officerName || undefined,
        resolutionNote: resolutionNote || undefined,
      });
      setComplaint(updated);
      setResolutionNote('');
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally { setActing(false); }
  }

  async function handleRerank() {
    if (!complaint) return;
    setActing(true);
    try {
      await updateStatusOrPriority(complaint);
      await load();
    } finally { setActing(false); }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-brand-400" /></div>;
  if (error) return <div className="glass p-6 text-rose-300">{error}</div>;
  if (!complaint) return null;

  const c = complaint;
  const prio = recomputePriority(c);
  const slaDays = DEPARTMENT_SLA[c.department] ?? 7;
  const ageDays = Math.max(0, (Date.now() - new Date(c.created_at).getTime()) / 86400000);
  const overdue = ageDays > slaDays && c.status !== 'resolved' && c.status !== 'closed';

  return (
    <div className="space-y-5">
      <Link to="/complaints" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition">
        <ArrowLeft className="w-4 h-4" /> Back to all complaints
      </Link>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Header card */}
          <div className="glass p-6">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <PriorityBadge level={c.priority} score={c.priority_score} />
              <StatusBadge status={c.status} />
              <CategoryBadge category={c.category} />
              <SentimentBadge label={c.sentiment} />
              {c.intent === 'emergency' && <span className="chip bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse-soft"><AlertTriangle className="w-3.5 h-3.5" />Emergency</span>}
            </div>
            <h1 className="font-display text-2xl font-extrabold text-white">{c.title}</h1>
            <p className="text-slate-300 mt-3 whitespace-pre-wrap leading-relaxed">{c.description}</p>

            {c.image_urls.length > 0 && (
              <div className="flex flex-wrap gap-3 mt-5">
                {c.image_urls.map((img, i) => (
                  <a key={i} href={img} target="_blank" rel="noreferrer" className="block">
                    <img src={img} alt={`Evidence ${i+1}`} className="w-32 h-32 rounded-xl object-cover border border-white/10 hover:border-brand-500/50 transition" />
                  </a>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-white/5">
              <Meta icon={MapPin} label="Locality" value={c.locality || 'Unknown'} />
              <Meta icon={Building2} label="Department" value={c.department} />
              <Meta icon={Users} label="Supporters" value={String(c.support_count)} />
              <Meta icon={Clock} label="Filed" value={new Date(c.created_at).toLocaleDateString()} />
            </div>
            <div className="text-xs text-slate-500 mt-3 flex items-center gap-1.5">
              <Hash className="w-3 h-3" /> ID: {c.id.slice(0, 8)} ·
              <span className={overdue ? 'text-rose-300 font-semibold' : ''}>
                {overdue ? `Overdue by ${Math.round(ageDays - slaDays)}d` : `SLA: ${slaDays}d`}
              </span>
            </div>
          </div>

          {/* AI analysis breakdown */}
          <div className="glass p-6">
            <div className="flex items-center gap-2 mb-4">
              <Bot className="w-5 h-5 text-accent-400" />
              <h2 className="section-title">AI Analysis</h2>
            </div>

            {/* Summary */}
            {c.summary && (
              <div className="rounded-xl bg-white/[0.03] border border-white/5 p-4 mb-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1.5"><FileText className="w-3.5 h-3.5" /> Officer Summary</div>
                <p className="text-slate-200 text-sm">{c.summary}</p>
              </div>
            )}

            {/* Priority breakdown bar */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400 flex items-center gap-1.5"><Flame className="w-3.5 h-3.5 text-rose-400" /> Priority Score</span>
                <span className="font-display font-extrabold text-lg" style={{ color: PRIORITY_COLORS[c.priority] }}>{c.priority_score}/100</span>
              </div>
              <div className="h-2.5 rounded-full bg-white/5 overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${c.priority_score}%`, background: PRIORITY_COLORS[c.priority] }} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
                {prio.breakdown.map((b: { label: string; value: number }) => (
                  <div key={b.label} className="text-xs">
                    <div className="flex justify-between text-slate-400"><span>{b.label}</span><span className="text-slate-300">+{b.value}</span></div>
                    <div className="h-1 rounded-full bg-white/5 mt-1 overflow-hidden">
                      <div className="h-full bg-brand-500/60" style={{ width: `${Math.min(100, b.value * 5)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <InfoRow icon={Tag} label="Category" value={CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category} />
              <InfoRow icon={Building2} label="Department" value={c.department} />
              <InfoRow icon={Activity} label="Sentiment" value={`${c.sentiment} (${c.sentiment_score})`} />
              <InfoRow icon={Flame} label="Severity" value={c.severity} />
              <InfoRow icon={Sparkles} label="Intent" value={c.intent} />
              <InfoRow icon={Tag} label="Keywords" value={c.keywords.join(', ') || '—'} />
            </div>

            <button onClick={handleRerank} disabled={acting} className="btn-ghost mt-4 text-xs">
              {acting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
              Re-score priority now
            </button>
          </div>

          {/* Officer controls */}
          {c.status !== 'resolved' && c.status !== 'closed' && (
            <div className="glass p-6">
              <h2 className="section-title mb-4">Officer Actions</h2>
              <div className="grid sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <div className="label">Officer name</div>
                  <input className="input" placeholder="Your name" value={officerName} onChange={(e) => setOfficerName(e.target.value)} />
                </div>
                <div>
                  <div className="label">Resolution note (optional)</div>
                  <input className="input" placeholder="What was done?" value={resolutionNote} onChange={(e) => setResolutionNote(e.target.value)} />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => handleStatus('assigned')} disabled={acting} className="btn-ghost text-xs">Assign</button>
                <button onClick={() => handleStatus('in_progress')} disabled={acting} className="btn-ghost text-xs">Mark In Progress</button>
                <button onClick={() => handleStatus('resolved')} disabled={acting} className="btn-accent text-xs"><CheckCircle2 className="w-3.5 h-3.5" /> Resolve</button>
                <button onClick={() => handleStatus('rejected')} disabled={acting} className="btn-danger text-xs">Reject</button>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Support */}
          <div className="glass p-5">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-5 h-5 text-accent-400" />
              <h3 className="font-semibold text-white">Community Support</h3>
            </div>
            <div className="text-3xl font-display font-extrabold text-white">{c.support_count}</div>
            <div className="text-xs text-slate-400 mb-3">citizens supporting this complaint</div>
            <button onClick={handleSupport} disabled={acting} className="btn-accent w-full">
              {acting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Support this complaint
            </button>
            {c.is_master && c.support_count > 0 && (
              <div className="text-xs text-slate-500 mt-2">Supporting raises priority and signals real public impact.</div>
            )}
          </div>

          {/* Map */}
          {c.lat != null && c.lng != null && (
            <div className="glass p-3 overflow-hidden">
              <div className="h-56 rounded-xl overflow-hidden">
                <MapContainer center={[c.lat, c.lng]} zoom={15} scrollWheelZoom={false} style={{ height: '100%' }}>
                  <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    attribution='&copy; OpenStreetMap &copy; CARTO'
                  />
                  <Marker position={[c.lat, c.lng]}>
                    <Popup><strong>{c.title}</strong><br />{c.locality}</Popup>
                  </Marker>
                </MapContainer>
              </div>
              <div className="text-xs text-slate-400 mt-2 px-2 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> {c.lat.toFixed(5)}, {c.lng.toFixed(5)}
              </div>
            </div>
          )}

          {/* Timeline */}
          <div className="glass p-5">
            <h3 className="font-semibold text-white mb-3">Timeline</h3>
            <div className="space-y-3">
              {events.length === 0 && <div className="text-xs text-slate-400">No events yet.</div>}
              {events.map((ev) => (
                <div key={ev.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-2 h-2 rounded-full bg-brand-400 mt-1.5" />
                    <div className="w-px flex-1 bg-white/10" />
                  </div>
                  <div className="pb-1">
                    <div className="text-sm text-slate-200">{ev.message}</div>
                    <div className="text-[10px] text-slate-500">{new Date(ev.created_at).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Meta({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-slate-500 flex items-center gap-1"><Icon className="w-3 h-3" /> {label}</div>
      <div className="text-sm text-white font-medium mt-0.5 truncate">{value}</div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/[0.03] border border-white/5 p-3">
      <div className="text-[10px] uppercase tracking-wider text-slate-500 flex items-center gap-1"><Icon className="w-3 h-3" /> {label}</div>
      <div className="text-sm text-white mt-1 capitalize">{value}</div>
    </div>
  );
}
