'use client';
import Link from 'next/link';
import { useI18n } from '@/context/I18nContext';

export default function UnauthorizedPage() {
  const { t } = useI18n();
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-card px-4 text-center">
            <h1 className="text-4xl font-bold text-red-600 dark:text-red-400">{t('unauthorized.unauthorizedAccess', '🚫 Unauthorized Access')}</h1>
            <p className="mt-4 text-muted-foreground">
                {t('unauthorized.youDoNotHavePermission', 'You do not have permission to view this page.')}
            </p>
            <Link
                href="/"
                className="mt-6 inline-block rounded bg-blue-600 px-6 py-2 text-white hover:bg-blue-700"
            >
                {t('common.backToHome', 'Return to Home')}
            </Link>
        </div>
    );
}
