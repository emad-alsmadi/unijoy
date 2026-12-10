'use client';

import Link from 'next/link';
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
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';
import { useAdminStats } from '@/features/admin/hooks';
import { LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCardsSkeleton } from '@/components/skeletons';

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
      className={`relative h-full overflow-hidden rounded-2xl border bg-card p-5 shadow-xs transition-[box-shadow,transform] ${
        href ? 'hover:-translate-y-0.5 hover:shadow-md' : ''
      } ${attention ? 'border-warning/40' : 'border-border'}`}
    >
      {/* Accent bar on the start edge for items that need attention */}
      {attention && <span aria-hidden className='absolute inset-y-0 start-0 w-1 bg-warning' />}
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <p className='text-sm text-muted-foreground'>{label}</p>
          <p className='mt-1 text-3xl font-bold tracking-tight text-foreground tabular-nums'>{value}</p>
          {hint && <p className='mt-1 text-xs text-muted-foreground'>{hint}</p>}
        </div>
        <div
          className={`shrink-0 rounded-xl p-3 ${
            attention ? 'bg-warning/15 text-warning-foreground dark:text-warning' : 'bg-primary/10 text-primary'
          }`}
        >
          <Icon className='h-6 w-6' aria-hidden />
        </div>
      </div>
    </motion.div>
  );
  return href ? (
    <Link href={href} className='block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl'>
      {body}
    </Link>
  ) : (
    body
  );
}

export default function AdminDashboardPage() {
  const { t, language } = useI18n();
  const fmt = useFormat();
  const Arrow = language === 'ar' ? ArrowLeft : ArrowRight;

  const { data, isLoading, isError, error, refetch } = useAdminStats();

  const num = fmt.number;
  const money = (n: number) => fmt.currency(n, 'USD');
  const date = (d: string) => fmt.date(d);

  return (
    <div className='mx-auto max-w-7xl'>
      <div>
        <PageHeader
          icon={LayoutDashboard}
          title={t('adminDashboard.title', 'Dashboard')}
          description={t('adminDashboard.subtitle', 'Platform overview and items waiting for your review')}
        />

        {isLoading && <StatCardsSkeleton count={8} />}

        {isError && (
          <div role='alert' className='rounded-2xl border border-destructive/25 bg-destructive/5 p-5 text-destructive'>
            <p>{(error as Error)?.message || t('adminDashboard.loadError', 'Could not load statistics.')}</p>
            <Button variant='destructive' size='sm' className='mt-3' onClick={() => refetch()}>
              {t('adminDashboard.retry', 'Try again')}
            </Button>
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
              <div className='rounded-2xl border border-border bg-card p-5 shadow-sm'>
                <div className='mb-3 flex items-center justify-between'>
                  <h2 className='font-semibold text-primary'>
                    {t('adminDashboard.latestPendingEvents', 'Latest events awaiting review')}
                  </h2>
                  <Link href='/admin/events' className='inline-flex items-center gap-1 text-sm text-primary hover:underline'>
                    {t('adminDashboard.viewAll', 'View all')}
                    <Arrow className='h-4 w-4' aria-hidden />
                  </Link>
                </div>
                {data.pendingEvents.length === 0 ? (
                  <p className='py-6 text-center text-sm text-muted-foreground'>
                    {t('adminDashboard.noPendingEvents', 'No events are waiting for review.')}
                  </p>
                ) : (
                  <ul className='divide-y divide-border'>
                    {data.pendingEvents.map((e) => (
                      <li key={e._id}>
                        <Link
                          href={`/admin/events/${e._id}`}
                          className='flex items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-primary/10'
                        >
                          <span className='min-w-0'>
                            <span className='block truncate font-medium text-foreground'>{e.title}</span>
                            <span className='block truncate text-xs text-muted-foreground'>
                              {e.host?.name || '—'}
                            </span>
                          </span>
                          <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
                            {e.startDate ? date(e.startDate) : ''}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className='rounded-2xl border border-border bg-card p-5 shadow-sm'>
                <div className='mb-3 flex items-center justify-between'>
                  <h2 className='font-semibold text-primary'>
                    {t('adminDashboard.latestPendingHosts', 'Latest host requests')}
                  </h2>
                  <Link href='/admin/users' className='inline-flex items-center gap-1 text-sm text-primary hover:underline'>
                    {t('adminDashboard.viewAll', 'View all')}
                    <Arrow className='h-4 w-4' aria-hidden />
                  </Link>
                </div>
                {data.pendingHosts.length === 0 ? (
                  <p className='py-6 text-center text-sm text-muted-foreground'>
                    {t('adminDashboard.noPendingHosts', 'No host requests are waiting.')}
                  </p>
                ) : (
                  <ul className='divide-y divide-border'>
                    {data.pendingHosts.map((h) => (
                      <li key={h._id} className='flex items-center justify-between gap-3 px-2 py-3'>
                        <span className='min-w-0'>
                          <span className='block truncate font-medium text-foreground'>{h.name}</span>
                          <span className='block truncate text-xs text-muted-foreground' dir='ltr'>
                            {h.email}
                          </span>
                        </span>
                        <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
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
    </div>
  );
}
