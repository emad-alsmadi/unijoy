'use client';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import dynamic from 'next/dynamic';
import { EventCategory } from '@/types';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { get } from '@/lib/api/base';
import { useI18n } from '@/context/I18nContext';

const SearchInput = dynamic(() => import('@/components/ui/SearchInput'));
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { Card } from '@/components/ui/Card';
const NotFound = dynamic(() => import('@/components/ui/NotFound'));
const Loading = dynamic(() => import('@/components/ui/Loading').then(m => m.Loading), { ssr: false });

export default function HostRegisteredUsersClient({ initialEvents, initialToken }: { initialEvents: EventCategory[]; initialToken?: string }) {
  const { token } = useAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  const [search, setSearch] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['host-registered-users'],
    queryFn: () => get<{ events: EventCategory[] }>(`/host/events`, {
      token: token || initialToken,
      onError: (err) =>
        toast({
          title: t('events.errorTitle', 'Error'),
          description: err.message,
          variant: 'destructive',
        }),
    }),
    enabled: !!(token || initialToken),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
    initialData: { events: initialEvents || [] },
  });

  const events = data?.events || [];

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

  if (isLoading && (initialEvents || []).length === 0) return <Loading />;
  if (isError) return <NotFound message={(error as Error)?.message || t('events.errorTitle', 'Error')} />;

  return (
    <div className='max-w-6xl mx-auto p-6 space-y-6'>
      <div className='flex items-center justify-between gap-4 flex-wrap'>
        <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className='text-2xl font-bold text-purple-900'>
          {t('admin.sidebar.registeredUsers', 'Registered Users')}
        </motion.h1>
        <SearchInput name='Users' searchQuery={search} setSearchQuery={setSearch} setCurrentPage={() => {}} />
      </div>

      {filtered?.length === 0 ? (
        <NotFound message={t('events.notFound', 'No events found')} />
      ) : (
        <div className='space-y-6'>
          {filtered?.map((ev) => (
            <motion.div key={ev._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className='p-4'>
                <div className='flex items-center justify-between mb-4'>
                  <h2 className='text-lg font-semibold text-purple-800'>{ev.title}</h2>
                  <span className='text-sm text-gray-500'>
                    {t('halls.total', 'Total: {count}', { count: ev.registeredUsers?.length || 0 })}
                  </span>
                </div>
                {(ev.registeredUsers || []).length === 0 ? (
                  <NotFound message={t('hostRegisteredUsers.noneForEvent', 'No registered users for this event')} />
                ) : (
                  <DataTable
                    columns={columns}
                    data={(ev.registeredUsers || []) as RegisteredUser[]}
                    pageSize={10}
                    headerClassName='bg-gray-50 dark:bg-slate-900/40'
                    rowClassName='hover:bg-purple-50/50'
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
