'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { LOCALES, LocaleCode, LocaleDictionary } from '@/lib/i18n/translations';

interface LocaleContextValue {
  locale: LocaleCode;
  t: LocaleDictionary;
  setLocale: (code: LocaleCode) => void;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'en',
  t: LOCALES.en,
  setLocale: () => {},
});

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>('en');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('fq_locale') as LocaleCode | null;
      if (saved && LOCALES[saved]) {
        setLocaleState(saved);
        document.documentElement.lang = saved;
        document.documentElement.dir = LOCALES[saved].dir;
      }
    }
  }, []);

  const setLocale = (code: LocaleCode) => {
    setLocaleState(code);
    if (typeof window !== 'undefined') {
      localStorage.setItem('fq_locale', code);
      document.documentElement.lang = code;
      document.documentElement.dir = LOCALES[code].dir;
    }
  };

  return (
    <LocaleContext.Provider value={{ locale, t: LOCALES[locale], setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
