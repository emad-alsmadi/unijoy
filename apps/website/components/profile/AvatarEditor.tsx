'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Loader2, Trash2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useToast } from '@/hooks/use-toast';
import { fetchAvatarObjectUrl, removeAvatar, uploadAvatar } from '@/lib/api/account';
import { resizeToSquareJpeg } from '@/lib/resizeImage';

const MAX_SOURCE_BYTES = 15 * 1024 * 1024; // the original photo; it is resized before upload

/** Profile picture with upload / replace / remove. The image is private to its owner. */
export default function AvatarEditor({ avatarUpdatedAt }: { avatarUpdatedAt?: string | null }) {
  const { token, refreshProfile } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const { data: url } = useQuery({
    queryKey: ['avatar', token, avatarUpdatedAt],
    queryFn: () => fetchAvatarObjectUrl(token),
    enabled: Boolean(token && avatarUpdatedAt),
    staleTime: Infinity,
  });

  // Release the object URL when it is replaced or the component unmounts.
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  const fail = (message: string) =>
    toast({ title: t('events.errorTitle', 'Error'), description: message, variant: 'destructive' });

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same file again
    if (!file) return;
    if (file.size > MAX_SOURCE_BYTES) return fail(t('account.avatarTooLarge', 'That photo is too large (max 15 MB).'));

    setBusy(true);
    try {
      const resized = await resizeToSquareJpeg(file);
      await uploadAvatar(resized, token);
      await refreshProfile();
      queryClient.invalidateQueries({ queryKey: ['avatar'] });
      toast({ title: t('account.avatarUpdated', 'Profile picture updated') });
    } catch (err: any) {
      fail(
        err?.message === 'UNSUPPORTED_TYPE'
          ? t('account.avatarType', 'Use a JPEG, PNG or WebP image.')
          : err?.message || t('events.unexpectedError', 'An unexpected error occurred.'),
      );
    } finally {
      setBusy(false);
    }
  };

  const onRemove = async () => {
    setBusy(true);
    try {
      await removeAvatar(token);
      await refreshProfile();
      queryClient.removeQueries({ queryKey: ['avatar'] });
      toast({ title: t('account.avatarRemoved', 'Profile picture removed') });
    } catch (err: any) {
      fail(err?.message || t('events.unexpectedError', 'An unexpected error occurred.'));
    } finally {
      setBusy(false);
    }
  };

  const hasAvatar = Boolean(avatarUpdatedAt && url);

  return (
    <div className='flex flex-col items-center gap-3'>
      <div className='relative h-24 w-24 overflow-hidden rounded-full border-4 border-primary bg-card shadow-lg'>
        {hasAvatar ? (
          // eslint-disable-next-line @next/next/no-img-element -- object URL from a private endpoint
          <img src={url!} alt={t('account.avatarAlt', 'Your profile picture')} className='h-full w-full object-cover' />
        ) : (
          <div className='flex h-full w-full items-center justify-center'>
            <User className='h-14 w-14 text-primary' aria-hidden />
          </div>
        )}
        {busy && (
          <div className='absolute inset-0 flex items-center justify-center bg-black/40'>
            <Loader2 className='h-6 w-6 animate-spin text-white' aria-hidden />
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type='file'
        accept='image/jpeg,image/png,image/webp'
        className='sr-only'
        onChange={onPick}
        aria-label={t('account.avatarChange', 'Change picture')}
        tabIndex={-1}
      />
      <div className='flex flex-wrap justify-center gap-2'>
        <Button type='button' variant='outline' size='sm' disabled={busy} onClick={() => inputRef.current?.click()}>
          <Camera className='h-4 w-4' aria-hidden />
          {hasAvatar ? t('account.avatarChange', 'Change picture') : t('account.avatarAdd', 'Add a picture')}
        </Button>
        {hasAvatar && (
          <Button type='button' variant='ghost' size='sm' disabled={busy} onClick={onRemove}>
            <Trash2 className='h-4 w-4' aria-hidden />
            {t('account.avatarRemove', 'Remove')}
          </Button>
        )}
      </div>
    </div>
  );
}
