'use client';
import Link from 'next/link';
import { CalendarSearch, Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/context/I18nContext';
import Logo from '@/components/brand/Logo';
import { StatusScreen } from '@/components/shared/StatusScreen';

// Rendered by the root layout only (no site header), so it carries its own logo.
export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className='flex min-h-dvh flex-col'>
      <div className='mx-auto flex h-16 w-full max-w-7xl items-center px-4 sm:px-6 lg:px-8'>
        <Logo />
      </div>
      <main id='main' className='flex flex-1 items-center justify-center'>
        <StatusScreen
          icon={Compass}
          code='404'
          title={t('notFoundPage.pageNotFound', 'Page not found')}
          description={t(
            'notFoundPage.thePageYouAreLooking',
            'The page you are looking for doesn’t exist or may have been moved.',
          )}
          actions={
            <>
              <Button asChild className='h-11 rounded-full px-6'>
                <Link href='/'>{t('common.backToHome', 'Back to home')}</Link>
              </Button>
              <Button asChild variant='outline' className='h-11 rounded-full px-6'>
                <Link href='/events'>
                  <CalendarSearch />
                  {t('ui.browseEvents', 'Browse events')}
                </Link>
              </Button>
            </>
          }
        />
      </main>
    </div>
  );
}
