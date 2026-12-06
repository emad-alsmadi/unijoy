'use client';

import Link from 'next/link';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useOptionalI18n } from '@/context/I18nContext';
import { cn } from '@/lib/utils';

export type ErrorFallbackVariant = 'page' | 'section' | 'inline';

export type ErrorFallbackProps = {
  error?: (Error & { digest?: string }) | null;
  /** Re-render the failed part. Hidden when not provided. */
  reset?: () => void;
  variant?: ErrorFallbackVariant;
  title?: string;
  description?: string;
  /** Where the "back" button goes. Pass null to hide it. */
  homeHref?: string | null;
  homeLabel?: string;
  className?: string;
};

const isDev = process.env.NODE_ENV !== 'production';

/** The UI shown in place of anything that crashed while rendering. */
export default function ErrorFallback({
  error,
  reset,
  variant = 'section',
  title,
  description,
  homeHref = '/',
  homeLabel,
  className,
}: ErrorFallbackProps) {
  const i18n = useOptionalI18n();
  const t = (key: string, fallback: string, params?: Record<string, string | number>) =>
    i18n ? i18n.t(`errorBoundary.${key}`, fallback, params) : fallback.replace(/\{(\w+)\}/g, (_, p) => String(params?.[p] ?? ''));

  const retryLabel = t('tryAgain', 'Try again');

  if (variant === 'inline') {
    return (
      <div
        role='alert'
        className={cn(
          'flex flex-wrap items-center justify-center gap-3 border-y border-destructive/20 bg-destructive/5 px-4 py-2 text-sm text-foreground',
          className,
        )}
      >
        <AlertTriangle className='size-4 shrink-0 text-destructive' aria-hidden />
        <span>{description ?? t('inlineMessage', 'This part failed to load.')}</span>
        {reset ? (
          <Button size='sm' variant='outline' onClick={reset}>
            <RotateCcw aria-hidden />
            {retryLabel}
          </Button>
        ) : null}
      </div>
    );
  }

  const isPage = variant === 'page';
  const heading = title ?? (isPage ? t('title', 'Something went wrong') : t('sectionTitle', 'This section could not be displayed'));
  const body =
    description ??
    (isPage
      ? t('pageDescription', 'An unexpected error occurred while loading this page. The rest of the site is still working.')
      : t('sectionDescription', 'An error occurred while loading this part of the page. You can try again.'));

  return (
    <div
      className={cn(
        'flex w-full items-center justify-center',
        isPage ? 'min-h-[60vh] px-4 py-16' : 'py-4',
        className,
      )}
    >
      <section
        role='alert'
        aria-live='assertive'
        className={cn(
          'w-full rounded-2xl border border-destructive/20 bg-card shadow-sm',
          isPage ? 'max-w-lg p-8 text-center' : 'p-5',
        )}
      >
        <div className={cn('flex gap-4', isPage ? 'flex-col items-center' : 'items-start')}>
          <div
            className={cn(
              'flex shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive',
              isPage ? 'size-14' : 'size-10',
            )}
          >
            <AlertTriangle className={isPage ? 'size-7' : 'size-5'} aria-hidden />
          </div>
          <div className='min-w-0 flex-1'>
            <h2 className={cn('font-semibold text-foreground', isPage ? 'text-2xl' : 'text-base')}>{heading}</h2>
            <p className='mt-1.5 text-sm text-muted-foreground'>{body}</p>
            {error?.digest ? (
              <p className='mt-2 font-mono text-xs text-muted-foreground'>
                {t('errorCode', 'Error code: {code}', { code: error.digest })}
              </p>
            ) : null}
          </div>
        </div>

        {isDev && error ? (
          <details className='mt-4 rounded-lg bg-muted p-3 text-start text-xs' dir='ltr'>
            <summary className='cursor-pointer font-medium text-foreground'>{t('details', 'Technical details')}</summary>
            <pre className='mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-words text-muted-foreground'>
              {error.message}
              {error.stack ? `\n\n${error.stack}` : ''}
            </pre>
          </details>
        ) : null}

        <div className={cn('mt-5 flex flex-wrap gap-3', isPage && 'justify-center')}>
          {reset ? (
            <Button onClick={reset} size={isPage ? 'default' : 'sm'}>
              <RotateCcw aria-hidden />
              {retryLabel}
            </Button>
          ) : null}
          {homeHref ? (
            <Button variant='outline' size={isPage ? 'default' : 'sm'} asChild>
              <Link href={homeHref}>
                <Home aria-hidden />
                {homeLabel ?? t('backToHome', 'Back to home')}
              </Link>
            </Button>
          ) : null}
        </div>
      </section>
    </div>
  );
}
