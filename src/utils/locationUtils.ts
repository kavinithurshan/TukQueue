import type { Driver, GeoPoint, RideAllocation } from '../types';

/** Neutral Sri Lanka viewport center (used before stand place resolution completes). */
export const SRI_LANKA_VIEW_CENTER: google.maps.LatLngLiteral = {
  lat: 7.8731,
  lng: 80.7718,
};

const EARTH_RADIUS_KM = 6371;

export function isValidGeoPoint(pt: GeoPoint | null | undefined): pt is GeoPoint {
  return (
    !!pt &&
    typeof pt.lat === 'number' &&
    typeof pt.lng === 'number' &&
    Number.isFinite(pt.lat) &&
    Number.isFinite(pt.lng) &&
    pt.lat >= -90 &&
    pt.lat <= 90 &&
    pt.lng >= -180 &&
    pt.lng <= 180
  );
}

/** Calculates great-circle distance in kilometers between two coordinates. */
export function calculateDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

/** Estimates urban Sri Lankan three-wheeler travel time in minutes (~24 km/h avg). */
export function estimateTravelMinutes(distanceKm: number, avgSpeedKmh = 24): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) return 0;
  return Math.max(2, Math.round((distanceKm / Math.max(10, avgSpeedKmh)) * 60));
}

export function formatDistance(distanceKm: number): string {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) return '—';
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

export function formatCoords(pt: { lat: number; lng: number }): string {
  return `${pt.lat.toFixed(5)}, ${pt.lng.toFixed(5)}`;
}

/**
 * Generates deterministic radial display offset around a resolved stand anchor
 * when a driver does not yet have a live GPS or pinned coordinate saved.
 * Keeps queue pins visibly separated without fabricating real place addresses.
 */
export function deriveRelativeStandOffset(
  anchor: { lat: number; lng: number },
  queueNumber: number,
  status: Driver['status']
): { lat: number; lng: number } {
  const angleRad = ((queueNumber * 137.5) % 360) * (Math.PI / 180);
  // Available drivers cluster near the stand; drivers on ride sit slightly farther out
  const radiusMeters =
    status === 'on_ride'
      ? 420 + (queueNumber % 3) * 95
      : status === 'available'
      ? 70 + (queueNumber % 4) * 38
      : 160 + (queueNumber % 3) * 55;
  const latOffset = (radiusMeters / 111_320) * Math.sin(angleRad);
  const cosLat = Math.max(0.2, Math.cos((anchor.lat * Math.PI) / 180));
  const lngOffset = (radiusMeters / (111_320 * cosLat)) * Math.cos(angleRad);
  return {
    lat: Math.round((anchor.lat + latOffset) * 1_000_000) / 1_000_000,
    lng: Math.round((anchor.lng + lngOffset) * 1_000_000) / 1_000_000,
  };
}

export function resolveDriverMapPosition(
  driver: Driver,
  standAnchor: { lat: number; lng: number } | null
): { position: { lat: number; lng: number }; isExact: boolean } | null {
  if (isValidGeoPoint(driver.location)) {
    return { position: { lat: driver.location.lat, lng: driver.location.lng }, isExact: true };
  }
  if (!standAnchor) return null;
  return {
    position: deriveRelativeStandOffset(standAnchor, driver.queueNumber, driver.status),
    isExact: false,
  };
}

export function getRideRouteEndpoints(
  ride: RideAllocation,
  standCity: string
): {
  origin: string | { lat: number; lng: number };
  destination: string | { lat: number; lng: number };
} {
  const origin = isValidGeoPoint(ride.pickupCoords)
    ? { lat: ride.pickupCoords.lat, lng: ride.pickupCoords.lng }
    : `${ride.pickupLocation}, ${standCity}, Sri Lanka`;
  const destination = isValidGeoPoint(ride.destinationCoords)
    ? { lat: ride.destinationCoords.lat, lng: ride.destinationCoords.lng }
    : `${ride.destination}, ${standCity}, Sri Lanka`;
  return { origin, destination };
}

/**
 * Estimates suggested fare in LKR based on stand base fare and distance.
 */
export function estimateFareFromDistance(baseFareLkr: number, distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 1) return Math.round(baseFareLkr / 10) * 10;
  const extraKm = distanceKm - 1;
  return Math.round((baseFareLkr + extraKm * 120) / 10) * 10;
}

/**
 * Detects genuine Google Maps Platform quota exhaustion errors so the app
 * notifies the owner without raising false positives on empty results or network drops.
 */
export function isGmpQuotaError(err: unknown): boolean {
  if (!err) return false;
  const msg =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === 'object'
      ? JSON.stringify(err)
      : String(err);
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OverQuotaMapError') ||
    msg.includes('QuotaExceededError') ||
    msg.includes('429')
  );
}

export function dispatchGmpQuotaEvent(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export function requestBrowserLocation(timeoutMs = 10_000): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Math.round(pos.coords.latitude * 1_000_000) / 1_000_000,
          lng: Math.round(pos.coords.longitude * 1_000_000) / 1_000_000,
          source: 'gps',
          updatedAt: new Date().toISOString(),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission denied. Allow location access or drop a pin on the map.'));
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          reject(new Error('GPS position is currently unavailable. Drop a pin on the map instead.'));
        } else {
          reject(new Error('Location request timed out. Please try again or pick a location manually.'));
        }
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 15_000 }
    );
  });
}
