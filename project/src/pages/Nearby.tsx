/**
 * Nearby.tsx — Find complaints near the user's GPS location (or a typed area).
 * Uses the Haversine distance from the duplicate engine.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crosshair, MapPin, Loader2, Search, Navigation } from 'lucide-react';
import { fetchComplaints } from '../lib/db';
import { getCurrentPosition, reverseGeocode, formatDistance } from '../lib/geo';
import { haversineMeters } from '../lib/duplicate';
import type { Complaint } from '../lib/types';
import { PriorityBadge } from '../components/Badges';

export function Nearby() {
  const [all, setAll] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [origin, setOrigin] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [radius, setRadius] = useState(2000); // meters

  useEffect(() => { fetchComplaints().then(setAll).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);

  async function useGps() {
    setBusy(true); setError('');
    try {
      const pos = await getCurrentPosition();
      const geo = await reverseGeocode(pos.lat, pos.lng);
      setOrigin({ lat: pos.lat, lng: pos.lng, label: geo.locality });
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  const nearby = origin
    ? all
        .filter((c) => c.lat != null && c.lng != null)
        .map((c) => ({ c, d: haversineMeters(origin.lat, origin.lng, c.lat!, c.lng!) }))
        .filter((x) => x.d <= radius)
        .sort((a, b) => a.d - b.d)
    : [];

  return (
    <div className="space-y-5">
      <div className="glass-strong p-6">
        <h2 className="section-title flex items-center gap-2"><Navigation className="w-5 h-5 text-brand-300" /> Nearby Complaints</h2>
        <p className="text-sm text-slate-400 mt-1 mb-4">Find civic issues reported close to your location.</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <button onClick={useGps} disabled={busy} className="btn-primary shrink-0">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crosshair className="w-4 h-4" />}
            Use my location
          </button>
          <div className="flex-1 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-slate-500" />
            <span className="text-sm text-slate-300">{origin ? `${origin.label} · ${origin.lat.toFixed(4)}, ${origin.lng.toFixed(4)}` : 'No location selected'}</span>
          </div>
        </div>
        {error && <div className="text-xs text-rose-300 mt-2">{error}</div>}
        {origin && (
          <div className="mt-4">
            <div className="label">Search radius: {radius < 1000 ? `${radius} m` : `${(radius/1000).toFixed(1)} km`}</div>
            <input type="range" min={200} max={10000} step={100} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-brand-500" />
          </div>
        )}
      </div>

      {!origin && !loading && (
        <div className="glass p-10 text-center text-slate-400 flex flex-col items-center gap-3">
          <Search className="w-8 h-8 text-slate-500" />
          <div>Press <strong>Use my location</strong> to see complaints near you.</div>
        </div>
      )}

      {origin && (
        <>
          <div className="text-sm text-slate-400">{nearby.length} complaint{nearby.length !== 1 ? 's' : ''} within {radius < 1000 ? `${radius} m` : `${(radius/1000).toFixed(1)} km`}</div>
          <div className="space-y-3">
            {nearby.map(({ c, d }) => (
              <Link key={c.id} to={`/complaint/${c.id}`} className="block">
                <div className="glass p-4 flex items-center gap-3 hover:border-brand-500/40 transition group">
                  <div className="w-10 h-10 rounded-xl bg-brand-500/15 text-brand-300 border border-brand-500/30 flex flex-col items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-white truncate group-hover:text-brand-300">{c.title}</div>
                    <div className="text-xs text-slate-400">{c.locality} · {formatDistance(d)}</div>
                  </div>
                  <PriorityBadge level={c.priority} score={c.priority_score} />
                </div>
              </Link>
            ))}
            {nearby.length === 0 && <div className="glass p-10 text-center text-slate-400">No complaints found within this radius.</div>}
          </div>
        </>
      )}
    </div>
  );
}

