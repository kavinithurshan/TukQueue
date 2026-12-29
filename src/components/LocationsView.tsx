import React, { useMemo, useState } from 'react';
import {
  Crosshair,
  Loader2,
  MapPin,
  Navigation,
  RotateCcw,
  Route as RouteIcon,
  Search,
  Users,
} from 'lucide-react';
import type { Driver, GeoPoint, RideAllocation, ThreeWheelerStand, UserRole } from '../types';
import {
  calculateDistanceKm,
  formatCoords,
  formatDistance,
  isValidGeoPoint,
  requestBrowserLocation,
} from '../utils/locationUtils';
import { LiveLocationsMap, type RouteSummaryInfo } from './LiveLocationsMap';
import { TRANSLATIONS } from '../i18n/translations';

interface LocationsViewProps {
  stand: ThreeWheelerStand;
  drivers: Driver[];
  rides: RideAllocation[];
  language: import('../types').Language;
  role: UserRole;
  activeDriverId: string;
  focusedRideId: string | null;
  onFocusRide: (rideId: string | null) => void;
  onUpdateDriverLocation: (driverId: string, location: GeoPoint | null, sharingEnabled: boolean) => void;
  onStandLocationResolved: (point: GeoPoint) => void;
  onOpenNewRide: () => void;
}

const STATUS_DOT: Record<Driver['status'], string> = {
  available: 'bg-emerald-500',
  on_ride: 'bg-blue-500',
  temporarily_absent: 'bg-amber-500',
  on_break: 'bg-slate-400',
  offline: 'bg-slate-300 dark:bg-slate-600',
};

