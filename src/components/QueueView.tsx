import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FlaskConical,
  Plus,
  QrCode,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  calculateDriverWaitEstimates,
  formatQueueNo,
  runQueueScenarioSuite,
  sortDriversByQueue,
} from '../utils/queueAlgorithm';
import type {
  Driver,
  DriverStatus,
  Language,
  NextEligibleResult,
  ScenarioResult,
  StandSnapshot,
} from '../types';

interface QueueViewProps {
  snapshot: StandSnapshot;
  nextEligible: NextEligibleResult;
  language: Language;
  onChangeDriverStatus: (driverId: string, status: DriverStatus) => void;
  onAddDriver: (driver: { fullName: string; vehiclePlate: string; vehicleColor: string }) => void;
  onRemoveDriver: (driverId: string) => void;
  onShowDriverQr: (driver: Driver) => void;
  onToggleRecoveryPriority: (enabled: boolean) => void;
  onOpenNewRide: () => void;
}

const STATUS_STYLE: Record<DriverStatus, string> = {
  available: 'text-emerald-700 dark:text-emerald-400',
  temporarily_absent: 'text-rose-700 dark:text-rose-400',
  on_ride: 'text-sky-700 dark:text-sky-400',
  on_break: 'text-amber-700 dark:text-amber-400',
  offline: 'text-slate-500 dark:text-slate-400',
};

