import React, { useState } from 'react';
import { MapPin, Plus, X } from 'lucide-react';
import { TRANSLATIONS, UI_EXTRA_LABELS } from '../i18n/translations';
import { formatQueueNo } from '../utils/queueAlgorithm';
import type { Language, StandSnapshot } from '../types';

interface StandsViewProps {
  stands: StandSnapshot[];
  activeStandId: string;
  language: Language;
  onSelectStand: (standId: string) => void;
  onCreateStand: (payload: {
    name: string;
    city: string;
    district: string;
    capacity: number;
    avgRideDurationMin: number;
    baseFareLkr: number;
  }) => void;
}

export const StandsView: React.FC<StandsViewProps> = ({
  stands,
  activeStandId,
  language,
  onSelectStand,
  onCreateStand,
}) => {
  const t = TRANSLATIONS[language];
  const x = UI_EXTRA_LABELS[language];
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('Western');
  const [capacity, setCapacity] = useState(15);
  const [avgRideDurationMin, setAvgRideDurationMin] = useState(15);
  const [baseFareLkr, setBaseFareLkr] = useState(350);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3 || city.trim().length < 2) return;
    onCreateStand({
      name: name.trim(),
      city: city.trim(),
      district: district.trim(),
      capacity,
      avgRideDurationMin,
      baseFareLkr,
    });
    setName('');
    setCity('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {t.stands.title} ({stands.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.stands.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          {t.actions.addStand}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {stands.map((snap) => {
          const s = snap.stand;
          const active = s.id === activeStandId;
          const available = snap.drivers.filter((d) => d.status === 'available').length;
          return (
            <div
              key={s.id}
              className={`bg-white dark:bg-slate-900 border rounded-xl overflow-hidden flex flex-col ${
                active
                  ? 'border-amber-500'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="relative h-40 bg-slate-800 overflow-hidden">
                {s.bannerImage ? (
                  <img
                    src={s.bannerImage}
                    alt={`${s.name} in ${s.city}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900 text-slate-400">
                    <MapPin className="w-8 h-8" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <p className="font-display font-bold text-base truncate">{s.name}</p>
                  <p className="text-xs text-slate-200">
                    {s.city} · {s.district} {x.province}
                  </p>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                      {snap.drivers.length}/{s.capacity}
                    </p>
                    <p className="text-[11px] text-slate-500">{t.stands.driversLabel}</p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {available}
                    </p>
                    <p className="text-[11px] text-slate-500">{t.stands.readyLabel}</p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                      #{formatQueueNo(s.currentCursorQueueNo)}
                    </p>
                    <p className="text-[11px] text-slate-500">{t.stands.cursorLabel}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <span>{t.stands.baseLabel} LKR {s.baseFareLkr} · {t.stands.avgLabel} {s.avgRideDurationMin} {t.common.min}</span>
                  <button
                    type="button"
                    onClick={() => onSelectStand(s.id)}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                        : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                    }`}
                  >
                    {active ? t.actions.activeStand : t.actions.switchHere}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.stands.createTitle}
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100">
                {t.stands.createTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                aria-label={t.actions.cancel}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label htmlFor="st-name" className="block text-xs font-medium mb-1">{t.stands.standName}</label>
                <input
                  id="st-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={x.standNamePlaceholder}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="st-city" className="block text-xs font-medium mb-1">{t.stands.city}</label>
                  <input
                    id="st-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={x.cityPlaceholder}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="st-dist" className="block text-xs font-medium mb-1">{t.stands.province}</label>
                  <input
                    id="st-dist"
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="st-cap" className="block text-xs font-medium mb-1">{t.stands.capacity}</label>
                  <input
                    id="st-cap"
                    type="number"
                    min={5}
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="st-dur" className="block text-xs font-medium mb-1">{t.stands.avgMin}</label>
                  <input
                    id="st-dur"
                    type="number"
                    min={5}
                    value={avgRideDurationMin}
                    onChange={(e) => setAvgRideDurationMin(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="st-fare" className="block text-xs font-medium mb-1">{t.stands.baseLkr}</label>
                  <input
                    id="st-fare"
                    type="number"
                    min={100}
                    value={baseFareLkr}
                    onChange={(e) => setBaseFareLkr(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300">
                  {t.actions.cancel}
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold">
                  {t.actions.createStand}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
