'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, Loader2, Trash2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/context/I18nContext';
import { useToast } from '@/hooks/use-toast';
import { useAvatar, useRemoveAvatar, useUploadAvatar } from '@/features/account/hooks';
import { resizeToSquareJpeg } from '@/lib/resizeImage';

const MAX_SOURCE_BYTES = 15 * 1024 * 1024; // the original photo; it is resized before upload

/** Profile picture with upload / replace / remove. The image is private to its owner. */
export default function AvatarEditor({ avatarUpdatedAt }: { avatarUpdatedAt?: string | null }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  // Resizing happens before the upload request, so `busy` also covers it.
  const [resizing, setResizing] = useState(false);

  const { data: url } = useAvatar(avatarUpdatedAt);
  // Both refresh the profile; its new avatarUpdatedAt loads the new picture.
  const upload = useUploadAvatar();
  const remove = useRemoveAvatar();
  const busy = resizing || upload.isPending || remove.isPending;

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

    const failWith = (err: any) =>
      fail(
        err?.message === 'UNSUPPORTED_TYPE'
          ? t('account.avatarType', 'Use a JPEG, PNG or WebP image.')
          : err?.message || t('events.unexpectedError', 'An unexpected error occurred.'),
      );

    setResizing(true);
    let resized: Blob;
    try {
      resized = await resizeToSquareJpeg(file);
    } catch (err) {
      return failWith(err);
    } finally {
      setResizing(false);
    }
    upload.mutate(resized, {
      onSuccess: () => toast({ title: t('account.avatarUpdated', 'Profile picture updated') }),
      onError: failWith,
    });
  };

  const onRemove = () => {
    remove.mutate(undefined, {
      onSuccess: () => toast({ title: t('account.avatarRemoved', 'Profile picture removed') }),
      onError: (err) => fail(err?.message || t('events.unexpectedError', 'An unexpected error occurred.')),
    });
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
