'use client';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { useEventsList } from '@/features/events/hooks';
import { HOST_EVENTS_WITH_ATTENDEES } from '@/features/events/queries';
import { useI18n } from '@/context/I18nContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { UserRoundCheck } from 'lucide-react';

const SearchInput = dynamic(() => import('@/components/ui/SearchInput'));
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { Card } from '@/components/ui/Card';
import { DashboardPageSkeleton } from '@/components/skeletons';
const NotFound = dynamic(() => import('@/components/ui/NotFound'));

export default function HostRegisteredUsersClient() {
  const { t } = useI18n();
  const [search, setSearch] = useState('');

  // Prefetched by page.tsx on the server.
  const { data, isLoading, isError, error } = useEventsList('host', HOST_EVENTS_WITH_ATTENDEES);

  const events = useMemo(() => data?.events ?? [], [data]);

  type RegisteredUser = { name?: string; email?: string; status?: string };
  const columns = useMemo<ColumnDef<RegisteredUser>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('signup.name', 'Name'),
        cell: ({ getValue }) => <span className='font-medium'>{getValue<string>() || '-'}</span>,
      },
      { accessorKey: 'email', header: t('auth.email', 'Email'), cell: ({ getValue }) => getValue<string>() || '-' },
      {
        accessorKey: 'status',
        header: t('hostRegisteredUsers.status', 'Status'),
        cell: ({ getValue }) => <span className='capitalize'>{getValue<string>() || '-'}</span>,
      },
    ],
    [t],
  );

  const filtered = useMemo(() => {
    if (!search.trim()) return events;
    const q = search.toLowerCase();
    return events.filter((ev) => ev.title?.toLowerCase().includes(q));
  }, [events, search]);

  if (isLoading) return <DashboardPageSkeleton variant='table' stats={false} />;
  if (isError) return <NotFound message={(error as Error)?.message || t('events.errorTitle', 'Error')} />;

  return (
    <div className='mx-auto max-w-6xl space-y-6'>
      <PageHeader
        icon={UserRoundCheck}
        title={t('admin.sidebar.registeredUsers', 'Registered Users')}
        description={t('ui.dashboard.registeredDesc', 'Who registered for each of your events.')}
        actions={<SearchInput name='Users' searchQuery={search} setSearchQuery={setSearch} setCurrentPage={() => {}} />}
      />

      {filtered?.length === 0 ? (
        <NotFound message={t('events.notFound', 'No events found')} />
      ) : (
        <div className='space-y-6'>
          {filtered?.map((ev) => (
            <motion.div key={ev._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className='p-4'>
                <div className='flex items-center justify-between mb-4'>
                  <h2 className='text-lg font-semibold'>{ev.title}</h2>
                  <span className='text-sm text-muted-foreground'>
                    {t('halls.total', 'Total: {count}', { count: ev.registeredUsers?.length || 0 })}
                  </span>
                </div>
                {(ev.registeredUsers || []).length === 0 ? (
                  <NotFound variant='inline' message={t('hostRegisteredUsers.noneForEvent', 'No registered users for this event')} />
                ) : (
                  <DataTable
                    columns={columns}
                    data={(ev.registeredUsers || []) as RegisteredUser[]}
                    pageSize={10}
                    headerClassName='bg-muted/60'
                    rowClassName='hover:bg-primary/10'
                  />
                )}
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
