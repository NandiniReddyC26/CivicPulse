/**
 * geo.ts — GPS helpers: browser geolocation + reverse geocoding (address lookup).
 *
 * Uses the free Nominatim API (OpenStreetMap) to turn lat/lng into a human
 * readable address and locality name. No API key required.
 */

export interface GeoPoint { lat: number; lng: number; }

export interface GeoResult extends GeoPoint {
  address: string;
  locality: string;
}

/**
 * Get the current GPS position from the browser.
 * Returns a promise that resolves with { lat, lng } or rejects with an Error.
 */
export function getCurrentPosition(): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation is not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(new Error(err.message || 'Could not get your location.')),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });
}

/**
 * Reverse-geocode a lat/lng into an address + locality using Nominatim.
 * Falls back gracefully if the network fails.
 */
export async function reverseGeocode(lat: number, lng: number): Promise<GeoResult> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
  try {
    const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
    if (!res.ok) throw new Error(`Geocoder returned ${res.status}`);
    const data = await res.json();
    const a = data.address || {};
    const parts = [
      a.house_number, a.road, a.neighbourhood, a.suburb, a.quarter,
      a.village || a.town || a.city || a.county, a.state, a.postcode,
    ].filter(Boolean);
    const address = data.display_name || parts.join(', ');
    const locality =
      a.neighbourhood || a.suburb || a.quarter ||
      a.village || a.town || a.city_district ||
      a.city || a.county || a.state_district || 'Unknown locality';
    return { lat, lng, address, locality };
  } catch {
    return { lat, lng, address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`, locality: 'Unknown locality' };
  }
}

export interface SearchResult extends GeoPoint {
  displayName: string;
  locality: string;
}

/**
 * Forward-geocode a text query (e.g. "Ameerpet, Hyderabad") into a list of
 * candidate locations. Used by the map picker's address search box.
 */
export async function searchAddress(query: string, limit = 5): Promise<SearchResult[]> {
  if (!query.trim()) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&limit=${limit}&addressdetails=1`;
  try {
    const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data as any[]).map((d) => {
      const a = d.address || {};
      return {
        lat: parseFloat(d.lat),
        lng: parseFloat(d.lon),
        displayName: d.display_name as string,
        locality: a.neighbourhood || a.suburb || a.village || a.town || a.city || a.county || 'Unknown locality',
      };
    });
  } catch {
    return [];
  }
}

/** Format meters as a friendly distance string. */
export function formatDistance(m: number | null): string {
  if (m == null) return 'unknown distance';
  if (m < 1000) return `${Math.round(m)} m away`;
  return `${(m / 1000).toFixed(1)} km away`;
}
