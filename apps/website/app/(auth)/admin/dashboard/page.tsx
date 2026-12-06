'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Users,
  UserCheck,
  UserCog,
  CalendarClock,
  CalendarCheck,
  University,
  Layers,
  Wallet,
  ArrowLeft,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { fetchAdminStats } from '@/lib/api/adminStats';

type Tone = 'neutral' | 'attention';

function Metric({
  label,
  value,
  hint,
  icon: Icon,
  href,
  tone = 'neutral',
  delay = 0,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  href?: string;
  tone?: Tone;
  delay?: number;
}) {
  const attention = tone === 'attention';
  const body = (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={`h-full rounded-2xl border p-5 shadow-sm transition-shadow ${
        href ? 'hover:shadow-md' : ''
      } ${attention ? 'border-amber-200 bg-amber-50' : 'border-purple-100 bg-white'}`}
    >
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <p className='text-sm text-gray-500'>{label}</p>
          <p
            className={`mt-1 text-3xl font-extrabold tracking-tight tabular-nums ${
              attention ? 'text-amber-700' : 'text-purple-900'
            }`}
          >
            {value}
          </p>
          {hint && <p className='mt-1 text-xs text-gray-500'>{hint}</p>}
        </div>
        <div
          className={`shrink-0 rounded-xl p-3 ${
            attention ? 'bg-amber-100 text-amber-700' : 'bg-purple-100 text-purple-700'
          }`}
        >
          <Icon className='h-6 w-6' aria-hidden />
        </div>
      </div>
    </motion.div>
  );
  return href ? (
    <Link href={href} className='block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 rounded-2xl'>
      {body}
    </Link>
  ) : (
    body
  );
}

