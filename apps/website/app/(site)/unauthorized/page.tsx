'use client';
import Link from 'next/link';
import { ShieldX } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { StatusScreen } from '@/components/shared/StatusScreen';
import { ROLE_HOME } from '@/components/shared/UserMenu';

export default function UnauthorizedPage() {
  const { t } = useI18n();
  const { userRole } = useAuth();
  const home = (userRole && ROLE_HOME[userRole]) || '/';

  return (
    <StatusScreen
      icon={ShieldX}
      tone='destructive'
      code='403'
      title={t('ui.status.unauthorizedTitle', 'You can’t open this page')}
      description={t('unauthorized.youDoNotHavePermission', 'You do not have permission to view this page.')}
      actions={
        <>
          <Button asChild className='h-11 rounded-full px-6'>
            <Link href={home}>
              {userRole ? t('ui.status.goToMyArea', 'Go to my area') : t('common.backToHome', 'Back to home')}
            </Link>
          </Button>
          {!userRole && (
            <Button asChild variant='outline' className='h-11 rounded-full px-6'>
              <Link href='/auth/login'>{t('common.login', 'Log in')}</Link>
            </Button>
          )}
        </>
      }
    />
  );
}
