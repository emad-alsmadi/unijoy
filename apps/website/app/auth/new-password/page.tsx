'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';

import { post } from '@/lib/api/base';
import { messageKey, useI18n } from '@/context/I18nContext';
import { strongPasswordSchema } from '@/lib/validation/passwordSchema';

function NewPasswordForm() {
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useI18n();
  // The reset token comes from the emailed link: /auth/new-password?token=...
  const resetToken = useSearchParams().get('token') || '';

  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetToken) {
      return toast({
        title: t('newPassword.invalidLink', 'Invalid Link'),
        description: t('newPassword.noToken', 'No token provided.'),
        variant: 'destructive',
      });
    }

    const parsed = strongPasswordSchema.safeParse(password);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'Invalid password';
      setError(t(`validation.${messageKey(msg)}`, msg));
      return;
    }
    setError('');

    setLoading(true);
    try {
      const data = await post<{ message?: string }>('/auth/new-password', {
        password,
        token: resetToken,
      });

      toast({
        title: t('resetPassword.successTitle', 'Success'),
        description: data?.message,
        className: 'bg-green-500 text-white',
      });

      router.push('/auth/login');
    } catch (err: any) {
      toast({
        title: t('events.errorTitle', 'Error'),
        description: err?.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-700 via-indigo-700 to-blue-600 px-4 py-10'>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className='w-full max-w-md p-8 rounded-3xl backdrop-blur-xl bg-white/10 border border-white/20 shadow-2xl'
      >
        <h1 className='text-2xl font-bold text-center text-white mb-2'>
          {t('newPassword.title', '🔒 Set a new password')}
        </h1>
        <p className='text-center text-white/80 mb-6'>
          {t('newPassword.subtitle', 'Choose a strong password to secure your account')}
        </p>
        {!resetToken ? (
          <p className='text-center text-red-200'>
            {t('newPassword.noToken', 'No token provided.')}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className='space-y-4' noValidate>
            <Input
              type='password'
              autoComplete='new-password'
              placeholder={t('newPassword.enterPassword', 'Enter new password')}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              required
              minLength={8}
              aria-invalid={Boolean(error)}
              className='rounded-xl bg-white/10 border-white/20 text-white placeholder-white/60 focus-visible:ring-4 focus-visible:ring-white/30'
            />
            {error && <p className='text-sm text-red-200'>{error}</p>}
            <p className='text-xs text-white/70'>
              {t(
                'newPassword.rules',
                'At least 8 characters, including an uppercase letter, a number and a special character.',
              )}
            </p>
            <motion.button
              type='submit'
              disabled={loading || password.length < 8}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className='w-full bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-semibold py-3 rounded-xl transition-all disabled:opacity-60'
            >
              {loading ? t('newPassword.submitting', 'Submitting...') : t('newPassword.setNewPassword', 'Set New Password')}
            </motion.button>
          </form>
        )}
      </motion.div>
    </div>
  );
}

// useSearchParams() requires a Suspense boundary in the App Router.
export default function NewPasswordPage() {
  return (
    <Suspense>
      <NewPasswordForm />
    </Suspense>
  );
}
