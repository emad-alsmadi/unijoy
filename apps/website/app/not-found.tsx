'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/context/I18nContext';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className='min-h-screen flex items-center justify-center px-4 py-16'>
      <div className='w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-sm'>
        <h1 className='text-2xl font-semibold text-foreground'>{t('notFoundPage.pageNotFound', 'Page not found')}</h1>
        <p className='mt-2 text-sm text-muted-foreground'>
          {t('notFoundPage.thePageYouAreLooking', 'The page you are looking for doesn’t exist or may have been moved.')}
        </p>
        <div className='mt-6 flex flex-wrap gap-3'>
          <Button asChild>
            <Link href='/'>{t('common.backToHome', 'Back to home')}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
