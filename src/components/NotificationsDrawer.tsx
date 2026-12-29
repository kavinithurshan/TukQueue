import React from 'react';
import { Bell, CheckCheck, RefreshCw, WifiOff, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, NotificationItem, OfflineAction } from '../types';

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  language: Language;
  onMarkAllRead: () => void;
  offlineActions: OfflineAction[];
  isOffline: boolean;
  onSyncOffline: () => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  onClose,
  notifications,
  language,
  onMarkAllRead,
  offlineActions,
  isOffline,
  onSyncOffline,
}) => {
  if (!open) return null;
  const t = TRANSLATIONS[language];
  const queuedCount = offlineActions.filter((a) => a.status === 'queued').length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t.modals.notificationsTitle}
    >
      <div className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-600" />
            <h2 className="font-display font-semibold text-slate-900 dark:text-slate-100">
              {t.modals.notificationsTitle}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-amber-600"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              {t.actions.markAllRead}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {(isOffline || queuedCount > 0) && (
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-amber-50/70 dark:bg-amber-950/30">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                <WifiOff className="w-4 h-4" />
                <span>{t.modals.offlineQueueTitle} ({queuedCount})</span>
              </div>
              <button
                type="button"
                disabled={isOffline || queuedCount === 0}
                onClick={onSyncOffline}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-medium"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t.actions.syncNow}
              </button>
            </div>
            {offlineActions.length > 0 && (
              <div className="mt-3 space-y-1.5 max-h-36 overflow-y-auto">
                {offlineActions.slice(0, 6).map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-300"
                  >
                    <span className="truncate pr-2">{a.summary}</span>
                    <span className="font-mono shrink-0 text-slate-500">{a.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.modals.noNotifications}
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`px-5 py-4 ${!n.read ? 'bg-slate-50/90 dark:bg-slate-800/30' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {n.title}
                  </p>
                  <span className="text-[11px] text-slate-400 font-mono shrink-0">
                    {new Date(n.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {n.message}
                </p>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  {n.type.replace(/_/g, ' ')} {!n.read ? `· ${t.modals.unread}` : ''}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
