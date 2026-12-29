import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Clock, Crosshair, Loader2, MapPin, QrCode, RotateCcw } from 'lucide-react';
import { TRANSLATIONS, UI_EXTRA_LABELS } from '../i18n/translations';
import {
  calculateDriverWaitEstimates,
  formatQueueNo,
  sortDriversByQueue,
} from '../utils/queueAlgorithm';
import { formatCoords, isValidGeoPoint, requestBrowserLocation } from '../utils/locationUtils';
import { LiveLocationsMap } from './LiveLocationsMap';
import type {
  Driver,
  DriverStatus,
  GeoPoint,
  Language,
  NextEligibleResult,
  StandSnapshot,
} from '../types';

interface DriverViewProps {
  snapshot: StandSnapshot;
  nextEligible: NextEligibleResult;
  language: Language;
  selectedDriverId: string;
  onSelectDriver: (driverId: string) => void;
  onChangeDriverStatus: (driverId: string, status: DriverStatus) => void;
  onShowDriverQr: (driver: Driver) => void;
  onRequestExchange: (payload: {
    rideId: string;
    fromDriverId: string;
    toDriverId: string;
    reason: string;
  }) => void;
  onUpdateDriverLocation: (driverId: string, location: GeoPoint | null, sharingEnabled: boolean) => void;
  onStandLocationResolved: (point: GeoPoint) => void;
}

