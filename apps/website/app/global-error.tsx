'use client';

import { useEffect, useState } from 'react';
import './globals.css';

const text = {
  ar: {
    title: 'حدث خطأ ما',
    description: 'حدث خطأ غير متوقع أثناء تحميل التطبيق. يرجى المحاولة مرة أخرى.',
    retry: 'إعادة المحاولة',
    home: 'العودة للرئيسية',
    code: 'رمز الخطأ',
  },
  en: {
    title: 'Something went wrong',
    description: 'An unexpected error occurred while loading the app. Please try again.',
    retry: 'Try again',
    home: 'Back to home',
    code: 'Error code',
  },
};

/**
 * Last line of defence: replaces the root layout when it (or a provider in it) crashes.
 * It renders without the app's providers, so it must not use any context.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [lang, setLang] = useState<'ar' | 'en'>('ar');

  useEffect(() => {
    console.error('[ErrorBoundary:global]', error);
    try {
      const saved = localStorage.getItem('uni_joy_language');
      if (saved === 'en' || saved === 'ar') setLang(saved);
      if (localStorage.getItem('theme') === 'dark') document.documentElement.classList.add('dark');
    } catch {
      // storage unavailable: keep defaults
    }
  }, [error]);

  const s = text[lang];

  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <body className='bg-background text-foreground'>
        <main className='flex min-h-screen items-center justify-center px-4 py-16'>
          <section
            role='alert'
            className='w-full max-w-lg rounded-2xl border border-destructive/20 bg-card p-8 text-center shadow-sm'
          >
            <div className='mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/10 text-3xl text-destructive'>
              !
            </div>
            <h1 className='mt-4 text-2xl font-semibold'>{s.title}</h1>
            <p className='mt-2 text-sm text-muted-foreground'>{s.description}</p>
            {error?.digest ? (
              <p className='mt-2 font-mono text-xs text-muted-foreground'>
                {s.code}: {error.digest}
              </p>
            ) : null}
            <div className='mt-6 flex flex-wrap justify-center gap-3'>
              <button
                type='button'
                onClick={() => reset()}
                className='h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90'
              >
                {s.retry}
              </button>
              {/* Full page load on purpose: the client router may be in a broken state. */}
              <button
                type='button'
                onClick={() => window.location.assign('/')}
                className='h-9 rounded-md border px-4 text-sm font-medium hover:bg-accent'
              >
                {s.home}
              </button>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
