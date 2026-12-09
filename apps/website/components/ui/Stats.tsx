'use client';
import { User2, UserCheck, UserX } from 'lucide-react';
import { motion } from 'framer-motion';
import type { User } from '@/app/(dashboard)/admin/users/AdminUsersClient';
import { useI18n } from '@/context/I18nContext';

type StatsProps = {
  users: User[];
};

export const Stats = ({ users }: StatsProps) => {
  const { t } = useI18n();
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className='grid grid-cols-1 md:grid-cols-3 gap-4 mt-8'
      >
        <div className='bg-card rounded-lg p-6 shadow-sm border border-border'>
          <div className='flex items-center'>
            <div className='bg-blue-100 dark:bg-blue-500/15 p-3 rounded-full me-4'>
              <User2 className='h-6 w-6 text-blue-600 dark:text-blue-400' />
            </div>
            <div>
              <p className='text-muted-foreground'>{t('stats.totalUsers', 'Total Users')}</p>
              <p className='text-2xl font-bold'>{users?.length}</p>
            </div>
          </div>
        </div>
        <div className='bg-card rounded-lg p-6 shadow-sm border border-border'>
          <div className='flex items-center'>
            <div className='bg-green-100 dark:bg-green-500/15 p-3 rounded-full me-4'>
              <UserCheck className='h-6 w-6 text-green-600 dark:text-green-400' />
            </div>
            <div>
              <p className='text-muted-foreground'>{t('stats.approvedUsers', 'Approved Users')}</p>
              <p className='text-2xl font-bold'>
                {users?.filter((u) => u.hostStatus === 'approved').length}
              </p>
            </div>
          </div>
        </div>
        <div className='bg-card rounded-lg p-6 shadow-sm border border-border'>
          <div className='flex items-center'>
            <div className='bg-primary/10 p-3 rounded-full me-4'>
              <UserX className='h-6 w-6 text-primary' />
            </div>
            <div>
              <p className='text-muted-foreground'>{t('stats.rejectedUsers', 'Rejected Users')}</p>
              <p className='text-2xl font-bold'>
                {users?.filter((u) => u.hostStatus === 'rejected').length}
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
};