export default function AdminDashboardPage() {
  const { token } = useAuth();
  const { t, language } = useI18n();
  const locale = language === 'ar' ? 'ar' : 'en';
  const Arrow = language === 'ar' ? ArrowLeft : ArrowRight;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-stats', token],
    queryFn: () => fetchAdminStats(token),
    enabled: Boolean(token),
  });

  const num = (n: number) => new Intl.NumberFormat(locale).format(n);
  const money = (n: number) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format(n);
  const date = (d: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(d));

  return (
    <main className='min-h-screen bg-gray-50 py-8'>
      <div className='mx-auto max-w-7xl px-4 sm:px-8'>
        <header className='mb-6'>
          <h1 className='text-2xl font-bold text-purple-900 md:text-3xl'>
            {t('adminDashboard.title', 'Dashboard')}
          </h1>
          <p className='mt-1 text-gray-600'>
            {t('adminDashboard.subtitle', 'Platform overview and items waiting for your review')}
          </p>
        </header>

        {isLoading && (
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4' aria-busy='true'>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className='h-28 animate-pulse rounded-2xl bg-white shadow-sm' />
            ))}
          </div>
        )}

        {isError && (
          <div className='rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700'>
            <p>{(error as Error)?.message || t('adminDashboard.loadError', 'Could not load statistics.')}</p>
            <button
              type='button'
              onClick={() => refetch()}
              className='mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700'
            >
              {t('adminDashboard.retry', 'Try again')}
            </button>
          </div>
        )}

        {data && (
          <>
            <section className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              <Metric
                label={t('adminDashboard.pendingEvents', 'Events awaiting review')}
                value={num(data.events.pending)}
                icon={CalendarClock}
                href='/admin/events'
                tone={data.events.pending > 0 ? 'attention' : 'neutral'}
              />
              <Metric
                label={t('adminDashboard.pendingHosts', 'Hosts awaiting approval')}
                value={num(data.hosts.pending)}
                icon={UserCog}
                href='/admin/users'
                tone={data.hosts.pending > 0 ? 'attention' : 'neutral'}
                delay={0.05}
              />
              <Metric
                label={t('adminDashboard.upcomingEvents', 'Upcoming approved events')}
                value={num(data.events.upcomingApproved)}
                hint={t('adminDashboard.approvedTotal', '{count} approved in total', {
                  count: num(data.events.approved),
                })}
                icon={CalendarCheck}
                href='/admin/events'
                delay={0.1}
              />
              <Metric
                label={t('adminDashboard.revenue', 'Revenue')}
                value={money(data.revenue.total)}
                hint={t('adminDashboard.payments', '{count} completed payments', {
                  count: num(data.revenue.payments),
                })}
                icon={Wallet}
                delay={0.15}
              />
              <Metric
                label={t('adminDashboard.users', 'Users')}
                value={num(data.users.user)}
                icon={Users}
                href='/admin/users'
                delay={0.2}
              />
              <Metric
                label={t('adminDashboard.approvedHosts', 'Approved hosts')}
                value={num(data.hosts.approved)}
                icon={UserCheck}
                href='/admin/users'
                delay={0.25}
              />
              <Metric
                label={t('adminDashboard.halls', 'Halls')}
                value={num(data.halls)}
                icon={University}
                href='/admin/hall'
                delay={0.3}
              />
              <Metric
                label={t('adminDashboard.categories', 'Host categories')}
                value={num(data.categories)}
                icon={Layers}
                href='/admin/categories'
                delay={0.35}
              />
            </section>

            <section className='mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2'>
              <div className='rounded-2xl border border-purple-100 bg-white p-5 shadow-sm'>
                <div className='mb-3 flex items-center justify-between'>
                  <h2 className='font-semibold text-purple-900'>
                    {t('adminDashboard.latestPendingEvents', 'Latest events awaiting review')}
                  </h2>
                  <Link href='/admin/events' className='inline-flex items-center gap-1 text-sm text-purple-700 hover:underline'>
                    {t('adminDashboard.viewAll', 'View all')}
                    <Arrow className='h-4 w-4' aria-hidden />
                  </Link>
                </div>
                {data.pendingEvents.length === 0 ? (
                  <p className='py-6 text-center text-sm text-gray-500'>
                    {t('adminDashboard.noPendingEvents', 'No events are waiting for review.')}
                  </p>
                ) : (
                  <ul className='divide-y divide-gray-100'>
                    {data.pendingEvents.map((e) => (
                      <li key={e._id}>
                        <Link
                          href={`/admin/events/${e._id}`}
                          className='flex items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-purple-50'
                        >
                          <span className='min-w-0'>
                            <span className='block truncate font-medium text-gray-900'>{e.title}</span>
                            <span className='block truncate text-xs text-gray-500'>
                              {e.host?.name || '—'}
                            </span>
                          </span>
                          <span className='shrink-0 text-xs text-gray-500 tabular-nums'>
                            {e.startDate ? date(e.startDate) : ''}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className='rounded-2xl border border-purple-100 bg-white p-5 shadow-sm'>
                <div className='mb-3 flex items-center justify-between'>
                  <h2 className='font-semibold text-purple-900'>
                    {t('adminDashboard.latestPendingHosts', 'Latest host requests')}
                  </h2>
                  <Link href='/admin/users' className='inline-flex items-center gap-1 text-sm text-purple-700 hover:underline'>
                    {t('adminDashboard.viewAll', 'View all')}
                    <Arrow className='h-4 w-4' aria-hidden />
                  </Link>
                </div>
                {data.pendingHosts.length === 0 ? (
                  <p className='py-6 text-center text-sm text-gray-500'>
                    {t('adminDashboard.noPendingHosts', 'No host requests are waiting.')}
                  </p>
                ) : (
                  <ul className='divide-y divide-gray-100'>
                    {data.pendingHosts.map((h) => (
                      <li key={h._id} className='flex items-center justify-between gap-3 px-2 py-3'>
                        <span className='min-w-0'>
                          <span className='block truncate font-medium text-gray-900'>{h.name}</span>
                          <span className='block truncate text-xs text-gray-500' dir='ltr'>
                            {h.email}
                          </span>
                        </span>
                        <span className='shrink-0 text-xs text-gray-500 tabular-nums'>
                          {h.createdAt ? date(h.createdAt) : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
