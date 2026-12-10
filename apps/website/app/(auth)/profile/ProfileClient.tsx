'use client';
import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Calendar,
  CalendarCheck2,
  CalendarPlus,
  KeyRound,
  LogOut,
  Mail,
  PencilLine,
  Shield,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import AvatarEditor from '@/components/profile/AvatarEditor';
import ChangePasswordForm from '@/components/profile/ChangePasswordForm';
import DeleteAccountSection from '@/components/profile/DeleteAccountSection';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ProfileSkeleton } from '@/components/skeletons';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';
import { cn } from '@/lib/utils';

function StatTile({ icon: Icon, label, value, tint }: { icon: LucideIcon; label: string; value: React.ReactNode; tint: string }) {
  return (
    <div className='flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs'>
      <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-xl', tint)}>
        <Icon className='size-5' />
      </span>
      <div className='min-w-0'>
        <p className='text-sm text-muted-foreground'>{label}</p>
        <p className='truncate text-lg font-semibold'>{value}</p>
      </div>
    </div>
  );
}

const HOST_STATUS_TONE: Record<string, string> = {
  approved: 'bg-success/10 text-success ring-success/20',
  pending: 'bg-warning/15 text-warning-foreground ring-warning/30 dark:text-warning',
  rejected: 'bg-destructive/10 text-destructive ring-destructive/20',
};

