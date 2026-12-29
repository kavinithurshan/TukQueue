import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { TRANSLATIONS, UI_EXTRA_LABELS } from '../i18n/translations';
import { formatQueueNo } from '../utils/queueAlgorithm';
import type { Language, StandSnapshot } from '../types';

interface ExchangesViewProps {
  snapshot: StandSnapshot;
  language: Language;
  onApproveExchange: (exchangeId: string) => void;
  onRejectExchange: (exchangeId: string) => void;
}

export const ExchangesView: React.FC<ExchangesViewProps> = ({
  snapshot,
  language,
  onApproveExchange,
  onRejectExchange,
}) => {
  const t = TRANSLATIONS[language];
  const x = UI_EXTRA_LABELS[language];
  const { drivers, rides, exchanges } = snapshot;
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const filtered = exchanges.filter((ex) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return ex.status === 'pending_approval' || ex.status === 'pending_peer';
    return ex.status === filter;
  });

  const driverLabel = (id: string) => {
    const d = drivers.find((item) => item.id === id);
    return d ? `#${formatQueueNo(d.queueNumber)} ${d.fullName}` : id;
  };

  return (
    <div className="space-y-6">
      {/* Exchange Requests Ledger */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.exchanges.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.exchanges.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filter === tab
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {t.exchanges[tab]}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3">{t.exchanges.originalDriver}</th>
                <th className="py-2.5 px-3">{t.exchanges.actualDriver}</th>
                <th className="py-2.5 px-3">{t.exchanges.trip}</th>
                <th className="py-2.5 px-3">{t.exchanges.reason}</th>
                <th className="py-2.5 px-3">{t.exchanges.status}</th>
                <th className="py-2.5 px-3 text-right">{t.exchanges.action}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((ex) => {
                const ride = rides.find((r) => r.id === ex.rideId);
                const pending = ex.status === 'pending_approval' || ex.status === 'pending_peer';
                return (
                  <tr key={ex.id}>
                    <td className="py-3 px-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {driverLabel(ex.fromDriverId)}
                    </td>
                    <td className="py-3 px-3 text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {driverLabel(ex.toDriverId)}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400">
                      {ride ? `${ride.pickupLocation} → ${ride.destination}` : ex.rideId}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate">
                      {ex.reason}
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold">
                      <span
                        className={
                          ex.status === 'approved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : ex.status === 'rejected'
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {t.exchangeStatus[ex.status]}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {pending ? (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => onApproveExchange(ex.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium"
                          >
                            <Check className="w-3 h-3" />
                            {t.actions.approve}
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectExchange(ex.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium"
                          >
                            <X className="w-3 h-3" />
                            {t.actions.reject}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">{t.exchanges.finalized}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                    {t.exchanges.noExchanges}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complete Ride History Ledger */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100 mb-4">
          {t.exchanges.historyTitle} ({rides.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3">{t.exchanges.route}</th>
                <th className="py-2.5 px-3">{t.exchanges.originalDriver}</th>
                <th className="py-2.5 px-3">{t.exchanges.actualDriver}</th>
                <th className="py-2.5 px-3">{t.exchanges.allocationRule}</th>
                <th className="py-2.5 px-3 text-right">{t.exchanges.fareLkr}</th>
                <th className="py-2.5 px-3">{t.exchanges.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rides.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                    {r.pickupLocation} → {r.destination}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                    {driverLabel(r.originalDriverId)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200">
                    {driverLabel(r.actualDriverId)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">
                    {t.allocationType[r.allocationType]}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {r.estimatedFareLkr}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-700 dark:text-slate-300">
                    {x.rideStatus[r.status]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