export const DriverView: React.FC<DriverViewProps> = ({
  snapshot,
  nextEligible,
  language,
  selectedDriverId,
  onSelectDriver,
  onChangeDriverStatus,
  onShowDriverQr,
  onRequestExchange,
  onUpdateDriverLocation,
  onStandLocationResolved,
}) => {
  const t = TRANSLATIONS[language];
  const x = UI_EXTRA_LABELS[language];
  const { stand, drivers, missedTurns, rides } = snapshot;
  const activeDrivers = sortDriversByQueue(drivers);
  const me = activeDrivers.find((d) => d.id === selectedDriverId) ?? activeDrivers[0];

  const estimates = useMemo(
    () => calculateDriverWaitEstimates(stand, drivers, missedTurns, rides),
    [stand, drivers, missedTurns, rides]
  );
  const myEst = estimates.find((e) => e.driverId === me?.id);
  const myMissedTurns = missedTurns.filter(
    (m) => m.driverId === me?.id && (m.status === 'pending' || m.status === 'restored')
  );
  const myRides = rides.filter(
    (r) => r.actualDriverId === me?.id || r.originalDriverId === me?.id
  );
  const activeExchangeableRide = rides.find(
    (r) => r.actualDriverId === me?.id && (r.status === 'in_progress' || r.status === 'allocated')
  ) ?? rides.find((r) => r.status === 'in_progress' || r.status === 'allocated');

  const [targetDriverId, setTargetDriverId] = useState('');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsFeedback, setGpsFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pinMode, setPinMode] = useState(false);

  if (!me) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
        {t.queue.noMatch}
      </div>
    );
  }

  const handleExchangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExchangeableRide || !targetDriverId || reason.trim().length < 3) {
      setFeedback(x.exchangeSelectError);
      return;
    }
    onRequestExchange({
      rideId: activeExchangeableRide.id,
      fromDriverId: me.id,
      toDriverId: targetDriverId,
      reason: reason.trim(),
    });
    setReason('');
    setTargetDriverId('');
    setFeedback(x.exchangeSubmitted);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Driver Profile Switcher (for testing & admin preview) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {t.driver.welcome}, {me.fullName}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {stand.name} · {me.vehiclePlate} · {me.vehicleColor}
          </p>
        </div>
        <select
          aria-label={t.driver.viewAs}
          value={me.id}
          onChange={(e) => onSelectDriver(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          {activeDrivers.map((d) => (
            <option key={d.id} value={d.id}>
              {t.driver.viewAs} #{formatQueueNo(d.queueNumber)} {d.fullName}
            </option>
          ))}
        </select>
      </div>

      {/* Primary Driver Status Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 text-center md:text-left md:border-r md:border-slate-100 md:dark:border-slate-800 md:pr-6">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.driver.permanentQueueNo}
          </p>
          <p className="font-mono text-5xl font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-1">
            #{formatQueueNo(me.queueNumber)}
          </p>
          <button
            type="button"
            onClick={() => onShowDriverQr(me)}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90"
          >
            <QrCode className="w-4 h-4" />
            {t.actions.showQrPass}
          </button>
        </div>

        <div className="md:col-span-8 space-y-4">
          <div className="grid grid-cols-3 gap-4 text-center sm:text-left">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.driver.queuePosition}</p>
              <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {me.status === 'available' ? `#${myEst?.position ?? '-'}` : t.driver.paused}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center sm:justify-start gap-1">
                <Clock className="w-3 h-3" /> {t.driver.estWait}
              </p>
              <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {me.status === 'available'
                  ? myEst?.estimatedWaitMin === 0
                    ? t.queue.next
                    : `${myEst?.estimatedWaitMin ?? 0} ${t.common.min}`
                  : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.driver.completedToday}</p>
              <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {me.completedRidesToday}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              {t.driver.myAvailability}
            </p>
            <div className="flex flex-wrap gap-2">
              {(['available', 'temporarily_absent', 'on_break', 'offline'] as DriverStatus[]).map(
                (st) => {
                  const active = me.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onChangeDriverStatus(me.id, st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-amber-600 border-amber-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {t.status[st]}
                    </button>
                  );
                }
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
              {t.driver.nextEligibleAtStand}:{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {nextEligible.driver
                  ? `#${formatQueueNo(nextEligible.driver.queueNumber)} ${nextEligible.driver.fullName}`
                  : t.modals.noneAvailable}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* My Live Location Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100">
                {t.locations.myLiveLocation}
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t.locations.myLocationDesc}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPinMode((v) => !v)}
              className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                pinMode
                  ? 'bg-amber-500 border-amber-500 text-slate-950 font-semibold'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {pinMode ? t.locations.cancelPin : t.locations.pinOnMap}
            </button>
            {me.locationSharingEnabled ? (
              <button
                type="button"
                onClick={() => {
                  onUpdateDriverLocation(me.id, null, false);
                  setGpsFeedback({ kind: 'ok', text: t.locations.gpsStopped });
                }}
                className="h-8 px-3 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Crosshair className="w-3.5 h-3.5" />
                {t.locations.stopSharing}
              </button>
            ) : (
              <button
                type="button"
                disabled={gpsLoading}
                onClick={async () => {
                  setGpsLoading(true);
                  setGpsFeedback(null);
                  try {
                    const pt = await requestBrowserLocation();
                    onUpdateDriverLocation(me.id, pt, true);
                    setGpsFeedback({ kind: 'ok', text: t.locations.gpsShared });
                  } catch (err) {
                    setGpsFeedback({
                      kind: 'err',
                      text: err instanceof Error ? err.message : t.locations.searchPlaceError,
                    });
                  } finally {
                    setGpsLoading(false);
                  }
                }}
                className="h-8 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {gpsLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5" />
                )}
                {gpsLoading ? t.locations.locating : t.locations.shareMyGps}
              </button>
            )}
            {isValidGeoPoint(me.location) && (
              <button
                type="button"
                onClick={() => {
                  onUpdateDriverLocation(me.id, null, false);
                  setGpsFeedback({ kind: 'ok', text: t.locations.locationReset });
                }}
                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                {t.locations.resetToStand}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          <span>
            {isValidGeoPoint(me.location)
              ? `${
                  me.location.source === 'gps'
                    ? t.locations.sharingActive
                    : t.locations.pinnedLocation
                } · ${formatCoords(me.location)}`
              : t.locations.noGpsShared}
          </span>
          {gpsFeedback && (
            <span
              className={
                gpsFeedback.kind === 'ok'
                  ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                  : 'text-rose-700 dark:text-rose-400 font-medium'
              }
            >
              {gpsFeedback.text}
            </span>
          )}
        </div>

        <LiveLocationsMap
          stand={stand}
          drivers={[me]}
          rides={rides.filter(
            (r) =>
              r.actualDriverId === me.id &&
              (r.status === 'allocated' || r.status === 'in_progress')
          )}
          language={language}
          selectedDriverId={me.id}
          selectedRideId={
            rides.find(
              (r) =>
                r.actualDriverId === me.id &&
                (r.status === 'allocated' || r.status === 'in_progress')
            )?.id || null
          }
          pinMode={pinMode}
          compact
          containerClassName="h-[260px]"
          onMapClickPin={(pt) => {
            onUpdateDriverLocation(me.id, pt, false);
            setPinMode(false);
            setGpsFeedback({ kind: 'ok', text: t.locations.driverPinned });
          }}
          onStandLocationResolved={onStandLocationResolved}
        />
      </div>

      {/* Pending Missed Turns */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-3">
          <RotateCcw className="w-4 h-4 text-amber-600" />
          <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100">
            {t.driver.myMissedTurns} ({myMissedTurns.length})
          </h3>
        </div>
        {myMissedTurns.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t.driver.noMissedTurns}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {myMissedTurns.map((mt) => (
              <div key={mt.id} className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-slate-800 dark:text-slate-200">
                  {x.missedOpportunity} ({mt.reason in t.status ? t.status[mt.reason as DriverStatus] : mt.reason.replace('_', ' ')})
                </span>
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  {mt.status === 'restored' ? t.driver.restoredPriority : t.driver.savedUntilReturn}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Digital Ride Exchange Request Form */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-3">
          <ArrowLeftRight className="w-4 h-4 text-amber-600" />
          <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100">
            {t.actions.requestExchange}
          </h3>
        </div>
        {!activeExchangeableRide ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t.driver.noExchangeableRide}
          </p>
        ) : (
          <form onSubmit={handleExchangeSubmit} className="space-y-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.driver.activeTrip}: <span className="font-medium text-slate-800 dark:text-slate-200">{activeExchangeableRide.pickupLocation} → {activeExchangeableRide.destination}</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ex-peer" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t.driver.transferTo}
                </label>
                <select
                  id="ex-peer"
                  value={targetDriverId}
                  onChange={(e) => setTargetDriverId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">{t.driver.chooseDriver}</option>
                  {activeDrivers
                    .filter((d) => d.id !== me.id && d.status === 'available')
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        #{formatQueueNo(d.queueNumber)} {d.fullName}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label htmlFor="ex-reason" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t.driver.reason}
                </label>
                <input
                  id="ex-reason"
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={x.exchangeReasonPlaceholder}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              {feedback && <p className="text-xs text-emerald-700 dark:text-emerald-400">{feedback}</p>}
              <button
                type="submit"
                className="ml-auto px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold"
              >
                {t.actions.submitExchange}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Personal Stats & Ride History */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="grid grid-cols-3 gap-4 pb-5 mb-5 border-b border-slate-100 dark:border-slate-800 text-center">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.driver.thisWeek}</p>
            <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {me.completedRidesWeek}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.driver.thisMonth}</p>
            <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {me.completedRidesMonth}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.driver.allTime}</p>
            <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {me.completedRidesTotal}
            </p>
          </div>
        </div>

        <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100 mb-3">
          {t.driver.recentTrips}
        </h3>
        {myRides.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.driver.noTrips}</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {myRides.slice(0, 6).map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {r.pickupLocation} → {r.destination}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.allocationType[r.allocationType]} · {x.rideStatus[r.status]}
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                  LKR {r.estimatedFareLkr}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
