import React, { useMemo, useState } from 'react';
import { Crosshair, Loader2, Navigation, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Driver, GeoPoint, Language, NextEligibleResult, ThreeWheelerStand } from '../types';
import { formatQueueNo } from '../utils/queueAlgorithm';
import {
  calculateDistanceKm,
  estimateFareFromDistance,
  estimateTravelMinutes,
  formatDistance,
  isValidGeoPoint,
  requestBrowserLocation,
} from '../utils/locationUtils';
import { PlaceSearchInput } from './PlaceSearchInput';

interface NewRideModalProps {
  stand: ThreeWheelerStand;
  drivers: Driver[];
  nextEligible: NextEligibleResult;
  language: Language;
  onClose: () => void;
  onSubmit: (payload: {
    pickupLocation: string;
    pickupCoords?: GeoPoint;
    destination: string;
    destinationCoords?: GeoPoint;
    passengerCount: number;
    estimatedFareLkr: number;
    manualDriverId?: string;
    idempotencyKey: string;
  }) => void;
}

export const NewRideModal: React.FC<NewRideModalProps> = ({
  stand,
  drivers,
  nextEligible,
  language,
  onClose,
  onSubmit,
}) => {
  const t = TRANSLATIONS[language];
  const [pickupLocation, setPickupLocation] = useState(stand.name);
  const [pickupCoords, setPickupCoords] = useState<GeoPoint | null>(
    isValidGeoPoint(stand.location) ? stand.location : null
  );
  const [destination, setDestination] = useState('');
  const [destinationCoords, setDestinationCoords] = useState<GeoPoint | null>(null);
  const [passengerCount, setPassengerCount] = useState(2);
  const [estimatedFareLkr, setEstimatedFareLkr] = useState(stand.baseFareLkr + 200);
  const [manualDriverId, setManualDriverId] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [error, setError] = useState('');

  const availableDrivers = drivers
    .filter((d) => d.active && d.status === 'available')
    .sort((a, b) => a.queueNumber - b.queueNumber);

  const locationBias = useMemo(
    () =>
      isValidGeoPoint(stand.location)
        ? { lat: stand.location.lat, lng: stand.location.lng }
        : null,
    [stand.location]
  );

  const tripMetrics = useMemo(() => {
    if (!isValidGeoPoint(pickupCoords) || !isValidGeoPoint(destinationCoords)) return null;
    const distanceKm = calculateDistanceKm(pickupCoords, destinationCoords);
    return {
      distanceKm,
      etaMin: estimateTravelMinutes(distanceKm),
      suggestedFare: estimateFareFromDistance(stand.baseFareLkr, distanceKm),
    };
  }, [pickupCoords, destinationCoords, stand.baseFareLkr]);

  const handleUsePassengerGps = async () => {
    setGpsLoading(true);
    setGpsError('');
    try {
      const point = await requestBrowserLocation();
      const label = `${t.locations.liveGps} (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`;
      setPickupCoords({ ...point, label });
      setPickupLocation(label);
    } catch (err) {
      setGpsError(err instanceof Error ? err.message : t.locations.searchPlaceError);
    } finally {
      setGpsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pickupLocation.trim().length < 2) {
      setError(t.locations.searchPickupPlaceholder);
      return;
    }
    if (destination.trim().length < 2) {
      setError(t.locations.searchDestPlaceholder);
      return;
    }
    const idempotencyKey = `req-${stand.id}-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    onSubmit({
      pickupLocation: pickupLocation.trim(),
      pickupCoords: pickupCoords || undefined,
      destination: destination.trim(),
      destinationCoords: destinationCoords || undefined,
      passengerCount,
      estimatedFareLkr,
      manualDriverId: manualDriverId || undefined,
      idempotencyKey,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.modals.newRideTitle}
    >
      <div className="animate-modal-pop w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-visible max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Navigation className="w-5 h-5 text-amber-600" />
            <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100">
              {t.modals.newRideTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 text-xs text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-amber-800 dark:text-amber-300">
              {t.modals.autoSelected}:{' '}
              {nextEligible.driver
                ? `#${formatQueueNo(nextEligible.driver.queueNumber)} ${nextEligible.driver.fullName}`
                : t.modals.noneAvailable}
            </span>
            <p className="mt-1 text-slate-600 dark:text-slate-400">{nextEligible.explanation}</p>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="pickup-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.modals.pickup}
                </label>
                <button
                  type="button"
                  onClick={() => void handleUsePassengerGps()}
                  disabled={gpsLoading}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:underline disabled:opacity-60"
                >
                  {gpsLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Crosshair className="w-3 h-3" />
                  )}
                  {gpsLoading ? t.locations.locating : t.locations.usePassengerGps}
                </button>
              </div>
              <PlaceSearchInput
                id="pickup-input"
                value={pickupLocation}
                selectedPoint={pickupCoords}
                placeholder={t.locations.searchPickupPlaceholder}
                required
                locationBias={locationBias}
                language={language}
                onChangeText={setPickupLocation}
                onSelectPoint={(pt) => setPickupCoords(pt)}
              />
              {gpsError && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400">{gpsError}</p>
              )}
            </div>

            <PlaceSearchInput
              id="destination-input"
              label={t.modals.destination}
              value={destination}
              selectedPoint={destinationCoords}
              placeholder={t.locations.searchDestPlaceholder}
              required
              locationBias={pickupCoords ? { lat: pickupCoords.lat, lng: pickupCoords.lng } : locationBias}
              language={language}
              onChangeText={setDestination}
              onSelectPoint={(pt) => {
                setDestinationCoords(pt);
                if (pt && isValidGeoPoint(pickupCoords)) {
                  const km = calculateDistanceKm(pickupCoords, pt);
                  setEstimatedFareLkr(estimateFareFromDistance(stand.baseFareLkr, km));
                }
              }}
            />
          </div>

          {tripMetrics && (
            <div className="px-3.5 py-2 rounded-lg bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900/60 flex flex-wrap items-center justify-between gap-2 text-xs text-teal-900 dark:text-teal-200 tabular-nums">
              <span>
                {t.locations.distance}: <strong>{formatDistance(tripMetrics.distanceKm)}</strong> ·{' '}
                {t.locations.duration}: <strong>{tripMetrics.etaMin} {t.common.min}</strong>
              </span>
              <button
                type="button"
                onClick={() => setEstimatedFareLkr(tripMetrics.suggestedFare)}
                className="font-semibold underline hover:opacity-80"
              >
                {t.locations.suggestedFare}: LKR {tripMetrics.suggestedFare}
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="passengers-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {t.modals.passengers}
              </label>
              <select
                id="passengers-input"
                value={passengerCount}
                onChange={(e) => setPassengerCount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {[1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="fare-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {t.modals.estFare}
              </label>
              <input
                id="fare-input"
                type="number"
                min={100}
                step={10}
                value={estimatedFareLkr}
                onChange={(e) => setEstimatedFareLkr(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="override-driver"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {t.modals.allocationMode}
            </label>
            <select
              id="override-driver"
              value={manualDriverId}
              onChange={(e) => setManualDriverId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">{t.modals.autoFairQueue}</option>
              {availableDrivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {t.modals.manualOverride}: #{formatQueueNo(d.queueNumber)} {d.fullName} ({d.vehiclePlate})
                </option>
              ))}
            </select>
          </div>

          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {t.actions.cancel}
            </button>
            <button
              type="submit"
              disabled={!manualDriverId && !nextEligible.driver}
              className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              {t.actions.confirmAllocate}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