export const QueueView: React.FC<QueueViewProps> = ({
  snapshot,
  nextEligible,
  language,
  onChangeDriverStatus,
  onAddDriver,
  onRemoveDriver,
  onShowDriverQr,
  onToggleRecoveryPriority,
  onOpenNewRide,
}) => {
  const t = TRANSLATIONS[language];
  const { stand, drivers, missedTurns, rides } = snapshot;

  const [queryText, setQueryText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleColor, setVehicleColor] = useState('Amber Yellow');
  const [formError, setFormError] = useState('');
  const [scenarios, setScenarios] = useState<ScenarioResult[] | null>(null);
  const [runningTests, setRunningTests] = useState(false);

  const estimates = useMemo(
    () => calculateDriverWaitEstimates(stand, drivers, missedTurns, rides),
    [stand, drivers, missedTurns, rides]
  );
  const estMap = useMemo(() => new Map(estimates.map((e) => [e.driverId, e])), [estimates]);

  const filteredDrivers = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return sortDriversByQueue(drivers).filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.fullName.toLowerCase().includes(q) ||
        d.vehiclePlate.toLowerCase().includes(q) ||
        formatQueueNo(d.queueNumber).includes(q)
      );
    });
  }, [drivers, queryText, statusFilter]);

  const activeMissedTurns = missedTurns.filter(
    (m) => m.status === 'pending' || m.status === 'restored'
  );

  const handleRunScenarios = async () => {
    setRunningTests(true);
    try {
      const res = await fetch('/api/queue/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stand, drivers }),
      });
      if (res.ok) {
        const data = (await res.json()) as { results: ScenarioResult[] };
        setScenarios(data.results);
      } else {
        setScenarios(runQueueScenarioSuite(stand, drivers));
      }
    } catch {
      setScenarios(runQueueScenarioSuite(stand, drivers));
    } finally {
      setRunningTests(false);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setFormError('Driver name must be at least 2 characters.');
      return;
    }
    if (vehiclePlate.trim().length < 4) {
      setFormError('Enter a valid Sri Lankan vehicle plate (e.g. WP-ABC-1234).');
      return;
    }
    onAddDriver({
      fullName: fullName.trim(),
      vehiclePlate: vehiclePlate.trim().toUpperCase(),
      vehicleColor,
    });
    setFullName('');
    setVehiclePlate('');
    setFormError('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <select
            aria-label="Filter drivers by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="all">{t.queue.allStatuses}</option>
            <option value="available">{t.status.available}</option>
            <option value="temporarily_absent">{t.status.temporarily_absent}</option>
            <option value="on_ride">{t.status.on_ride}</option>
            <option value="on_break">{t.status.on_break}</option>
            <option value="offline">{t.status.offline}</option>
          </select>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={stand.recoveryPriorityEnabled}
              onChange={(e) => onToggleRecoveryPriority(e.target.checked)}
              className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
            />
            {t.queue.turnRecoveryPriority}
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRunScenarios}
            disabled={runningTests}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            {runningTests ? t.actions.testing : t.actions.runSimulation}
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.actions.addDriver}
          </button>
          <button
            type="button"
            onClick={onOpenNewRide}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap"
          >
            {t.actions.allocateNext}
          </button>
        </div>
      </div>

      {/* Algorithm Verification Results Drawer */}
      {scenarios && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100">
                {t.queue.verificationTitle} ({scenarios.filter((s) => s.passed).length}/{scenarios.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.queue.verificationSub}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setScenarios(null)}
              aria-label="Close test results"
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {scenarios.map((s) => (
              <div
                key={s.id}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {s.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span className="truncate">{s.title}</span>
                </div>
                <p className="text-[11px] font-mono text-slate-600 dark:text-slate-400 mt-1.5">
                  Result: {s.actual}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pending Missed Turns Recovery Panel */}
      {activeMissedTurns.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/70 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100">
              {t.queue.missedTurnsTitle} ({activeMissedTurns.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.queue.missedTurnsSub}
            </p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {activeMissedTurns.map((mt) => {
              const drv = drivers.find((d) => d.id === mt.driverId);
              const cover = drivers.find((d) => d.id === mt.coveredByDriverId);
              return (
                <div
                  key={mt.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div className="text-slate-800 dark:text-slate-200">
                    <span className="font-mono font-semibold">
                      #{drv ? formatQueueNo(drv.queueNumber) : '--'}
                    </span>{' '}
                    {drv?.fullName ?? mt.driverId}{' '}
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      · {mt.reason.replace('_', ' ')} · {t.operator.covering}: #
                      {cover ? formatQueueNo(cover.queueNumber) : '--'} {cover?.fullName ?? ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                      {mt.status === 'restored' ? t.queue.readyForRecovery : t.queue.waitingForReturn}
                    </span>
                    {drv && drv.status !== 'available' && (
                      <button
                        type="button"
                        onClick={() => onChangeDriverStatus(drv.id, 'available')}
                        className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                      >
                        {t.actions.returnToStand}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Queue Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/50">
                <th className="py-3 px-4">{t.common.queueNo}</th>
                <th className="py-3 px-4">{t.common.driver}</th>
                <th className="py-3 px-4">{t.common.vehicle}</th>
                <th className="py-3 px-4">{t.queue.availabilityStatus}</th>
                <th className="py-3 px-4 text-right">{t.common.ridesToday}</th>
                <th className="py-3 px-4 text-right">{t.common.estWait}</th>
                <th className="py-3 px-4 text-right">{t.common.recovery}</th>
                <th className="py-3 px-4 text-right">{t.queue.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filteredDrivers.map((d) => {
                const isNext = nextEligible.driver?.id === d.id;
                const est = estMap.get(d.id);
                return (
                  <tr
                    key={d.id}
                    className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                      isNext ? 'bg-amber-50/50 dark:bg-amber-950/20' : ''
                    }`}
                  >
                    <td className="py-3 px-4 font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      #{formatQueueNo(d.queueNumber)}
                      {isNext && (
                        <span className="ml-2 text-[11px] font-sans font-semibold text-amber-700 dark:text-amber-400">
                          {t.queue.next}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{d.fullName}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{d.vehicleColor}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 dark:text-slate-300">
                      {d.vehiclePlate}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Availability status for ${d.fullName}`}
                        value={d.status}
                        onChange={(e) => onChangeDriverStatus(d.id, e.target.value as DriverStatus)}
                        className={`px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-500 ${STATUS_STYLE[d.status]}`}
                      >
                        <option value="available">{t.status.available}</option>
                        <option value="temporarily_absent">{t.status.temporarily_absent}</option>
                        <option value="on_ride">{t.status.on_ride}</option>
                        <option value="on_break">{t.status.on_break}</option>
                        <option value="offline">{t.status.offline}</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {d.completedRidesToday}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
                      {d.status === 'available'
                        ? est?.estimatedWaitMin === 0
                          ? t.queue.now
                          : `${est?.estimatedWaitMin ?? 0} ${t.common.min}`
                        : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                      {d.pendingRecoveryCount > 0 ? (
                        <span className="font-semibold text-amber-700 dark:text-amber-400">
                          {d.pendingRecoveryCount} {t.queue.pending}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onShowDriverQr(d)}
                        aria-label={`View QR for ${d.fullName}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-slate-100 dark:hover:bg-slate-800 mr-1"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveDriver(d.id)}
                        aria-label={`Deactivate ${d.fullName}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredDrivers.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t.queue.noMatch}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register Driver Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.queue.registerTitle}
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100">
                {t.queue.registerTitle}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="p-5 space-y-4">
              <div>
                <label htmlFor="drv-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.queue.fullName}
                </label>
                <input
                  id="drv-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Kamal Fernando"
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label htmlFor="drv-plate" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.queue.plateNumber}
                </label>
                <input
                  id="drv-plate"
                  type="text"
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value)}
                  placeholder="WP-ABX-9021"
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label htmlFor="drv-color" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.queue.vehicleColor}
                </label>
                <select
                  id="drv-color"
                  value={vehicleColor}
                  onChange={(e) => setVehicleColor(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option>Amber Yellow</option>
                  <option>Forest Green</option>
                  <option>Classic Red</option>
                  <option>Royal Blue</option>
                </select>
              </div>
              {formError && <p className="text-xs text-rose-600">{formError}</p>}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {t.actions.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold"
                >
                  {t.actions.assignQueueNo}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
