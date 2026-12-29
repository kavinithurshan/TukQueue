import React from 'react';
import { Check, MapPin, Plus, QrCode, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { formatQueueNo, sortDriversByQueue } from '../utils/queueAlgorithm';
import { calculateDistanceKm, formatDistance, isValidGeoPoint } from '../utils/locationUtils';
import type { Language, NextEligibleResult, StandSnapshot } from '../types';

interface OperatorViewProps {
  snapshot: StandSnapshot;
  nextEligible: NextEligibleResult;
  language: Language;
  onOpenNewRide: () => void;
  onOpenQrScan: () => void;
  onCompleteRide: (rideId: string) => void;
  onApproveExchange: (exchangeId: string) => void;
  onRejectExchange: (exchangeId: string) => void;
  onViewRideOnMap: (rideId: string) => void;
}

export const OperatorView: React.FC<OperatorViewProps> = ({
  snapshot,
  nextEligible,
  language,
  onOpenNewRide,
  onOpenQrScan,
  onCompleteRide,
  onApproveExchange,
  onRejectExchange,
  onViewRideOnMap,
}) => {
  const t = TRANSLATIONS[language];
  const { drivers, rides, exchanges } = snapshot;

  const activeRides = rides.filter((r) => r.status === 'in_progress' || r.status === 'allocated');
  const recentCompleted = rides.filter((r) => r.status === 'completed').slice(0, 6);
  const pendingExchanges = exchanges.filter(
    (e) => e.status === 'pending_approval' || e.status === 'pending_peer'
  );
  const queueOrder = sortDriversByQueue(drivers);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Dispatch Controls & Active Rides */}
      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
            {t.kpi.nextEligible}
          </p>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
            <div>
              {nextEligible.driver ? (
                <>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    <span className="font-mono mr-2 tabular-nums">
                      #{formatQueueNo(nextEligible.driver.queueNumber)}
                    </span>
                    {nextEligible.driver.fullName}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
                    {nextEligible.driver.vehiclePlate} · {t.allocationType[nextEligible.allocationType]}
                  </p>
                </>
              ) : (
                <h2 className="font-display text-xl font-bold text-slate-700 dark:text-slate-300">
                  {t.overview.noDriverAvailable}
                </h2>
              )}
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
                {nextEligible.explanation}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenQrScan}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <QrCode className="w-4 h-4" />
                {t.actions.scanQr}
              </button>
              <button
                type="button"
                onClick={onOpenNewRide}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {t.actions.newRide}
              </button>
            </div>
          </div>
        </div>

        {/* Active Rides */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100 mb-4">
            {t.operator.activeInProgress} ({activeRides.length})
          </h3>
          {activeRides.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              {t.operator.noActiveProgress}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeRides.map((ride) => {
                const actual = drivers.find((d) => d.id === ride.actualDriverId);
                const orig = drivers.find((d) => d.id === ride.originalDriverId);
                return (
                  <div
                    key={ride.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {ride.pickupLocation} → {ride.destination}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {t.common.driver}: #{actual ? formatQueueNo(actual.queueNumber) : '--'} {actual?.fullName ?? ''} · LKR {ride.estimatedFareLkr}
                        {isValidGeoPoint(ride.pickupCoords) && isValidGeoPoint(ride.destinationCoords) && (
                          <span>
                            {' '}· {formatDistance(calculateDistanceKm(ride.pickupCoords, ride.destinationCoords))}
                          </span>
                        )}
                        {orig && orig.id !== actual?.id && (
                          <span className="text-amber-700 dark:text-amber-400">
                            {' '}· {t.operator.covering} #{formatQueueNo(orig.queueNumber)}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewRideOnMap(ride.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap"
                      >
                        <MapPin className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        {t.locations.viewOnMap}
                      </button>
                      <button
                        type="button"
                        onClick={() => onCompleteRide(ride.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {t.actions.completeRide}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pending Exchange Approvals */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100 mb-4">
            {t.operator.pendingTransfers} ({pendingExchanges.length})
          </h3>
          {pendingExchanges.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
              {t.operator.noPendingTransfers}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pendingExchanges.map((ex) => {
                const from = drivers.find((d) => d.id === ex.fromDriverId);
                const to = drivers.find((d) => d.id === ex.toDriverId);
                return (
                  <div key={ex.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        #{from ? formatQueueNo(from.queueNumber) : '--'} {from?.fullName} → #{to ? formatQueueNo(to.queueNumber) : '--'} {to?.fullName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{ex.reason}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRejectExchange(ex.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <X className="w-3.5 h-3.5" />
                        {t.actions.reject}
                      </button>
                      <button
                        type="button"
                        onClick={() => onApproveExchange(ex.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {t.actions.approve}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recently Completed */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100 mb-3">
            {t.operator.recentlyCompleted}
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {recentCompleted.map((r) => {
              const drv = drivers.find((d) => d.id === r.actualDriverId);
              return (
                <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-800 dark:text-slate-200 truncate">
                    {r.pickupLocation} → {r.destination}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                    #{drv ? formatQueueNo(drv.queueNumber) : '--'} · LKR {r.estimatedFareLkr}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Compact Live Queue Board */}
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 h-fit">
        <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100 mb-3">
          {t.operator.liveStandQueue}
        </h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[600px] overflow-y-auto">
          {queueOrder.map((d) => {
            const isNext = nextEligible.driver?.id === d.id;
            return (
              <div
                key={d.id}
                className={`py-2.5 px-2 rounded-md flex items-center justify-between gap-2 text-xs ${
                  isNext ? 'bg-amber-50 dark:bg-amber-950/30 font-semibold' : ''
                }`}
              >
                <div className="min-w-0">
                  <span className="font-mono text-slate-900 dark:text-slate-100 mr-2 tabular-nums">
                    #{formatQueueNo(d.queueNumber)}
                  </span>
                  <span className="text-slate-800 dark:text-slate-200 truncate">{d.fullName}</span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                  {d.pendingRecoveryCount > 0 ? `+${d.pendingRecoveryCount} · ` : ''}
                  {t.status[d.status]}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