export const LocationsView: React.FC<LocationsViewProps> = ({
  stand,
  drivers,
  rides,
  language,
  role,
  activeDriverId,
  focusedRideId,
  onFocusRide,
  onUpdateDriverLocation,
  onStandLocationResolved,
  onOpenNewRide,
}) => {
  const t = TRANSLATIONS[language];
  const [showDrivers, setShowDrivers] = useState(true);
  const [showPassengers, setShowPassengers] = useState(true);
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [pinMode, setPinMode] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [routeSummary, setRouteSummary] = useState<RouteSummaryInfo | null>(null);

  const activeDrivers = useMemo(
    () => [...drivers].filter((d) => d.active).sort((a, b) => a.queueNumber - b.queueNumber),
    [drivers]
  );

  const filteredDrivers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeDrivers;
    return activeDrivers.filter(
      (d) =>
        d.fullName.toLowerCase().includes(q) ||
        d.vehiclePlate.toLowerCase().includes(q) ||
        String(d.queueNumber).padStart(2, '0').includes(q)
    );
  }, [activeDrivers, search]);

  const activeRides = useMemo(
    () =>
      rides
        .filter((r) => r.status === 'allocated' || r.status === 'in_progress' || r.status === 'requested')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [rides]
  );

  const targetDriverId =
    selectedDriverId || (activeDriverId && activeDrivers.some((d) => d.id === activeDriverId) ? activeDriverId : activeDrivers[0]?.id || null);

  const targetDriver = activeDrivers.find((d) => d.id === targetDriverId) || null;
  const driverMap = useMemo(
    () => Object.fromEntries(activeDrivers.map((d) => [d.id, d])),
    [activeDrivers]
  );

  const gpsCount = activeDrivers.filter((d) => d.location?.source === 'gps' && d.locationSharingEnabled).length;
  const pinnedCount = activeDrivers.filter((d) => isValidGeoPoint(d.location) && d.location.source !== 'gps').length;

  const handleShareMyGps = async () => {
    if (!targetDriver) return;
    setGpsLoading(true);
    setFeedback(null);
    try {
      const point = await requestBrowserLocation();
      onUpdateDriverLocation(targetDriver.id, point, true);
      setSelectedDriverId(targetDriver.id);
      setFeedback({ kind: 'ok', text: t.locations.gpsShared });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : t.locations.searchPlaceError,
      });
    } finally {
      setGpsLoading(false);
    }
  };

  const handleStopSharing = () => {
    if (!targetDriver) return;
    onUpdateDriverLocation(targetDriver.id, null, false);
    setFeedback({ kind: 'ok', text: t.locations.gpsStopped });
  };

  const handleMapClickPin = (point: GeoPoint) => {
    if (!targetDriver) return;
    onUpdateDriverLocation(targetDriver.id, point, false);
    setPinMode(false);
    setSelectedDriverId(targetDriver.id);
    setFeedback({ kind: 'ok', text: t.locations.driverPinned });
  };

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t.locations.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {stand.name} · {activeDrivers.length} {t.stands.driversLabel} ·{' '}
            {gpsCount} {t.locations.liveGps}
            {pinnedCount > 0 ? ` · ${pinnedCount} ${t.locations.pinnedLocation}` : ''} ·{' '}
            {activeRides.length} {t.locations.activeRides}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Layer toggles */}
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-xs font-medium">
            <button
              type="button"
              onClick={() => setShowDrivers((v) => !v)}
              aria-pressed={showDrivers}
              className={`px-3 h-9 inline-flex items-center gap-1.5 transition-colors ${
                showDrivers
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              {t.locations.driversLayer}
            </button>
            <button
              type="button"
              onClick={() => setShowPassengers((v) => !v)}
              aria-pressed={showPassengers}
              className={`px-3 h-9 inline-flex items-center gap-1.5 border-l border-slate-200 dark:border-slate-700 transition-colors ${
                showPassengers
                  ? 'bg-teal-600 text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              {t.locations.passengersLayer}
            </button>
          </div>

          {targetDriver && (
            <>
              <button
                type="button"
                onClick={() => setPinMode((v) => !v)}
                className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  pinMode
                    ? 'bg-amber-500 border-amber-500 text-slate-950 font-semibold'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                {pinMode ? t.locations.cancelPin : t.locations.pinOnMap}
              </button>

              {targetDriver.locationSharingEnabled ? (
                <button
                  type="button"
                  onClick={handleStopSharing}
                  className="h-9 px-3 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  {t.locations.stopSharing}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleShareMyGps()}
                  disabled={gpsLoading}
                  className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60 transition-colors"
                >
                  {gpsLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Crosshair className="w-3.5 h-3.5" />
                  )}
                  {gpsLoading ? t.locations.locating : t.locations.shareMyGps}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`px-3.5 py-2 rounded-lg border text-xs flex items-center justify-between ${
            feedback.kind === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-current opacity-70 hover:opacity-100 font-semibold ml-3"
          >
            ×
          </button>
        </div>
      )}

      {/* Main Map + Side Roster */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 space-y-3">
          <LiveLocationsMap
            stand={stand}
            drivers={activeDrivers}
            rides={rides}
            language={language}
            showDrivers={showDrivers}
            showPassengers={showPassengers}
            selectedDriverId={selectedDriverId}
            selectedRideId={focusedRideId}
            pinMode={pinMode}
            containerClassName="h-[460px] lg:h-[520px]"
            onSelectDriver={(id) => {
              setSelectedDriverId(id);
              onFocusRide(null);
            }}
            onSelectRide={(rideId) => {
              onFocusRide(rideId);
              setSelectedDriverId(null);
            }}
            onMapClickPin={handleMapClickPin}
            onStandLocationResolved={onStandLocationResolved}
            onRouteSummary={setRouteSummary}
          />

          {/* Compact Map Legend & Selected Target Footer */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                {t.statusShort.available}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                {t.statusShort.on_ride}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                {t.statusShort.temporarily_absent}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-600" />
                {t.locations.pickup} (P)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
                {t.locations.destination} (D)
              </span>
            </div>

            {targetDriver && (
              <div className="flex items-center gap-2 tabular-nums">
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  #{String(targetDriver.queueNumber).padStart(2, '0')} {targetDriver.fullName}
                </span>
                {isValidGeoPoint(targetDriver.location) && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateDriverLocation(targetDriver.id, null, false);
                      setFeedback({ kind: 'ok', text: t.locations.locationReset });
                    }}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {t.locations.resetToStand}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Side Lists: Active Passenger Rides + Drivers */}
        <div className="xl:col-span-4 space-y-4">
          {/* Active Passenger Rides */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <RouteIcon className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                {t.locations.activeRides}
              </h3>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {activeRides.length}
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
              {activeRides.length === 0 ? (
                <p className="px-4 py-5 text-xs text-slate-500 dark:text-slate-400 text-center">
                  {t.locations.noActiveRides}
                </p>
              ) : (
                activeRides.map((ride) => {
                  const driver = driverMap[ride.actualDriverId];
                  const isFocused = focusedRideId === ride.id;
                  const distKm =
                    isValidGeoPoint(ride.pickupCoords) && isValidGeoPoint(ride.destinationCoords)
                      ? calculateDistanceKm(ride.pickupCoords, ride.destinationCoords)
                      : null;
                  return (
                    <button
                      key={ride.id}
                      type="button"
                      onClick={() => {
                        onFocusRide(isFocused ? null : ride.id);
                        setSelectedDriverId(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 transition-colors ${
                        isFocused
                          ? 'bg-amber-50 dark:bg-amber-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {ride.pickupLocation} → {ride.destination}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {driver ? `#${String(driver.queueNumber).padStart(2, '0')} ${driver.fullName}` : '—'} ·{' '}
                            {ride.passengerCount} pax
                            {distKm !== null ? ` · ${formatDistance(distKm)}` : ''}
                          </div>
                        </div>
                        <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400 shrink-0">
                          {t.locations.showRoute}
                        </span>
                      </div>
                      {isFocused && routeSummary && (
                        <div className="mt-1 text-[11px] font-medium text-teal-700 dark:text-teal-400 tabular-nums">
                          {formatDistance(routeSummary.distanceMeters / 1000)} ·{' '}
                          {Math.max(1, Math.round(routeSummary.durationMillis / 60_000))} {t.common.min}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Driver Location Roster */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.locations.allDrivers}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {filteredDrivers.length}
                </span>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.common.searchPlaceholder}
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
              {filteredDrivers.length === 0 ? (
                <p className="px-4 py-5 text-xs text-slate-500 dark:text-slate-400 text-center">
                  {t.locations.noDrivers}
                </p>
              ) : (
                filteredDrivers.map((driver) => {
                  const isSelected = selectedDriverId === driver.id;
                  const hasExact = isValidGeoPoint(driver.location);
                  const distFromStand =
                    hasExact && isValidGeoPoint(stand.location)
                      ? calculateDistanceKm(stand.location, driver.location!)
                      : null;
                  return (
                    <button
                      key={driver.id}
                      type="button"
                      onClick={() => {
                        setSelectedDriverId(driver.id);
                        onFocusRide(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                        isSelected
                          ? 'bg-amber-50 dark:bg-amber-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums w-6 shrink-0">
                          #{String(driver.queueNumber).padStart(2, '0')}
                        </span>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_DOT[driver.status]}`} />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {driver.fullName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                            {hasExact
                              ? `${
                                  driver.location?.source === 'gps'
                                    ? t.locations.liveGps
                                    : t.locations.pinnedLocation
                                } · ${formatCoords(driver.location!)}`
                              : `${t.statusShort[driver.status]} · ${t.locations.nearStand}`}
                          </div>
                        </div>
                      </div>
                      {distFromStand !== null && (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          {formatDistance(distFromStand)}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
