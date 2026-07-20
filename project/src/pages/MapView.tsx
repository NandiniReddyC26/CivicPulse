/**
 * MapView.tsx — Full-screen Leaflet map of all complaints with location.
 * Markers are colour-coded by priority. Click a marker for a popup + link.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import { Loader2, Map as MapIcon } from 'lucide-react';
import { fetchComplaints } from '../lib/db';
import type { Complaint, PriorityLevel } from '../lib/types';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { haversineMeters } from '../lib/duplicate';

const PRIORITY_COLORS: Record<PriorityLevel, string> = {
  critical: '#fb7185', high: '#fb923c', medium: '#fbbf24', low: '#38bdf8', very_low: '#94a3b8',
};

// Build a coloured marker using an SVG data URL (no external icon files needed).
function coloredIcon(color: string) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="40" viewBox="0 0 28 40">
      <path d="M14 0C6.27 0 0 6.27 0 14c0 9.5 14 26 14 26s14-16.5 14-26C28 6.27 21.73 0 14 0z" fill="${color}" stroke="white" stroke-width="1.5"/>
      <circle cx="14" cy="14" r="5" fill="white"/>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [28, 40],
    iconAnchor: [14, 40],
    popupAnchor: [0, -36],
  });
}

export function MapView() {
  const [all, setAll] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { fetchComplaints().then(setAll).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);

  const withGeo = useMemo(() => all.filter((c) => c.lat != null && c.lng != null), [all]);

  // Auto-zoom to fit all markers, or default to a city centre.
  const center: [number, number] = withGeo.length
    ? [withGeo.reduce((s, c) => s + c.lat!, 0) / withGeo.length, withGeo.reduce((s, c) => s + c.lng!, 0) / withGeo.length]
    : [17.385, 78.4867]; // Hyderabad default

  // Group nearby complaints to visualise "hotspots" (duplicate clusters).
  const hotspots = useMemo(() => {
    const spots: { lat: number; lng: number; count: number }[] = [];
    for (const c of withGeo) {
      const near = spots.find((s) => haversineMeters(s.lat, s.lng, c.lat!, c.lng!) < 50);
      if (near) near.count += 1;
      else spots.push({ lat: c.lat!, lng: c.lng!, count: 1 });
    }
    return spots.filter((s) => s.count > 1);
  }, [withGeo]);

  return (
    <div className="space-y-4">
      <div className="glass-strong p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="section-title flex items-center gap-2"><MapIcon className="w-5 h-5 text-brand-300" /> Complaint Map</h2>
          <p className="text-sm text-slate-400 mt-1">{withGeo.length} geo-located complaints · {hotspots.length} duplicate hotspots</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {(Object.keys(PRIORITY_COLORS) as PriorityLevel[]).map((p) => (
            <span key={p} className="chip bg-white/5 text-slate-300 border border-white/10 capitalize">
              <span className="w-2 h-2 rounded-full" style={{ background: PRIORITY_COLORS[p] }} /> {p.replace('_', ' ')}
            </span>
          ))}
        </div>
      </div>

      {error && <div className="glass p-4 text-rose-300 text-sm">{error}</div>}

      <div className="glass p-2 h-[70vh] overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center h-full"><Loader2 className="w-6 h-6 animate-spin text-brand-400" /></div>
        ) : (
          <MapContainer center={center} zoom={withGeo.length ? 13 : 11} scrollWheelZoom style={{ height: '100%' }}>
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; OpenStreetMap &copy; CARTO'
            />
            {hotspots.map((s, i) => (
              <Circle key={`hot-${i}`} center={[s.lat, s.lng]} radius={80}
                pathOptions={{ color: '#fb7185', fillColor: '#fb7185', fillOpacity: 0.12, weight: 1 }} />
            ))}
            {withGeo.map((c) => (
              <Marker key={c.id} position={[c.lat!, c.lng!]} icon={coloredIcon(PRIORITY_COLORS[c.priority])}>
                <Popup>
                  <div className="min-w-[180px]">
                    <div className="font-semibold text-white">{c.title}</div>
                    <div className="text-xs text-slate-300 mt-1">{c.locality} · {c.department}</div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      <PriorityBadge level={c.priority} score={c.priority_score} />
                      <StatusBadge status={c.status} />
                    </div>
                    <Link to={`/complaint/${c.id}`} className="text-brand-300 hover:underline text-xs mt-2 inline-block">View details →</Link>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>
    </div>
  );
}
