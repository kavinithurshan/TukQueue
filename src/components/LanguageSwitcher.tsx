import React from 'react';
import { LANGUAGE_LABELS, LANGUAGE_SHORT } from '../i18n/translations';
import type { Language } from '../types';

interface LanguageSwitcherProps {
  language: Language;
  onChange: (lang: Language) => void;
  compact?: boolean;
}

const LANGS: Language[] = ['en', 'ta', 'si'];

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  language,
  onChange,
  compact = false,
}) => {
  return (
    <div
      role="group"
      aria-label="Language selector"
      className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 shrink-0"
    >
      {LANGS.map((lang) => {
        const active = language === lang;
        return (
          <button
            key={lang}
            type="button"
            onClick={() => onChange(lang)}
            aria-pressed={active}
            title={LANGUAGE_LABELS[lang]}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'bg-white dark:bg-slate-950 text-amber-700 dark:text-amber-400 shadow-xs font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {compact ? LANGUAGE_SHORT[lang] : LANGUAGE_LABELS[lang]}
          </button>
        );
      })}
    </div>
  );
};