export default function ProfileClient() {
  const { detailsProfile, userRole, logoutAll } = useAuth();
  const { t } = useI18n();
  const fmt = useFormat();
  const { toast } = useToast();
  const [confirmingLogoutAll, setConfirmingLogoutAll] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    try {
      await logoutAll(); // redirects to the login page
    } catch (err: unknown) {
      setLoggingOutAll(false);
      toast({
        title: t('events.errorTitle', 'Error'),
        description: (err as { message?: string })?.message || t('events.unexpectedError', 'An unexpected error occurred.'),
        variant: 'destructive',
      });
    }
  };

  if (!detailsProfile) {
    return <ProfileSkeleton label={t('profile.loadingProfile', 'Loading profile...')} />;
  }

  const role = detailsProfile.role;
  const hostStatus = userRole === 'host' ? detailsProfile.hostStatus : undefined;

  return (
    <div className='mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10'>
      {/* Identity header */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className='overflow-hidden rounded-3xl border border-border bg-card shadow-sm'
      >
        <div className='relative h-32 bg-brand-gradient sm:h-40'>
          <div aria-hidden className='bg-grid absolute inset-0 text-white opacity-20' />
        </div>
        <div className='flex flex-col items-center gap-5 px-6 pb-8 sm:flex-row sm:items-end sm:px-8'>
          <div className='-mt-14 shrink-0 rounded-full bg-card p-1.5 shadow-md'>
            <AvatarEditor avatarUpdatedAt={detailsProfile.avatarUpdatedAt} />
          </div>
          <div className='min-w-0 flex-1 text-center sm:pb-2 sm:text-start'>
            <div className='flex flex-wrap items-center justify-center gap-2 sm:justify-start'>
              <h1 className='truncate text-2xl font-bold sm:text-3xl'>{detailsProfile.name}</h1>
              <span className='inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary'>
                <Shield className='size-3.5' />
                {t(`profile.role_${role}`, role)}
              </span>
              {hostStatus && (
                <span
                  className={cn(
                    'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1',
                    HOST_STATUS_TONE[hostStatus] ?? 'bg-muted text-muted-foreground ring-border',
                  )}
                >
                  {t(`profile.hostStatus_${hostStatus}`, hostStatus)}
                </span>
              )}
            </div>
            <p className='mt-1.5 inline-flex items-center gap-1.5 text-muted-foreground'>
              <Mail className='size-4' />
              <span dir='ltr'>{detailsProfile.email}</span>
            </p>
          </div>
          <Button asChild className='h-10 rounded-xl sm:mb-2'>
            <Link href='/profile/edit'>
              <PencilLine />
              {t('profile.editProfile', 'Edit Profile')}
            </Link>
          </Button>
        </div>
      </motion.section>

      <Tabs defaultValue='overview' className='mt-8 gap-6'>
        <TabsList className='h-11 w-full justify-start overflow-x-auto rounded-xl p-1 sm:w-fit'>
          <TabsTrigger value='overview' className='h-9 rounded-lg px-4'>
            <UserRound />
            {t('ui.profile.overview', 'Overview')}
          </TabsTrigger>
          <TabsTrigger value='security' className='h-9 rounded-lg px-4'>
            <ShieldCheck />
            {t('session.securityTitle', 'Security')}
          </TabsTrigger>
          <TabsTrigger value='account' className='h-9 rounded-lg px-4'>
            <KeyRound />
            {t('ui.profile.account', 'Account')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value='overview' className='space-y-6'>
          <div className='grid gap-4 sm:grid-cols-3'>
            <StatTile
              icon={Calendar}
              label={t('profile.createdAt', 'Created At')}
              value={fmt.date(detailsProfile.createdAt)}
              tint='bg-chart-2/10 text-chart-2'
            />
            <StatTile
              icon={CalendarCheck2}
              label={t('profile.registeredEvents', 'Registered Events')}
              value={detailsProfile.registeredEvents?.length || 0}
              tint='bg-chart-1/10 text-chart-1'
            />
            <StatTile
              icon={CalendarPlus}
              label={t('profile.createdEvents', 'Created Events')}
              value={detailsProfile.createdEvents?.length || 0}
              tint='bg-chart-5/10 text-chart-5'
            />
          </div>
          {detailsProfile.profileInfo && (
            <div className='rounded-2xl border border-border bg-card p-6 shadow-xs'>
              <h2 className='text-sm font-semibold text-muted-foreground'>{t('profile.profileInfo', 'Profile Info')}</h2>
              <p dir='auto' className='mt-2 leading-relaxed whitespace-pre-line'>
                {detailsProfile.profileInfo}
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value='security' className='space-y-6'>
          <div className='rounded-2xl border border-border bg-card p-6 shadow-xs'>
            <ChangePasswordForm />
          </div>
          <section
            aria-labelledby='security-heading'
            className='rounded-2xl border border-border bg-card p-6 shadow-xs'
          >
            <h3 id='security-heading' className='flex items-center gap-2 font-semibold text-foreground'>
              <LogOut className='size-4 text-primary rtl:-scale-x-100' aria-hidden />
              {t('session.logoutAll', 'Log out of all devices')}
            </h3>
            <p className='mt-1 text-sm text-muted-foreground'>
              {t(
                'session.logoutAllHelp',
                'Signed in on a device you no longer use, or think someone else has access? End every session, including this one.',
              )}
            </p>
            {confirmingLogoutAll ? (
              <div className='mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-destructive/5 p-3'>
                <span className='text-sm font-medium text-foreground'>
                  {t('session.logoutAllConfirm', 'Sign out of all devices?')}
                </span>
                <Button variant='destructive' disabled={loggingOutAll} onClick={handleLogoutAll}>
                  {t('session.logoutAll', 'Log out of all devices')}
                </Button>
                <Button variant='outline' disabled={loggingOutAll} onClick={() => setConfirmingLogoutAll(false)}>
                  {t('session.cancel', 'Cancel')}
                </Button>
              </div>
            ) : (
              <Button variant='outline' className='mt-4' onClick={() => setConfirmingLogoutAll(true)}>
                {t('session.logoutAll', 'Log out of all devices')}
              </Button>
            )}
          </section>
        </TabsContent>

        <TabsContent value='account' className='space-y-6'>
          <div className='rounded-2xl border border-border bg-card p-6 shadow-xs'>
            <h3 className='font-semibold'>{t('profile.resetPassword', 'Reset Password')}</h3>
            <p className='mt-1 text-sm text-muted-foreground'>
              {t('ui.profile.resetHint', 'Forgot your current password? We can email you a reset link instead.')}
            </p>
            <Button asChild variant='outline' className='mt-4'>
              <Link href='/auth/reset-password'>{t('profile.resetPassword', 'Reset Password')}</Link>
            </Button>
          </div>
          <div className='rounded-2xl border border-destructive/25 bg-card p-6 shadow-xs'>
            <DeleteAccountSection />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
