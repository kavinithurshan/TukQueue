import React, { useState } from 'react';
import { CheckCircle2, MessageSquarePlus } from 'lucide-react';
import { TRANSLATIONS, UI_EXTRA_LABELS } from '../i18n/translations';
import { formatQueueNo } from '../utils/queueAlgorithm';
import type { ComplaintCategory, Language, StandSnapshot } from '../types';

interface ComplaintsViewProps {
  snapshot: StandSnapshot;
  language: Language;
  onSubmitComplaint: (payload: {
    driverId: string;
    category: ComplaintCategory;
    subject: string;
    description: string;
  }) => void;
  onResolveComplaint: (complaintId: string, resolutionNote: string) => void;
}

export const ComplaintsView: React.FC<ComplaintsViewProps> = ({
  snapshot,
  language,
  onSubmitComplaint,
  onResolveComplaint,
}) => {
  const t = TRANSLATIONS[language];
  const x = UI_EXTRA_LABELS[language];
  const { drivers, complaints } = snapshot;

  const [driverId, setDriverId] = useState(drivers[0]?.id ?? '');
  const [category, setCategory] = useState<ComplaintCategory>('unfair_allocation');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverId || subject.trim().length < 3 || description.trim().length < 5) {
      setError(x.complaintError);
      return;
    }
    onSubmitComplaint({
      driverId,
      category,
      subject: subject.trim(),
      description: description.trim(),
    });
    setSubject('');
    setDescription('');
    setError('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Submit Form */}
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 h-fit">
        <div className="flex items-center gap-2 mb-4">
          <MessageSquarePlus className="w-4 h-4 text-amber-600" />
          <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100">
            {t.actions.submitComplaint}
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="cmp-driver" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t.complaints.driver}
            </label>
            <select
              id="cmp-driver"
              value={driverId}
              onChange={(e) => setDriverId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  #{formatQueueNo(d.queueNumber)} {d.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cmp-cat" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t.complaints.category}
            </label>
            <select
              id="cmp-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="unfair_allocation">{t.complaintCategory.unfair_allocation}</option>
              <option value="unauthorized_transfer">{t.complaintCategory.unauthorized_transfer}</option>
              <option value="incorrect_queue">{t.complaintCategory.incorrect_queue}</option>
              <option value="driver_dispute">{t.complaintCategory.driver_dispute}</option>
            </select>
          </div>
          <div>
            <label htmlFor="cmp-subj" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t.complaints.subject}
            </label>
            <input
              id="cmp-subj"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={t.complaints.subjectPlaceholder}
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <div>
            <label htmlFor="cmp-desc" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t.complaints.details}
            </label>
            <textarea
              id="cmp-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.complaints.detailsPlaceholder}
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold"
          >
            {t.actions.submitReport}
          </button>
        </form>
      </div>

      {/* Complaint History */}
      <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100 mb-4">
          {t.complaints.historyTitle} ({complaints.length})
        </h2>
        {complaints.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
            {t.complaints.noComplaints}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {complaints.map((c) => {
              const drv = drivers.find((d) => d.id === c.driverId);
              const isOpen = c.status === 'open' || c.status === 'reviewing';
              return (
                <div key={c.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {c.subject}
                    </h3>
                    <span
                      className={`text-xs font-semibold ${
                        c.status === 'resolved'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {t.complaintStatus[c.status]}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {drv ? `#${formatQueueNo(drv.queueNumber)} ${drv.fullName}` : c.driverId} ·{' '}
                    {t.complaintCategory[c.category]} ·{' '}
                    {new Date(c.createdAt).toLocaleString()}
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {c.description}
                  </p>
                  {c.resolutionNote && (
                    <div className="flex items-start gap-2 text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900 rounded-lg p-3">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{t.complaints.resolution}: {c.resolutionNote}</span>
                    </div>
                  )}
                  {isOpen && resolvingId !== c.id && (
                    <button
                      type="button"
                      onClick={() => {
                        setResolvingId(c.id);
                        setResolutionNote('');
                      }}
                      className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline"
                    >
                      {t.actions.reviewResolve}
                    </button>
                  )}
                  {resolvingId === c.id && (
                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="text"
                        value={resolutionNote}
                        onChange={(e) => setResolutionNote(e.target.value)}
                        placeholder={t.complaints.resolutionPlaceholder}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onResolveComplaint(
                            c.id,
                            resolutionNote.trim() || x.defaultResolutionNote
                          );
                          setResolvingId(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        {t.actions.resolve}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
