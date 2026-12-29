import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { TRANSLATIONS, UI_EXTRA_LABELS } from '../i18n/translations';
import {
  calculateFairnessMetrics,
  formatQueueNo,
  sortDriversByQueue,
} from '../utils/queueAlgorithm';
import type { Language, StandSnapshot } from '../types';

interface AnalyticsViewProps {
  snapshot: StandSnapshot;
  language: Language;
}

const PIE_COLORS = ['#d97706', '#059669', '#0284c7', '#6366f1', '#64748b'];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ snapshot, language }) => {
  const t = TRANSLATIONS[language];
  const x = UI_EXTRA_LABELS[language];
  const { stand, drivers, rides } = snapshot;
  const [range, setRange] = useState<'today' | 'week' | 'month' | 'total'>('today');
  const [exporting, setExporting] = useState(false);

  const activeDrivers = sortDriversByQueue(drivers);
  const fairness = calculateFairnessMetrics(activeDrivers);

  const barData = activeDrivers.map((d) => ({
    name: `#${formatQueueNo(d.queueNumber)}`,
    completed:
      range === 'today'
        ? d.completedRidesToday
        : range === 'week'
        ? d.completedRidesWeek
        : range === 'month'
        ? d.completedRidesMonth
        : d.completedRidesTotal,
    missed: d.missedTurnsCount,
    recovery: d.pendingRecoveryCount,
  }));

  const typeCounts = new Map<string, number>();
  for (const r of rides) {
    const label = t.allocationType[r.allocationType];
    typeCounts.set(label, (typeCounts.get(label) ?? 0) + 1);
  }
  const pieData = Array.from(typeCounts.entries()).map(([name, value]) => ({ name, value }));

  const rangeLabel =
    range === 'today'
      ? t.analytics.daily
      : range === 'week'
      ? t.analytics.weekly
      : range === 'month'
      ? t.analytics.monthly
      : t.analytics.allTime;

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/reports/csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ standName: stand.name, drivers: activeDrivers }),
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tukqueue-${stand.id}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      // client fallback CSV
      const header = 'Queue,Driver,Plate,Status,Today,Week,Month,Total,Missed,Recovery\n';
      const rows = activeDrivers
        .map(
          (d) =>
            `"${formatQueueNo(d.queueNumber)}","${d.fullName.replace(/"/g, '""')}","${d.vehiclePlate}","${d.status}",${d.completedRidesToday},${d.completedRidesWeek},${d.completedRidesMonth},${d.completedRidesTotal},${d.missedTurnsCount},${d.pendingRecoveryCount}`
        )
        .join('\n');
      const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tukqueue-${stand.id}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {([
            { id: 'today', label: t.analytics.daily },
            { id: 'week', label: t.analytics.weekly },
            { id: 'month', label: t.analytics.monthly },
            { id: 'total', label: t.analytics.allTime },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRange(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                range === item.id
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={exporting}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          {exporting ? t.analytics.preparing : t.actions.exportCsv}
        </button>
      </div>

      {/* Fairness Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.kpi.fairnessIndex, value: `${fairness.fairnessScore}%`, sub: t.kpi.varianceAdjusted },
          { label: t.kpi.avgRidesPerDriver, value: fairness.averageRides, sub: t.kpi.todayAtStand },
          { label: t.kpi.minMaxSpread, value: `${fairness.minRides} – ${fairness.maxRides}`, sub: `${t.kpi.spread}: ${fairness.spread}` },
          { label: t.kpi.totalMissedTurns, value: activeDrivers.reduce((s, d) => s + d.missedTurnsCount, 0), sub: t.kpi.trackedForRecovery },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100 mb-4">
            {t.analytics.chartDistTitle} ({rangeLabel})
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="completed" name={t.analytics.completedRides} fill="#d97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="missed" name={t.analytics.missedTurns} fill="#64748b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100 mb-4">
            {t.analytics.breakdownTitle}
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData.length > 0 ? pieData : [{ name: x.noRides, value: 1 }]}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {(pieData.length > 0 ? pieData : [{ name: x.noRides, value: 1 }]).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
