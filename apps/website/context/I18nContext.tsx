'use client';

import { createContext, useContext, ReactNode, useEffect, useState } from 'react';
import { DirectionProvider } from '@radix-ui/react-direction';

type Language = 'en' | 'ar';

interface I18nContextProps {
  language: Language;
  dir: 'rtl' | 'ltr';
  setLanguage: (lang: Language) => void;
  t: (key: string, defaults?: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextProps | undefined>(undefined);

export const I18nProvider = ({
  children,
  defaultLanguage = 'ar',
}: {
  children: ReactNode;
  defaultLanguage?: Language;
}) => {
  // Always start at defaultLanguage so the first client render matches SSR
  // exactly; the real preferred language is applied after mount below.
  const [language, setLanguage] = useState<Language>(defaultLanguage);

  useEffect(() => {
    const saved = localStorage.getItem('uni_joy_language');
    if (saved === 'en' || saved === 'ar') {
      setLanguage(saved);
      return;
    }
    const navLang = navigator.languages?.[0]?.split('-')[0];
    if (navLang === 'ar' || navLang === 'en') {
      setLanguage(navLang);
    }
  }, []);

  const translations = {
    en: require('@/locales/en/translation.json'),
    ar: require('@/locales/ar/translation.json'),
  }[language];

  const translate = (
    key: string,
    defaults?: string,
    params?: Record<string, string | number>,
  ): string => {
    const parts = key.split('.');
    let value: any = translations;

    for (const part of parts) {
      if (value && typeof value === 'object') {
        value = value[part];
      } else {
        value = undefined;
        break;
      }
    }

    let result = value !== undefined && value !== null ? String(value) : defaults || key;

    if (params) {
      for (const [paramKey, paramValue] of Object.entries(params)) {
        result = result.replace(`{${paramKey}}`, String(paramValue));
      }
    }

    return result;
  };

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'uni_joy_language' && (e.newValue === 'en' || e.newValue === 'ar')) {
        setLanguage(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setLang = (lang: Language) => {
    setLanguage(lang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('uni_joy_language', lang);
    }
  };

  const dir = language === 'ar' ? 'rtl' : 'ltr';

  return (
    <I18nContext.Provider value={{ language, dir, setLanguage: setLang, t: translate }}>
      <DirectionProvider dir={dir}>{children}</DirectionProvider>
    </I18nContext.Provider>
  );
};

export const useI18n = (): I18nContextProps => {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
};

export const useTranslation = useI18n;

/** Like useI18n, but returns undefined outside I18nProvider instead of throwing (used by error fallbacks). */
export const useOptionalI18n = (): I18nContextProps | undefined => useContext(I18nContext);

/** Key for an English message, e.g. "Invalid email address" -> "invalidEmailAddress". */
export const messageKey = (text: string) =>
  text
    .replace(/[^A-Za-z0-9 ]+/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 8)
    .map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
    .join('');