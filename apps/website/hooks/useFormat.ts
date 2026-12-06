'use client';

import { useMemo } from 'react';
import { ar, enUS } from 'date-fns/locale';
import { useI18n } from '@/context/I18nContext';

// Arabic month/day names with Western digits (matches prices, phone numbers and form inputs).
// Use 'ar-SY' instead to switch to Arabic-Indic digits (٠١٢٣).
const LOCALES = { ar: 'ar-u-nu-latn-ca-gregory', en: 'en-US' } as const;

type DateInput = string | number | Date | null | undefined;

const toDate = (value: DateInput) => {
  if (value === null || value === undefined || value === '') return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Date and number formatters bound to the current site language. */
export function useFormat() {
  const { language } = useI18n();

  return useMemo(() => {
    const locale = LOCALES[language];
    const dateFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' });
    const dateTimeFmt = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    const timeFmt = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' });
    const monthFmt = new Intl.DateTimeFormat(locale, { month: 'short' });
    const numberFmt = new Intl.NumberFormat(locale);

    // Unparseable strings are shown as-is so nothing silently disappears.
    const apply = (fmt: Intl.DateTimeFormat, value: DateInput, fallback = '-') => {
      const d = toDate(value);
      if (d) return fmt.format(d);
      return typeof value === 'string' && value ? value : fallback;
    };

    return {
      locale,
      /** date-fns locale, for `format(date, 'PPP', { locale: dateFnsLocale })`. */
      dateFnsLocale: language === 'ar' ? ar : enUS,
      date: (value: DateInput, fallback?: string) => apply(dateFmt, value, fallback),
      dateTime: (value: DateInput, fallback?: string) => apply(dateTimeFmt, value, fallback),
      time: (value: DateInput, fallback?: string) => apply(timeFmt, value, fallback),
      month: (value: DateInput, fallback?: string) => apply(monthFmt, value, fallback),
      number: (value: number) => numberFmt.format(value),
      currency: (value: number, currency = 'USD') =>
        new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value),
    };
  }, [language]);
}
