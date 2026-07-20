/**
 * MapPicker.tsx — Interactive Leaflet map for selecting a complaint location.
 *
 * Users can either:
 *  - click on the map to drop a pin,
 *  - use the search box to find an address (forward geocode), or
 *  - press "Use my GPS" to jump to their current location.
 *
 * The selected lat/lng + reverse-geocoded address/locality are reported back
 * to the parent via the onChange callback.
 */
import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Search, Crosshair, Loader2, MapPin, X } from 'lucide-react';
import { getCurrentPosition, reverseGeocode, searchAddress, type SearchResult } from '../lib/geo';

// Red pin icon (SVG data URL — no external image files needed).
const pinIcon = L.divIcon({
  html: '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="40" viewBox="0 0 28 40"><path d="M14 0C6.27 0 0 6.27 0 14c0 9.5 14 26 14 26s14-16.5 14-26C28 6.27 21.73 0 14 0z" fill="#2f7ff5" stroke="white" stroke-width="1.5"/><circle cx="14" cy="14" r="5" fill="white"/></svg>',
  className: '',
  iconSize: [28, 40],
  iconAnchor: [14, 40],
  popupAnchor: [0, -36],
});

interface MapPickerProps {
  lat: number | null;
  lng: number | null;
  onChange: (result: { lat: number; lng: number; address: string; locality: string }) => void;
}

/** Component that captures map clicks and reports them up. */
function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) { onPick(e.latlng.lat, e.latlng.lng); },
  });
  return null;
}

/** Recenter the map when the target changes externally. */
function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => { map.setView([lat, lng], map.getZoom() || 15); }, [lat, lng, map]);
  return null;
}

export function MapPicker({ lat, lng, onChange }: MapPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [showResults, setShowResults] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced address search as the user types.
  function handleSearch(value: string) {
    setSearchQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!value.trim()) { setResults([]); return; }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      const r = await searchAddress(value, 5);
      setResults(r);
      setSearching(false);
    }, 500);
  }

  // Pick a lat/lng, then reverse-geocode it for the address + locality.
  async function pick(latArg: number, lngArg: number, displayName?: string) {
    if (displayName) {
      const locality = results.find((r) => r.lat === latArg && r.lng === lngArg)?.locality ?? '';
      onChange({ lat: latArg, lng: lngArg, address: displayName, locality });
    } else {
      const geo = await reverseGeocode(latArg, lngArg);
      onChange({ lat: geo.lat, lng: geo.lng, address: geo.address, locality: geo.locality });
    }
  }

  async function useGps() {
    setGpsBusy(true); setGpsError('');
    try {
      const pos = await getCurrentPosition();
      await pick(pos.lat, pos.lng);
    } catch (e) {
      setGpsError((e as Error).message);
    } finally { setGpsBusy(false); }
  }

  const hasPin = lat != null && lng != null;
  const center: [number, number] = hasPin ? [lat!, lng!] : [17.385, 78.4867];

  return (
    <div className="rounded-xl border border-white/10 overflow-hidden bg-white/[0.02]">
      {/* Search bar */}
      <div className="p-3 border-b border-white/5 bg-white/[0.02] relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              className="input pl-10 !py-2 text-sm"
              placeholder="Search for an address or area…"
              value={searchQuery}
              onChange={(e) => { handleSearch(e.target.value); setShowResults(true); }}
              onFocus={() => setShowResults(true)}
              onBlur={() => setTimeout(() => setShowResults(false), 200)}
            />
            {searching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-brand-400" />}
          </div>
          <button type="button" onClick={useGps} disabled={gpsBusy} className="btn-ghost !py-2 shrink-0 text-sm">
            {gpsBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crosshair className="w-4 h-4" />}
            GPS
          </button>
        </div>

        {/* Search results dropdown */}
        {showResults && results.length > 0 && (
          <div className="absolute left-3 right-3 mt-1 glass-strong rounded-xl overflow-hidden z-10 max-h-60 overflow-y-auto">
            {results.map((r, i) => (
              <button
                key={i}
                type="button"
                className="w-full text-left px-4 py-2.5 hover:bg-white/5 transition flex items-start gap-2 border-b border-white/5 last:border-0"
                onClick={() => { pick(r.lat, r.lng, r.displayName); setShowResults(false); setSearchQuery(r.locality); }}
              >
                <MapPin className="w-4 h-4 text-brand-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm text-white truncate">{r.locality}</div>
                  <div className="text-xs text-slate-500 truncate">{r.displayName}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {gpsError && <div className="text-xs text-rose-300 mt-2">{gpsError}</div>}
      </div>

      {/* Map */}
      <div className="h-72">
        <MapContainer center={center} zoom={hasPin ? 15 : 11} scrollWheelZoom style={{ height: '100%' }}>
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; OpenStreetMap &copy; CARTO'
          />
          {hasPin && <Marker position={[lat!, lng!]} icon={pinIcon} />}
          <ClickHandler onPick={(la, ln) => pick(la, ln)} />
          {hasPin && <Recenter lat={lat!} lng={lng!} />}
        </MapContainer>
      </div>

      {/* Selected location readout */}
      <div className="p-3 border-t border-white/5 bg-white/[0.02] flex items-center justify-between gap-2">
        {hasPin ? (
          <>
            <div className="flex items-center gap-2 text-xs text-accent-300 min-w-0">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{lat!.toFixed(5)}, {lng!.toFixed(5)}</span>
            </div>
            <button type="button" onClick={() => onChange({ lat: 0, lng: 0, address: '', locality: '' })} className="text-xs text-slate-500 hover:text-rose-300 flex items-center gap-1">
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          </>
        ) : (
          <span className="text-xs text-slate-500 flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5" /> Click the map or search to set the complaint location
          </span>
        )}
      </div>
    </div>
  );
}
