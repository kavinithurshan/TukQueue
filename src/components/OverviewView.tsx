import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Plus, QrCode } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  calculateFairnessMetrics,
  formatQueueNo,
  sortDriversByQueue,
} from '../utils/queueAlgorithm';
import type {
  AppSection,
  DriverStatus,
  Language,
  NextEligibleResult,
  StandSnapshot,
} from '../types';

interface OverviewViewProps {
  snapshot: StandSnapshot;
  nextEligible: NextEligibleResult;
  language: Language;
  onOpenNewRide: () => void;
  onOpenQrScan: () => void;
  onNavigate: (section: AppSection) => void;
  onQuickCompleteRide: (rideId: string) => void;
}

const STATUS_TEXT_COLOR: Record<DriverStatus, string> = {
  available: 'text-emerald-700 dark:text-emerald-400',
  temporarily_absent: 'text-rose-700 dark:text-rose-400',
  on_ride: 'text-sky-700 dark:text-sky-400',
  on_break: 'text-amber-700 dark:text-amber-400',
  offline: 'text-slate-500 dark:text-slate-400',
};

export const OverviewView: React.FC<OverviewViewProps> = ({
  snapshot,
  nextEligible,
  language,
  onOpenNewRide,
  onOpenQrScan,
  onNavigate,
  onQuickCompleteRide,
}) => {
  const t = TRANSLATIONS[language];
  const { stand, drivers, missedTurns, rides, auditLogs } = snapshot;
  const activeDrivers = sortDriversByQueue(drivers);
  const availableCount = activeDrivers.filter((d) => d.status === 'available').length;
  const absentCount = activeDrivers.filter(
    (d) =>
      d.status === 'temporarily_absent' || d.status === 'on_break' || d.status === 'offline'
  ).length;
  const onRideCount = activeDrivers.filter((d) => d.status === 'on_ride').length;
  const pendingRecoveries = missedTurns.filter(
    (m) => m.status === 'pending' || m.status === 'restored'
  ).length;
  const fairness = calculateFairnessMetrics(activeDrivers);
  const ridesToday = activeDrivers.reduce((sum, d) => sum + d.completedRidesToday, 0);
  const activeRides = rides.filter((r) => r.status === 'in_progress' || r.status === 'allocated');

  const chartData = activeDrivers.map((d) => ({
    name: `#${formatQueueNo(d.queueNumber)}`,
    rides: d.completedRidesToday,
    missed: d.missedTurnsCount,
    driverName: d.fullName,
  }));

  return (
    <div className="space-y-6">
      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.kpi.totalDrivers, value: activeDrivers.length, sub: `${t.kpi.capacity} ${stand.capacity}` },
          { label: t.kpi.available, value: availableCount, sub: `${onRideCount} ${t.kpi.currentlyOnRide}` },
          { label: t.kpi.absent, value: absentCount, sub: `${pendingRecoveries} ${t.kpi.pendingRecoveryShort}` },
          { label: t.kpi.ridesToday, value: ridesToday, sub: `${t.kpi.fairnessShort} ${fairness.fairnessScore}%` },
        ].map((card, idx) => (
          <div
            key={card.label}
            style={{ animationDelay: `${idx * 55}ms` }}
            className="animate-fade-up hover-lift bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Focal Anchor: Next Eligible Driver & Active Dispatch */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 animate-fade-up anim-delay-2 hover-lift bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-amber-700 dark:text-amber-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-live-dot shrink-0" />
              {t.kpi.nextEligible} · {t.allocationType[nextEligible.allocationType]}
            </p>
            {nextEligible.driver ? (
              <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="font-mono text-4xl font-bold text-slate-900 dark:text-white tabular-nums">
                  #{formatQueueNo(nextEligible.driver.queueNumber)}
                </span>
                <span className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {nextEligible.driver.fullName}
                </span>
                <span className="font-mono text-sm text-slate-500 dark:text-slate-400">
                  {nextEligible.driver.vehiclePlate}
                </span>
              </div>
            ) : (
              <p className="mt-3 text-lg font-semibold text-slate-700 dark:text-slate-300">
                {t.overview.noDriverAvailable}
              </p>
            )}
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              {nextEligible.explanation}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenNewRide}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {t.actions.allocateNext}
            </button>
            <button
              type="button"
              onClick={onOpenQrScan}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <QrCode className="w-4 h-4" />
              {t.actions.scanQr}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('queue')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 transition-colors sm:ml-auto whitespace-nowrap"
            >
              {t.actions.manageQueue}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100">
              {t.overview.activeRides} ({activeRides.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('operator')}
              className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline"
            >
              {t.nav.operator}
            </button>
          </div>

          {activeRides.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 py-6">
              {t.overview.noActiveRides}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
              {activeRides.slice(0, 3).map((ride) => {
                const drv = drivers.find((d) => d.id === ride.actualDriverId);
                return (
                  <div key={ride.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {ride.pickupLocation} → {ride.destination}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {drv ? `#${formatQueueNo(drv.queueNumber)} ${drv.fullName}` : '—'} · LKR {ride.estimatedFareLkr} · {ride.estimatedDurationMin}{t.common.min}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onQuickCompleteRide(ride.id)}
                      className="px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-xs font-medium shrink-0 whitespace-nowrap"
                    >
                      {t.actions.complete}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Live Queue Sequence Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100">
            {t.overview.queueSequenceTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {t.overview.cursorAt} #{formatQueueNo(stand.currentCursorQueueNo)} · {t.overview.avgRide} {stand.avgRideDurationMin} {t.common.min}
          </p>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-8 xl:grid-cols-15 gap-1.5">
          {activeDrivers.slice(0, 15).map((d) => {
            const isNext = nextEligible.driver?.id === d.id;
            return (
              <div
                key={d.id}
                className={`px-1 py-2 rounded-lg border text-center transition-colors min-w-0 ${
                  isNext
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50'
                }`}
              >
                <p className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatQueueNo(d.queueNumber)}
                </p>
                <p className={`text-[10px] font-medium mt-0.5 leading-tight whitespace-nowrap ${STATUS_TEXT_COLOR[d.status]}`}>
                  {t.statusShort[d.status]}
                </p>
                {d.pendingRecoveryCount > 0 && (
                  <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 mt-0.5 tabular-nums">
                    +{d.pendingRecoveryCount}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Fairness Chart & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100">
                {t.overview.dailyDistTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {t.stands.avgLabel} {fairness.averageRides} · {fairness.minRides}–{fairness.maxRides} · {t.kpi.spread} {fairness.spread}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline"
            >
              {t.actions.fullAnalytics}
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid rgba(148,163,184,0.3)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="rides" name={t.analytics.completedRides} fill="#d97706" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100 mb-4">
            {t.overview.recentActivity}
          </h2>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              {t.overview.noActivity}
            </p>
          ) : (
            <div className="space-y-4">
              {auditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="pb-3.5 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {log.action.replace(/_/g, ' ')}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {new Date(log.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {log.detail}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
