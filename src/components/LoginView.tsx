import React, { useState } from 'react';
import { ArrowRight, Moon, Shield, Sun, Users, Wrench } from 'lucide-react';
import { HERO_STAND_IMAGE } from '../services/seedData';
import { TRANSLATIONS } from '../i18n/translations';
import { LanguageSwitcher } from './LanguageSwitcher';
import type { Language, ThemeMode, UserRole } from '../types';

interface LoginViewProps {
  language: Language;
  theme: ThemeMode;
  onChangeLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onGoogleLogin: () => Promise<void>;
  onDemoLogin: (role: UserRole) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  language,
  theme,
  onChangeLanguage,
  onToggleTheme,
  onGoogleLogin,
  onDemoLogin,
}) => {
  const t = TRANSLATIONS[language];
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await onGoogleLogin();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked. You can also explore the interactive workspace below.'
      );
    } finally {
      setLoading(false);
    }
  };

  const roles: Array<{
    id: UserRole;
    title: string;
    desc: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'admin', title: t.login.roles.admin.title, desc: t.login.roles.admin.desc, icon: Shield },
    { id: 'operator', title: t.login.roles.operator.title, desc: t.login.roles.operator.desc, icon: Wrench },
    { id: 'driver', title: t.login.roles.driver.title, desc: t.login.roles.driver.desc, icon: Users },
  ];

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-slate-50 dark:bg-slate-950">
      {/* Left Hero Column */}
      <div className="relative hidden lg:flex lg:col-span-7 flex-col justify-between p-10 overflow-hidden bg-slate-950">
        <img
          src={HERO_STAND_IMAGE}
          alt="Classic black and yellow three-wheeler parked beside its driver on a twilight rain-slicked avenue"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/40 to-slate-950/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-transparent to-transparent" />
        <div className="pointer-events-none absolute -bottom-16 -right-12 w-72 h-72 rounded-full bg-amber-500/25 blur-3xl animate-ambient-glow" />

        <div className="relative z-10 flex items-center justify-between animate-fade-up">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-live-dot" />
            <span className="font-display text-2xl font-bold tracking-tight text-white">
              {t.appName}
            </span>
          </div>
          <span className="text-xs text-amber-200/90 font-medium tracking-wide">
            Colombo · Kandy · Jaffna
          </span>
        </div>

        <div className="relative z-10 max-w-xl">
          <h1 className="font-display text-4xl xl:text-5xl font-bold text-white leading-tight [text-wrap:balance] animate-fade-up anim-delay-1">
            {t.login.heroTitle}
          </h1>
          <p className="mt-4 text-base text-slate-200 leading-relaxed max-w-lg animate-fade-up anim-delay-2">
            {t.login.heroSubtitle}
          </p>

          <div className="mt-8 pt-6 border-t border-white/20 grid grid-cols-3 gap-6 text-white animate-fade-up anim-delay-3">
            <div className="hover-lift rounded-lg">
              <p className="font-mono text-2xl font-bold tabular-nums text-amber-300">100%</p>
              <p className="text-xs text-slate-200 mt-0.5">{t.login.stat1Label}</p>
            </div>
            <div className="hover-lift rounded-lg">
              <p className="font-mono text-2xl font-bold tabular-nums text-amber-300">{t.login.stat2Value}</p>
              <p className="text-xs text-slate-200 mt-0.5">{t.login.stat2Label}</p>
            </div>
            <div className="hover-lift rounded-lg">
              <p className="font-mono text-2xl font-bold tabular-nums text-amber-300">{t.login.stat3Value}</p>
              <p className="text-xs text-slate-200 mt-0.5">{t.login.stat3Label}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Authentication & Role Column */}
      <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-12 bg-white dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3 animate-fade-up">
          <span className="lg:hidden font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-live-dot" />
            {t.appName}
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <LanguageSwitcher language={language} onChange={onChangeLanguage} />
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Hero Banner */}
        <div className="lg:hidden relative mt-5 h-44 rounded-xl overflow-hidden bg-slate-950 animate-fade-up anim-delay-1">
          <img
            src={HERO_STAND_IMAGE}
            alt="Classic black and yellow three-wheeler parked beside its driver at twilight"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover animate-ken-burns"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 text-white">
            <p className="text-[11px] font-medium text-amber-300">Colombo · Kandy · Jaffna</p>
            <p className="font-display text-sm font-bold leading-snug line-clamp-2 mt-0.5">
              {t.login.heroTitle}
            </p>
          </div>
        </div>

        <div className="w-full max-w-md mx-auto my-8 animate-fade-up anim-delay-2">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            {t.login.signInHeading}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            {t.tagline}
          </p>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="mt-6 w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 hover-lift text-slate-900 dark:text-slate-100 text-sm font-medium transition-all disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            {loading ? t.login.connecting : t.common.signInGoogle}
          </button>

          {error && (
            <p className="mt-2.5 text-xs text-rose-600 dark:text-rose-400 animate-fade-up">{error}</p>
          )}

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white dark:bg-slate-900 px-3 text-slate-500 dark:text-slate-400">
                {t.login.orExplore}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {roles.map((role, idx) => {
              const Icon = role.icon;
              const active = selectedRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRole(role.id)}
                  style={{ animationDelay: `${220 + idx * 65}ms` }}
                  className={`animate-fade-up hover-lift w-full text-left flex items-start gap-3 p-3.5 rounded-lg border transition-all ${
                    active
                      ? 'border-amber-600 bg-amber-50/70 dark:bg-amber-950/30 dark:border-amber-500 ring-2 ring-amber-500/20'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 transition-transform duration-200 ${
                      active ? 'text-amber-700 dark:text-amber-400 scale-110' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {role.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {role.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onDemoLogin(selectedRole)}
            className="mt-5 w-full group inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold transition-all hover-lift"
          >
            {t.common.enterDemo}
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>

        <p className="text-xs text-slate-400 dark:text-slate-500 text-center animate-fade-up anim-delay-4">
          {t.login.footer}
        </p>
      </div>
    </div>
  );
};
