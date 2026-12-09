'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useToast } from '@/hooks/use-toast';
import { useDeleteAccount } from '@/features/account/hooks';

/** Permanently delete the signed-in account, after confirming the password. */
export default function DeleteAccountSection() {
  const { endSessionLocally } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const deleteAccount = useDeleteAccount();
  // Stays true after success too: the page leaves (endSessionLocally) right away.
  const deleting = deleteAccount.isPending || deleteAccount.isSuccess;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    deleteAccount.mutate(password, {
      onSuccess: () => {
        toast({
          title: t('account.deleted', 'Your account was deleted'),
          description: t('account.deletedDesc', 'A confirmation was sent to your email.'),
        });
        endSessionLocally();
      },
      onError: (err) => setError(err?.message || t('events.unexpectedError', 'An unexpected error occurred.')),
    });
  };

  return (
    <section
      aria-labelledby='delete-account-heading'
      className='rounded-xl border border-red-200 bg-red-50/60 p-4 text-start dark:border-red-500/30 dark:bg-red-500/10'
    >
      <h3 id='delete-account-heading' className='flex items-center gap-2 font-semibold text-red-700 dark:text-red-300'>
        <AlertTriangle className='h-4 w-4' aria-hidden />
        {t('account.deleteTitle', 'Delete account')}
      </h3>
      <p className='mt-1 text-sm text-muted-foreground'>
        {t(
          'account.deleteHelp',
          'Permanently deletes your profile, picture, tickets and waitlist places. Payment records are kept for accounting. This cannot be undone.',
        )}
      </p>

      {!open ? (
        <Button type='button' variant='outline' className='mt-3 border-red-300 text-red-700 dark:text-red-300' onClick={() => setOpen(true)}>
          {t('account.deleteStart', 'Delete my account…')}
        </Button>
      ) : (
        <form onSubmit={submit} className='mt-3 space-y-3' noValidate>
          <div className='space-y-1'>
            <Label htmlFor='delete-password'>{t('account.deleteConfirmLabel', 'Enter your password to confirm')}</Label>
            <Input
              id='delete-password'
              type='password'
              autoComplete='current-password'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
          </div>
          {error && (
            <p role='alert' className='text-sm text-red-700 dark:text-red-300'>
              {error}
            </p>
          )}
          <div className='flex flex-wrap gap-2'>
            <Button type='submit' variant='destructive' disabled={deleting || !password}>
              {deleting ? t('account.deleting', 'Deleting…') : t('account.deleteConfirm', 'Delete my account permanently')}
            </Button>
            <Button
              type='button'
              variant='outline'
              disabled={deleting}
              onClick={() => {
                setOpen(false);
                setPassword('');
                setError('');
              }}
            >
              {t('session.cancel', 'Cancel')}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
