'use client';
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Loader2, Mail, User, FileText } from 'lucide-react';
import { put } from '@/lib/api/base';
import { useI18n } from '@/context/I18nContext';

// ✅ Schema
const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  profileInfo: z.string().max(500).optional(),
  hostCategory: z.string().optional(),
  // Required by the API only when the email address changes.
  currentPassword: z.string().optional(),
});

export default function EditProfilePage() {
  const { token, detailsProfile, userRole, refreshProfile } = useAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: detailsProfile?.name || '',
      email: detailsProfile?.email || '',
      profileInfo: detailsProfile?.profileInfo || '',
      hostCategory: (detailsProfile as any)?.hostCategory?.name || '',
    },
  });

  useEffect(() => {
    if (token && detailsProfile) {
      form.reset({
        name: detailsProfile?.name || '',
        email: detailsProfile?.email || '',
        profileInfo: detailsProfile?.profileInfo || '',
        hostCategory: (detailsProfile as any)?.hostCategory?.name || '',
      });
    }
  }, [detailsProfile, form, token]);
  const emailChanged =
    Boolean(detailsProfile?.email) &&
    form.watch('email').trim().toLowerCase() !== detailsProfile?.email?.toLowerCase();

  const onSubmit = async (values: z.infer<typeof profileSchema>) => {
    if (emailChanged && !values.currentPassword) {
      form.setError('currentPassword', {
        message: t('profileEdit.passwordForEmail', 'Enter your current password to change your email address.'),
      });
      return;
    }
    setLoading(true);
    try {
      const { currentPassword, ...rest } = values;
      const res = await put<{ message: string; emailVerificationRequired?: boolean }>(
        `/profile`,
        emailChanged ? { ...rest, currentPassword } : rest,
        { token },
      );
      await refreshProfile();
      form.setValue('currentPassword', '');

      toast({
        title: t('resetPassword.successTitle', 'Success'),
        description: res?.emailVerificationRequired
          ? t(
              'profileEdit.confirmNewEmail',
              'We sent a link to your new email address: confirm it before your next sign-in.',
            )
          : t('profileEdit.updateSuccess', 'Profile updated successfully ✅'),
      });
    } catch (error: any) {
      toast({
        title: t('events.errorTitle', 'Error'),
        description: error?.message || t('profileEdit.somethingWrong', 'Something went wrong ❌'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='min-h-screen bg-gradient-to-br from-card to-primary/10 p-6 flex items-center justify-center'>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className='w-full max-w-lg bg-card rounded-2xl shadow-xl border border-primary/25 p-8'
      >
        <h2 className='text-2xl font-bold text-center text-primary mb-6'>
          {t('profile.editProfile', 'Edit Profile')}
        </h2>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className='space-y-6'
          >
            {/* Name */}
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('signup.name', 'Name')}</FormLabel>
                  <FormControl>
                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      className='relative'
                    >
                      <User className='absolute end-3 top-1/2 transform -translate-y-1/2 text-primary' />
                      <Input
                        placeholder={t('signup.enterName', 'Enter your name')}
                        className='w-full rounded-lg p-3 pe-10 border-2 border-primary/15 focus:border-primary transition-all'
                        {...field}
                      />
                    </motion.div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Email */}
            <FormField
              control={form.control}
              name='email'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('auth.email', 'Email')}</FormLabel>
                  <FormControl>
                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      className='relative'
                    >
                      <Mail className='absolute end-3 top-1/2 transform -translate-y-1/2 text-primary' />
                      <Input
                        placeholder={t('auth.emailPlaceholder', 'your@email.com')}
                        className='w-full rounded-lg p-3 pe-10 border-2 border-primary/15 focus:border-primary transition-all'
                        {...field}
                      />
                    </motion.div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Current password: only when the email address changes */}
            {emailChanged && (
              <FormField
                control={form.control}
                name='currentPassword'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('account.currentPassword', 'Current password')}</FormLabel>
                    <FormControl>
                      <Input
                        type='password'
                        autoComplete='current-password'
                        className='w-full rounded-lg p-3 border-2 border-primary/15 focus:border-primary transition-all'
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <p className='text-xs text-muted-foreground'>
                      {t(
                        'profileEdit.emailChangeHelp',
                        'Changing your email needs your password. We will send a confirmation link to the new address.',
                      )}
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Host Extra Fields */}
            {userRole === 'host' && (
              <>
                {/* Profile Info */}
                <FormField
                  control={form.control}
                  name='profileInfo'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('profile.profileInfo', 'Profile Info')}</FormLabel>
                      <FormControl>
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          className='relative'
                        >
                          <FileText className='absolute end-3 top-3 text-primary' />
                          <textarea
                            placeholder={t('profileEdit.hostingExperiencePlaceholder', 'Tell us more about your hosting experience...')}
                            className='w-full rounded-lg p-3 pe-10 border-2 border-primary/15 focus:border-primary transition-all min-h-[100px]'
                            {...field}
                          />
                        </motion.div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Host Category */}
                <FormField
                  control={form.control}
                  name='hostCategory'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('profileEdit.hostCategory', 'Host Category')}</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t('profileEdit.enterCategoryName', 'Enter category name')}
                          className='w-full rounded-lg p-3 border-2 border-primary/15 focus:border-primary transition-all'
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}

            {/* Submit */}
            <motion.button
              type='submit'
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className={`w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold py-3 rounded-lg transition-all ${
                loading ? 'opacity-80' : 'hover:shadow-lg'
              }`}
              disabled={loading}
            >
              {loading ? (
                <div className='flex items-center justify-center'>
                  <Loader2 className='animate-spin me-2' />
                  {t('eventEditForm.saving', 'Saving...')}
                </div>
              ) : (
                t('eventEditForm.saveChanges', 'Save Changes')
              )}
            </motion.button>
          </form>
        </Form>
      </motion.div>
    </div>
  );
}
