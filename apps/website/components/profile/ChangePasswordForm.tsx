'use client';

import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useToast } from '@/hooks/use-toast';
import { changePassword } from '@/lib/api/account';
import { strongPasswordSchema } from '@/lib/validation/passwordSchema';

/** Change the password while signed in. Other devices are signed out; this one stays in. */
export default function ChangePasswordForm() {
  const { token, replaceToken } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rules = strongPasswordSchema.safeParse(next);
    if (!rules.success) return setError(rules.error.issues[0]?.message || '');
    if (next !== confirm) return setError(t('account.passwordMismatch', 'The new passwords do not match.'));
    setError('');

    setSaving(true);
    try {
      const res = await changePassword(current, next, token);
      replaceToken(res.token); // the old token was revoked with every other session
      setCurrent('');
      setNext('');
      setConfirm('');
      toast({
        title: t('account.passwordChanged', 'Password changed'),
        description: t('account.passwordChangedDesc', 'Your other devices were signed out.'),
      });
    } catch (err: any) {
      setError(err?.message || t('events.unexpectedError', 'An unexpected error occurred.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className='space-y-3' noValidate aria-labelledby='change-password-heading'>
      <h3 id='change-password-heading' className='flex items-center gap-2 font-semibold text-foreground'>
        <KeyRound className='h-4 w-4 text-primary' aria-hidden />
        {t('account.changePassword', 'Change password')}
      </h3>
      <div className='space-y-1'>
        <Label htmlFor='current-password'>{t('account.currentPassword', 'Current password')}</Label>
        <Input
          id='current-password'
          type='password'
          autoComplete='current-password'
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          required
        />
      </div>
      <div className='grid gap-3 sm:grid-cols-2'>
        <div className='space-y-1'>
          <Label htmlFor='new-password'>{t('account.newPassword', 'New password')}</Label>
          <Input
            id='new-password'
            type='password'
            autoComplete='new-password'
            value={next}
            onChange={(e) => setNext(e.target.value)}
            required
          />
        </div>
        <div className='space-y-1'>
          <Label htmlFor='confirm-password'>{t('account.confirmPassword', 'Confirm new password')}</Label>
          <Input
            id='confirm-password'
            type='password'
            autoComplete='new-password'
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
        </div>
      </div>
      <p className='text-xs text-muted-foreground'>
        {t('newPassword.rules', 'At least 8 characters, including an uppercase letter, a number and a special character.')}
      </p>
      {error && (
        <p role='alert' className='text-sm text-red-600 dark:text-red-400 whitespace-pre-line'>
          {error}
        </p>
      )}
      <Button type='submit' disabled={saving || !current || !next || !confirm}>
        {saving ? t('account.saving', 'Saving…') : t('account.changePassword', 'Change password')}
      </Button>
    </form>
  );
}
