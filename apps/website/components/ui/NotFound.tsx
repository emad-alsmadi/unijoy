'use client';
import Link from 'next/link';
import { CalendarX2 } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { Button } from '@/components/ui/button';
import { StatusScreen } from '@/components/shared/StatusScreen';

/** "Not found / failed to load" state used inside event pages. */
const NotFound = ({ message, variant = 'page' }: { message: string; variant?: 'page' | 'inline' }) => {
  const { t } = useI18n();
  if (variant === 'inline') {
    return (
      <div className='flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-4 py-8 text-center'>
        <CalendarX2 className='size-6 text-muted-foreground' aria-hidden />
        <p className='text-sm text-muted-foreground'>{message}</p>
      </div>
    );
  }
  return (
    <StatusScreen
      icon={CalendarX2}
      tone='neutral'
      title={message}
      description={t('notFound.theEventYouAreLooking', 'The event you are looking for might be deleted or unavailable.')}
      actions={
        <Button asChild className='h-11 rounded-full px-6'>
          <Link href='/'>{t('common.backToHome', 'Back to Home')}</Link>
        </Button>
      }
    />
  );
};

export default NotFound;
