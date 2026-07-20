/**
 * ComplaintMap — lightweight Leaflet map for a single complaint location.
 * Falls back to a static note when lat/lng are missing.
 */
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';

// Fix the default Leaflet marker icon under Vite bundling.
const pin = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

export function ComplaintMap({ lat, lng, address }: { lat: number | null; lng: number | null; address?: string }) {
  if (lat == null || lng == null) {
    return (
      <div className="card p-6 flex items-center gap-3 text-slate-500 dark:text-slate-400">
        <MapPin className="w-5 h-5" />
        <span className="text-sm">No GPS coordinates for this complaint{address ? ` · ${address}` : ''}</span>
      </div>
    );
  }
  return (
    <div className="card overflow-hidden h-72">
      <MapContainer center={[lat, lng]} zoom={15} scrollWheelZoom={false} style={{ height: '100%' }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap'
        />
        <Marker position={[lat, lng]} icon={pin}>
          <Popup>{address || 'Complaint location'}</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}

// Re-export so tree-shakers keep the leaflet CSS side-effect.
export const _leafletCss = true;
