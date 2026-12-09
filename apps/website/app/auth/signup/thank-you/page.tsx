'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/context/I18nContext';

export default function HostThankYouPage() {
  const { t } = useI18n();
  return (
    <div className='text-center'>
      <motion.span
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className='relative mx-auto mb-6 flex size-20 items-center justify-center rounded-full bg-success/10 text-success'
      >
        <span className='absolute inset-0 animate-ping rounded-full bg-success/10 [animation-iteration-count:2]' />
        <CheckCircle2 className='size-10' />
      </motion.span>
      <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>
        {t('thankYou.title', 'Thanks for Signing Up!')}
      </h1>
      <p className='mx-auto mt-3 max-w-sm text-muted-foreground'>
        {t(
          'thankYou.description',
          'Your host account registration was received successfully. Please wait for the admin to review and approve your request.',
        )}
      </p>
      <Button asChild className='mt-8 h-11 rounded-xl px-8'>
        <Link href='/'>{t('thankYou.backToHome', 'Back to Home')}</Link>
      </Button>
    </div>
  );
}
