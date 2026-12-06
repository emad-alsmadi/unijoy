'use client';

import { useState, useEffect } from 'react';
import { useI18n } from '@/context/I18nContext';

export const LanguageSwitcher = () => {
  const { language, t, setLanguage } = useI18n();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isMenuOpen) {
        const target = event.target as HTMLElement;
        if (!target.closest('.language-dropdown')) {
          setIsMenuOpen(false);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen]);

  return (
    <div className='language-dropdown relative group inline-block'>
      <button
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        className='flex items-center gap-2 text-sm font-medium text-gray-300 hover:text-gray-200 transition-colors'
        aria-label={t(language === 'ar' ? 'footer.language_arabic' : 'footer.language_english')}
      >
        <span className='text-lg'>
          {t(language === 'ar' ? 'footer.language_arabic' : 'footer.language_english')}
        </span>
      </button>

      {isMenuOpen && (
        <div
          className='absolute end-0 mt-2 w-32 rounded-md bg-card shadow-lg border border-border z-50'
          style={{ direction: language === 'ar' ? 'rtl' : 'ltr' }}
        >
          <button
            onClick={() => setLanguage('ar')}
            className={language === 'ar' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}
            style={{ direction: 'rtl' }}
          >
            <span className='font-bold'>{t('footer.language_arabic')}</span>
          </button>
          <button
            onClick={() => setLanguage('en')}
            className={language === 'en' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}
            style={{ direction: 'ltr' }}
          >
            <span className='font-bold'>{t('footer.language_english')}</span>
          </button>
        </div>
      )}
    </div>
  );
};