import React from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Building2,
  ClipboardList,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  MapPin,
  MessageSquareWarning,
  Smartphone,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { LanguageSwitcher } from './LanguageSwitcher';
import type { AppSection, Language, StandSnapshot, UserProfile, UserRole } from '../types';

interface SidebarProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  user: UserProfile;
  onSwitchRole: (role: UserRole) => void;
  stands: StandSnapshot[];
  activeStandId: string;
  onSelectStand: (standId: string) => void;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  isOfflineSimulated: boolean;
  onToggleOffline: () => void;
  pendingOfflineCount: number;
  openComplaintsCount: number;
  pendingExchangesCount: number;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  user,
  onSwitchRole,
  stands,
  activeStandId,
  onSelectStand,
  language,
  onChangeLanguage,
  isOfflineSimulated,
  onToggleOffline,
  pendingOfflineCount,
  openComplaintsCount,
  pendingExchangesCount,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}) => {
  const t = TRANSLATIONS[language];

  const items: Array<{
    id: AppSection;
    label: string;
    icon: React.FC<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'overview', label: t.nav.overview, icon: LayoutDashboard },
    { id: 'locations', label: t.nav.locations, icon: MapPin },
    { id: 'queue', label: t.nav.queue, icon: ListOrdered },
    { id: 'operator', label: t.nav.operator, icon: ClipboardList },
    { id: 'driver', label: t.nav.driver, icon: Smartphone },
    { id: 'exchanges', label: t.nav.exchanges, icon: ArrowLeftRight, count: pendingExchangesCount },
    { id: 'analytics', label: t.nav.analytics, icon: BarChart3 },
    { id: 'complaints', label: t.nav.complaints, icon: MessageSquareWarning, count: openComplaintsCount },
    { id: 'stands', label: t.nav.stands, icon: Building2 },
  ];

  const content = (
    <div className="h-full flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 w-64 shrink-0">
      {/* Brand */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
          {t.appName}
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Stand Switcher */}
      <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-800">
        <label
          htmlFor="stand-selector"
          className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
        >
          {t.common.stand}
        </label>
        <select
          id="stand-selector"
          value={activeStandId}
          onChange={(e) => onSelectStand(e.target.value)}
          className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          {stands.map((s) => (
            <option key={s.stand.id} value={s.stand.id}>
              {s.stand.name}
            </option>
          ))}
        </select>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span className="font-mono text-xs tabular-nums text-amber-700 dark:text-amber-400 font-semibold">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Role Switcher & Connectivity */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div>
          <label
            htmlFor="role-switch"
            className="block text-xs text-slate-500 dark:text-slate-400 mb-1"
          >
            {t.roleView}
          </label>
          <select
            id="role-switch"
            value={user.role}
            onChange={(e) => onSwitchRole(e.target.value as UserRole)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="admin">{t.roles.admin}</option>
            <option value="operator">{t.roles.operator}</option>
            <option value="driver">{t.roles.driver}</option>
          </select>
        </div>

        <div className="md:hidden">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">{t.common.language}</p>
          <LanguageSwitcher language={language} onChange={onChangeLanguage} />
        </div>

        <button
          type="button"
          onClick={onToggleOffline}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
            isOfflineSimulated
              ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <span className="flex items-center gap-2">
            {isOfflineSimulated ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
            {isOfflineSimulated ? t.common.offlineMode : t.common.onlineMode}
          </span>
          {pendingOfflineCount > 0 && (
            <span className="font-mono tabular-nums font-bold">{pendingOfflineCount}</span>
          )}
        </button>

        <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {user.displayName}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
              {user.role}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            aria-label={t.actions.signOut}
            title={t.actions.signOut}
            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block h-screen sticky top-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
