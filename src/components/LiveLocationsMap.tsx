import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Loader2, MapPin, Navigation, RotateCcw } from 'lucide-react';
import type { Driver, DriverStatus, GeoPoint, RideAllocation, ThreeWheelerStand } from '../types';
import {
  SRI_LANKA_VIEW_CENTER,
  dispatchGmpQuotaEvent,
  formatCoords,
  formatDistance,
  getRideRouteEndpoints,
  isGmpQuotaError,
  isValidGeoPoint,
  resolveDriverMapPosition,
} from '../utils/locationUtils';
import { useMapsAvailable } from './MapsProvider';
import { TRANSLATIONS } from '../i18n/translations';

export interface RouteSummaryInfo {
  distanceMeters: number;
  durationMillis: number;
}

interface LiveLocationsMapProps {
  stand: ThreeWheelerStand;
  drivers: Driver[];
  rides: RideAllocation[];
  language: import('../types').Language;
  showDrivers?: boolean;
  showPassengers?: boolean;
  selectedDriverId?: string | null;
  selectedRideId?: string | null;
  pinMode?: boolean;
  containerClassName?: string;
  compact?: boolean;
  onSelectDriver?: (driverId: string) => void;
  onSelectRide?: (rideId: string) => void;
  onMapClickPin?: (point: GeoPoint) => void;
  onStandLocationResolved?: (point: GeoPoint) => void;
  onRouteSummary?: (summary: RouteSummaryInfo | null) => void;
}

type SelectedInfo =
  | { kind: 'stand' }
  | { kind: 'driver'; id: string }
  | { kind: 'pickup'; rideId: string }
  | { kind: 'destination'; rideId: string }
  | null;

const STATUS_PIN_COLORS: Record<DriverStatus, { bg: string; glyph: string; border: string }> = {
  available: { bg: '#059669', glyph: '#ffffff', border: '#065f46' },
  on_ride: { bg: '#2563eb', glyph: '#ffffff', border: '#1e40af' },
  temporarily_absent: { bg: '#d97706', glyph: '#ffffff', border: '#92400e' },
  on_break: { bg: '#64748b', glyph: '#ffffff', border: '#334155' },
  offline: { bg: '#94a3b8', glyph: '#0f172a', border: '#475569' },
};

function serializeEndpoint(val: string | { lat: number; lng: number }): string {
  if (typeof val === 'string') return val.trim();
  return `${val.lat},${val.lng}`;
}

