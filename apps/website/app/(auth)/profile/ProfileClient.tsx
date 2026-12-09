'use client';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/button';
import { Mail, Calendar, Shield, ListChecks, LogOut } from 'lucide-react';
import AvatarEditor from '@/components/profile/AvatarEditor';
import ChangePasswordForm from '@/components/profile/ChangePasswordForm';
import DeleteAccountSection from '@/components/profile/DeleteAccountSection';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';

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
    } catch (err: any) {
      setLoggingOutAll(false);
      toast({
        title: t('events.errorTitle', 'Error'),
        description: err?.message || t('events.unexpectedError', 'An unexpected error occurred.'),
        variant: 'destructive',
      });
    }
  };
  const dataLink = [
    { link: '/profile/edit', title: t('profile.editProfile', 'Edit Profile') },
    { link: '/auth/reset-password', title: t('profile.resetPassword', 'Reset Password') },
  ];
  if (!detailsProfile) {
    return (
      <div className='text-center py-20 text-xl text-primary animate-pulse'>
        {t('profile.loadingProfile', 'Loading profile...')}
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gradient-to-br from-primary/10 to-card p-6 flex items-center justify-center'>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className='w-full max-w-2xl'
      >
        <Card className='rounded-2xl shadow-xl border border-primary/25 hover:shadow-2xl transition-shadow'>
          <CardContent className='flex flex-col items-center text-center p-10 space-y-6'>
            <AvatarEditor avatarUpdatedAt={detailsProfile.avatarUpdatedAt} />
            <div>
              <h2 className='text-3xl font-bold text-foreground'>
                {detailsProfile.name}
              </h2>
              <p className='text-muted-foreground flex items-center justify-center gap-2'>
                <Mail className='w-4 h-4' /> {detailsProfile.email}
              </p>
            </div>
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-6 text-start w-full'>
              <div className='p-4 rounded-lg bg-primary/10 shadow-sm flex items-center gap-3'>
                <Calendar className='text-primary w-5 h-5' />
                <div>
                  <p className='text-sm text-muted-foreground'>{t('profile.createdAt', 'Created At')}</p>
                  <p className='text-foreground font-medium'>
                    {fmt.date(detailsProfile.createdAt)}
                  </p>
                </div>
              </div>
              <div className='p-4 rounded-lg bg-primary/10 shadow-sm flex items-center gap-3'>
                <Shield className='text-primary w-5 h-5' />
                <div>
                  <p className='text-sm text-muted-foreground'>{t('profile.role', 'Role')}</p>
                  <p className='text-foreground font-medium'>
                    {t(`profile.role_${detailsProfile.role}`, detailsProfile.role)}
                  </p>
                </div>
              </div>
              {detailsProfile.hostStatus && (
                <div className='p-4 rounded-lg bg-primary/10 shadow-sm flex items-center gap-3'>
                  <Shield className='text-primary w-5 h-5' />
                  {userRole === 'host' && (
                    <div>
                      <p className='text-sm text-muted-foreground'>{t('profile.hostStatus', 'Host Status')}</p>
                      <p
                        className={`font-medium ${
                          detailsProfile.hostStatus === 'approved'
                            ? 'text-green-600 dark:text-green-400'
                            : detailsProfile.hostStatus === 'pending'
                            ? 'text-yellow-600 dark:text-yellow-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {t(`profile.hostStatus_${detailsProfile.hostStatus}`, detailsProfile.hostStatus)}
                      </p>
                    </div>
                  )}
                </div>
              )}
              <div className='p-4 rounded-lg bg-primary/10 shadow-sm flex items-center gap-3'>
                <ListChecks className='text-primary w-5 h-5' />
                <div>
                  <p className='text-sm text-muted-foreground'>{t('profile.registeredEvents', 'Registered Events')}</p>
                  <p className='text-foreground font-medium'>
                    {detailsProfile.registeredEvents?.length || 0}
                  </p>
                </div>
              </div>
              <div className='p-4 rounded-lg bg-primary/10 shadow-sm flex items-center gap-3'>
                <ListChecks className='text-primary w-5 h-5' />
                <div>
                  <p className='text-sm text-muted-foreground'>{t('profile.createdEvents', 'Created Events')}</p>
                  <p className='text-foreground font-medium'>
                    {detailsProfile.createdEvents?.length || 0}
                  </p>
                </div>
              </div>
            </div>
            {detailsProfile.profileInfo && (
              <div className='w-full p-4 rounded-lg bg-primary/10 shadow-sm'>
                <p className='text-sm text-muted-foreground mb-2'>{t('profile.profileInfo', 'Profile Info')}</p>
                <p className='text-foreground italic'>
                  {detailsProfile.profileInfo}
                </p>
              </div>
            )}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className='flex justify-between gap-8'
            >
              {dataLink.map((e, index) => (
                <Link
                  key={index}
                  href={`${e.link}`}
                  className='mt-6 px-6 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg transform hover:scale-105 transition-transform'
                >
                  {e.title}
                </Link>
              ))}
            </motion.div>

            <section className='w-full border-t border-border pt-6 text-start'>
              <ChangePasswordForm />
            </section>

            <section
              aria-labelledby='security-heading'
              className='w-full border-t border-border pt-6 text-start'
            >
              <h3 id='security-heading' className='flex items-center gap-2 font-semibold text-foreground'>
                <LogOut className='h-4 w-4 text-primary' aria-hidden />
                {t('session.securityTitle', 'Security')}
              </h3>
              <p className='mt-1 text-sm text-muted-foreground'>
                {t(
                  'session.logoutAllHelp',
                  'Signed in on a device you no longer use, or think someone else has access? End every session, including this one.',
                )}
              </p>
              {confirmingLogoutAll ? (
                <div className='mt-3 flex flex-wrap items-center gap-3'>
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
                <Button variant='outline' className='mt-3' onClick={() => setConfirmingLogoutAll(true)}>
                  {t('session.logoutAll', 'Log out of all devices')}
                </Button>
              )}
            </section>

            <div className='w-full'>
              <DeleteAccountSection />
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