/** Resolves stand anchor once via Places API (New) searchByText when stand.location is absent. */
const StandAnchorResolver: React.FC<{
  stand: ThreeWheelerStand;
  onResolved: (point: GeoPoint) => void;
  onStatusChange?: (loading: boolean) => void;
}> = ({ stand, onResolved, onStatusChange }) => {
  const placesLib = useMapsLibrary('places');
  const lastResolvedKeyRef = useRef<string | null>(null);
  const inFlightKeyRef = useRef<string | null>(null);
  const onResolvedRef = useRef(onResolved);
  const onStatusRef = useRef(onStatusChange);

  useEffect(() => {
    onResolvedRef.current = onResolved;
    onStatusRef.current = onStatusChange;
  });

  const standHasCoords = isValidGeoPoint(stand.location);
  const queryKey = `${stand.id}:${stand.name}:${stand.city}`;

  useEffect(() => {
    if (standHasCoords || !placesLib) {
      onStatusRef.current?.(false);
      return;
    }
    if (lastResolvedKeyRef.current === queryKey || inFlightKeyRef.current === queryKey) {
      return;
    }

    let cancelled = false;
    inFlightKeyRef.current = queryKey;
    onStatusRef.current?.(true);

    placesLib.Place.searchByText({
      textQuery: `${stand.name}, ${stand.city}, Sri Lanka`,
      fields: ['location', 'displayName', 'formattedAddress'],
      maxResultCount: 1,
    })
      .then(({ places }) => {
        if (cancelled) return;
        lastResolvedKeyRef.current = queryKey;
        inFlightKeyRef.current = null;
        onStatusRef.current?.(false);
        const first = places?.[0];
        if (first?.location) {
          const point: GeoPoint = {
            lat: Math.round(first.location.lat() * 1_000_000) / 1_000_000,
            lng: Math.round(first.location.lng() * 1_000_000) / 1_000_000,
            label: first.displayName || stand.name,
            address: first.formattedAddress || `${stand.city}, Sri Lanka`,
            source: 'stand',
            updatedAt: new Date().toISOString(),
          };
          onResolvedRef.current(point);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        // Latch so failed queries never auto-retry in a loop
        lastResolvedKeyRef.current = queryKey;
        inFlightKeyRef.current = null;
        onStatusRef.current?.(false);
        if (isGmpQuotaError(err)) {
          dispatchGmpQuotaEvent();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, queryKey, standHasCoords, stand.name, stand.city]);

  return null;
};

/** Computes and renders a live route polyline using the modern Routes API library. */
const ActiveRideRouteLayer: React.FC<{
  ride: RideAllocation | null;
  standCity: string;
  language: import('../types').Language;
  onSummary?: (summary: RouteSummaryInfo | null) => void;
}> = ({ ride, standCity, language, onSummary }) => {
  const t = TRANSLATIONS[language];
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
  } | null>(null);
  const onSummaryRef = useRef(onSummary);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<RouteSummaryInfo | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);

  useEffect(() => {
    onSummaryRef.current = onSummary;
  });

  const endpoints = ride ? getRideRouteEndpoints(ride, standCity) : null;
  const originKey = endpoints ? serializeEndpoint(endpoints.origin) : '';
  const destKey = endpoints ? serializeEndpoint(endpoints.destination) : '';
  const routeKey = ride && originKey && destKey ? `${ride.id}:${originKey}->${destKey}:${retryCounter}` : '';

  useEffect(() => {
    if (!routeKey || !endpoints) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastKeyRef.current = null;
      inFlightRef.current = null;
      setSummary(null);
      setError(null);
      setLoading(false);
      onSummaryRef.current?.(null);
      return;
    }

    if (!routesLib || !map) return;

    if (lastKeyRef.current === routeKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;

    if (inFlightRef.current?.key === routeKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastKeyRef.current = null;

      activePromise = routesLib.Route.computeRoutes({
        origin: endpoints.origin,
        destination: endpoints.destination,
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
      });
      inFlightRef.current = { key: routeKey, promise: activePromise };
    }

    setLoading(true);
    setError(null);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === routeKey) inFlightRef.current = null;
        lastKeyRef.current = routeKey;
        setLoading(false);

        const primary = routes?.[0];
        if (!primary) {
          setSummary(null);
          setError(t.locations.routeError);
          onSummaryRef.current?.(null);
          return;
        }

        const created = primary.createPolylines();
        created.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#d97706',
            strokeOpacity: 0.9,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = created;

        if (primary.viewport) {
          map.fitBounds(primary.viewport, 64);
        }

        const info: RouteSummaryInfo = {
          distanceMeters: primary.distanceMeters ?? primary.legs?.[0]?.distanceMeters ?? 0,
          durationMillis: primary.durationMillis ?? primary.legs?.[0]?.durationMillis ?? 0,
        };
        setSummary(info);
        onSummaryRef.current?.(info);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === routeKey) inFlightRef.current = null;
        lastKeyRef.current = routeKey;
        setLoading(false);
        setSummary(null);
        onSummaryRef.current?.(null);
        if (isGmpQuotaError(err)) {
          dispatchGmpQuotaEvent();
        }
        setError(t.locations.routeError);
      });

    return () => {
      cancelled = true;
    };
    // Intentionally track primitive routeKey only to avoid object-identity loops
  }, [map, routesLib, routeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  if (!ride) return null;
  if (!loading && !error && !summary) return null;

  return (
    <div className="pointer-events-auto absolute bottom-8 left-3 right-3 sm:right-auto sm:max-w-sm bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 shadow-md">
      {loading ? (
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
          <span>{t.locations.calculatingRoute}</span>
        </div>
      ) : error ? (
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="text-rose-700 dark:text-rose-300">{error}</span>
          <button
            type="button"
            onClick={() => setRetryCounter((c) => c + 1)}
            className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400 hover:underline shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            {t.locations.retry}
          </button>
        </div>
      ) : summary ? (
        <div className="space-y-0.5">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
            {ride.pickupLocation} → {ride.destination}
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            <span>
              {t.locations.distance}: {formatDistance(summary.distanceMeters / 1000)}
            </span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span>
              {t.locations.duration}: {Math.max(1, Math.round(summary.durationMillis / 60_000))}{' '}
              {t.common.min}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
};

/** Keeps viewport smoothly centered on the active stand anchor or selected driver. */
const ViewportController: React.FC<{
  target: { lat: number; lng: number; zoom: number } | null;
  focusKey: string;
}> = ({ target, focusKey }) => {
  const map = useMap();
  const lastFocusKeyRef = useRef<string>('');

  useEffect(() => {
    if (!map || !target || !focusKey || lastFocusKeyRef.current === focusKey) return;
    lastFocusKeyRef.current = focusKey;
    map.panTo({ lat: target.lat, lng: target.lng });
    map.setZoom(target.zoom);
  }, [map, target?.lat, target?.lng, target?.zoom, focusKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
};

const InnerLiveLocationsMap: React.FC<LiveLocationsMapProps> = ({
  stand,
  drivers,
  rides,
  language,
  showDrivers = true,
  showPassengers = true,
  selectedDriverId,
  selectedRideId,
  pinMode = false,
  containerClassName = 'h-[460px]',
  compact = false,
  onSelectDriver,
  onSelectRide,
  onMapClickPin,
  onStandLocationResolved,
  onRouteSummary,
}) => {
  const t = TRANSLATIONS[language];
  const [resolvedStandPoint, setResolvedStandPoint] = useState<GeoPoint | null>(null);
  const [resolvingStand, setResolvingStand] = useState(false);
  const [selectedInfo, setSelectedInfo] = useState<SelectedInfo>(null);
  const markerRefs = useRef<Record<string, google.maps.marker.AdvancedMarkerElement | null>>({});

  // Reset fallback stand cache when switching stands
  useEffect(() => {
    setResolvedStandPoint(null);
    setSelectedInfo(null);
  }, [stand.id]);

  const standAnchor = isValidGeoPoint(stand.location) ? stand.location : resolvedStandPoint;

  const selectedRide = useMemo(
    () => (selectedRideId ? rides.find((r) => r.id === selectedRideId) || null : null),
    [rides, selectedRideId]
  );

  const driverEntries = useMemo(() => {
    if (!showDrivers) return [];
    return drivers
      .filter((d) => d.active)
      .map((driver) => {
        const resolved = resolveDriverMapPosition(driver, standAnchor);
        if (!resolved) return null;
        return { driver, ...resolved };
      })
      .filter((x): x is { driver: Driver; position: { lat: number; lng: number }; isExact: boolean } => x !== null);
  }, [drivers, showDrivers, standAnchor]);

  const ridePinEntries = useMemo(() => {
    if (!showPassengers) return [];
    return rides.filter((r) => r.status === 'allocated' || r.status === 'in_progress' || r.status === 'requested');
  }, [rides, showPassengers]);

  const selectedDriverEntry = selectedDriverId
    ? driverEntries.find((e) => e.driver.id === selectedDriverId) || null
    : null;

  const focusTarget = useMemo(() => {
    if (selectedDriverEntry) {
      return { ...selectedDriverEntry.position, zoom: 16 };
    }
    if (standAnchor) {
      return { lat: standAnchor.lat, lng: standAnchor.lng, zoom: compact ? 14 : 15 };
    }
    return null;
  }, [compact, selectedDriverEntry, standAnchor]);

  const focusKey = selectedDriverEntry
    ? `driver:${selectedDriverEntry.driver.id}:${selectedDriverEntry.position.lat}:${selectedDriverEntry.position.lng}`
    : standAnchor
    ? `stand:${stand.id}:${standAnchor.lat}:${standAnchor.lng}`
    : '';

  const infoAnchorKey = selectedInfo
    ? selectedInfo.kind === 'stand'
      ? 'stand'
      : selectedInfo.kind === 'driver'
      ? `driver:${selectedInfo.id}`
      : `${selectedInfo.kind}:${selectedInfo.rideId}`
    : '';

  const infoAnchorEl = infoAnchorKey ? markerRefs.current[infoAnchorKey] || null : null;

  const activeInfoDriver =
    selectedInfo?.kind === 'driver'
      ? driverEntries.find((e) => e.driver.id === selectedInfo.id) || null
      : null;

  const activeInfoRide =
    selectedInfo?.kind === 'pickup' || selectedInfo?.kind === 'destination'
      ? rides.find((r) => r.id === selectedInfo.rideId) || null
      : null;

  return (
    <div
      className={`relative w-full ${containerClassName} rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900`}
    >
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={standAnchor ? { lat: standAnchor.lat, lng: standAnchor.lng } : SRI_LANKA_VIEW_CENTER}
        defaultZoom={standAnchor ? (compact ? 14 : 15) : 7}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={!compact}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="w-full h-full"
        onClick={(e) => {
          if (pinMode && onMapClickPin && e.detail.latLng) {
            const point: GeoPoint = {
              lat: Math.round(e.detail.latLng.lat * 1_000_000) / 1_000_000,
              lng: Math.round(e.detail.latLng.lng * 1_000_000) / 1_000_000,
              source: 'pin',
              updatedAt: new Date().toISOString(),
            };
            onMapClickPin(point);
          } else if (selectedInfo) {
            setSelectedInfo(null);
          }
        }}
      >
        <StandAnchorResolver
          stand={stand}
          onStatusChange={setResolvingStand}
          onResolved={(pt) => {
            setResolvedStandPoint(pt);
            onStandLocationResolved?.(pt);
          }}
        />

        <ViewportController target={focusTarget} focusKey={focusKey} />

        {/* Stand hub marker */}
        {standAnchor && (
          <AdvancedMarker
            ref={(el) => {
              markerRefs.current['stand'] = el;
            }}
            position={{ lat: standAnchor.lat, lng: standAnchor.lng }}
            title={`${stand.name} (${t.locations.standHub})`}
            zIndex={40}
            onClick={() => setSelectedInfo({ kind: 'stand' })}
          >
            <div className="flex flex-col items-center cursor-pointer transition-transform hover:scale-110">
              <div className="w-9 h-9 rounded-full bg-slate-950 border-2 border-amber-400 text-amber-300 shadow-lg flex items-center justify-center">
                <Navigation className="w-4 h-4" />
              </div>
              <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-amber-400 -mt-0.5" />
            </div>
          </AdvancedMarker>
        )}

        {/* Driver markers */}
        {driverEntries.map(({ driver, position, isExact }) => {
          const palette = STATUS_PIN_COLORS[driver.status];
          const isSelected = selectedDriverId === driver.id;
          return (
            <AdvancedMarker
              key={driver.id}
              ref={(el) => {
                markerRefs.current[`driver:${driver.id}`] = el;
              }}
              position={position}
              title={`#${String(driver.queueNumber).padStart(2, '0')} ${driver.fullName} — ${t.status[driver.status]}`}
              zIndex={isSelected ? 50 : 25}
              onClick={() => {
                setSelectedInfo({ kind: 'driver', id: driver.id });
                onSelectDriver?.(driver.id);
              }}
            >
              <div className="flex flex-col items-center cursor-pointer transition-transform hover:scale-110">
                <div
                  style={{
                    backgroundColor: palette.bg,
                    borderColor: isSelected ? '#f59e0b' : palette.border,
                    color: palette.glyph,
                  }}
                  className={`rounded-full border-2 shadow-md flex items-center justify-center font-mono font-bold leading-none tabular-nums ${
                    isSelected
                      ? 'w-8 h-8 text-[11px] ring-2 ring-amber-400/60'
                      : isExact
                      ? 'w-7 h-7 text-[10px]'
                      : 'w-6 h-6 text-[10px]'
                  }`}
                >
                  {String(driver.queueNumber).padStart(2, '0')}
                </div>
                <div
                  style={{ borderTopColor: isSelected ? '#f59e0b' : palette.border }}
                  className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] -mt-0.5"
                />
              </div>
            </AdvancedMarker>
          );
        })}

        {/* Passenger pickup & destination markers */}
        {ridePinEntries.map((ride) => (
          <React.Fragment key={ride.id}>
            {isValidGeoPoint(ride.pickupCoords) && (
              <AdvancedMarker
                ref={(el) => {
                  markerRefs.current[`pickup:${ride.id}`] = el;
                }}
                position={{ lat: ride.pickupCoords.lat, lng: ride.pickupCoords.lng }}
                title={`${t.locations.pickup}: ${ride.pickupLocation}`}
                zIndex={selectedRideId === ride.id ? 45 : 20}
                onClick={() => {
                  setSelectedInfo({ kind: 'pickup', rideId: ride.id });
                  onSelectRide?.(ride.id);
                }}
              >
                <div className="flex flex-col items-center cursor-pointer transition-transform hover:scale-110">
                  <div className="w-7 h-7 rounded-full bg-teal-600 border-2 border-teal-900 text-white shadow-md flex items-center justify-center text-[11px] font-bold">
                    P
                  </div>
                  <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-teal-900 -mt-0.5" />
                </div>
              </AdvancedMarker>
            )}
            {isValidGeoPoint(ride.destinationCoords) && (
              <AdvancedMarker
                ref={(el) => {
                  markerRefs.current[`destination:${ride.id}`] = el;
                }}
                position={{ lat: ride.destinationCoords.lat, lng: ride.destinationCoords.lng }}
                title={`${t.locations.destination}: ${ride.destination}`}
                zIndex={selectedRideId === ride.id ? 45 : 19}
                onClick={() => {
                  setSelectedInfo({ kind: 'destination', rideId: ride.id });
                  onSelectRide?.(ride.id);
                }}
              >
                <div className="flex flex-col items-center cursor-pointer transition-transform hover:scale-110">
                  <div className="w-7 h-7 rounded-full bg-rose-600 border-2 border-rose-900 text-white shadow-md flex items-center justify-center text-[11px] font-bold">
                    D
                  </div>
                  <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-rose-900 -mt-0.5" />
                </div>
              </AdvancedMarker>
            )}
          </React.Fragment>
        ))}

        {/* Anchored InfoWindow */}
        {selectedInfo && infoAnchorEl && (
          <InfoWindow
            anchor={infoAnchorEl}
            onCloseClick={() => setSelectedInfo(null)}
            maxWidth={260}
          >
            {selectedInfo.kind === 'stand' && standAnchor ? (
              <div className="p-0.5 text-slate-900">
                <div className="text-xs font-bold">{stand.name}</div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  {t.locations.standHub} · {stand.city}
                </div>
                <div className="text-[10px] text-slate-500 mt-1 tabular-nums">
                  {formatCoords(standAnchor)}
                </div>
              </div>
            ) : activeInfoDriver ? (
              <div className="p-0.5 text-slate-900">
                <div className="text-xs font-bold">
                  #{String(activeInfoDriver.driver.queueNumber).padStart(2, '0')} ·{' '}
                  {activeInfoDriver.driver.fullName}
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  {activeInfoDriver.driver.vehiclePlate} · {t.status[activeInfoDriver.driver.status]}
                </div>
                <div className="text-[10px] text-slate-500 mt-1 tabular-nums">
                  {activeInfoDriver.isExact
                    ? activeInfoDriver.driver.location?.source === 'gps'
                      ? t.locations.liveGps
                      : t.locations.pinnedLocation
                    : t.locations.nearStand}{' '}
                  · {formatCoords(activeInfoDriver.position)}
                </div>
              </div>
            ) : activeInfoRide ? (
              <div className="p-0.5 text-slate-900">
                <div className="text-xs font-bold">
                  {selectedInfo.kind === 'pickup' ? t.locations.pickup : t.locations.destination}
                </div>
                <div className="text-[11px] text-slate-700 mt-0.5">
                  {selectedInfo.kind === 'pickup'
                    ? activeInfoRide.pickupLocation
                    : activeInfoRide.destination}
                </div>
                <div className="text-[10px] text-slate-500 mt-1">
                  {activeInfoRide.pickupLocation} → {activeInfoRide.destination} ·{' '}
                  {activeInfoRide.passengerCount} pax
                </div>
              </div>
            ) : null}
          </InfoWindow>
        )}

        <ActiveRideRouteLayer
          ride={selectedRide}
          standCity={stand.city}
          language={language}
          onSummary={onRouteSummary}
        />
      </GoogleMap>

      {/* Top status indicators */}
      {resolvingStand && !standAnchor && (
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 shadow-sm">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
          <span>{t.locations.standResolving}</span>
        </div>
      )}

      {pinMode && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold shadow-md whitespace-nowrap">
          {t.locations.clickMapToPinDriver}
        </div>
      )}
    </div>
  );
};

export const LiveLocationsMap: React.FC<LiveLocationsMapProps> = (props) => {
  const t = TRANSLATIONS[props.language];
  const mapsAvailable = useMapsAvailable();

  if (!mapsAvailable) {
    return (
      <div
        className={`w-full ${props.containerClassName || 'h-[460px]'} rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex flex-col items-center justify-center p-6 text-center`}
      >
        <MapPin className="w-8 h-8 text-slate-400 dark:text-slate-500 mb-2" />
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          {t.locations.mapsUnavailable}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1">
          {t.locations.mapsUnavailableDesc}
        </p>
      </div>
    );
  }

  return <InnerLiveLocationsMap {...props} />;
};
