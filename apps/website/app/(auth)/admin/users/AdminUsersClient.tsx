'use client';
import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useDebounce } from 'use-debounce';
import { motion } from 'framer-motion';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Plus,
  Trash2,
  User,
  UserX,
  UserCheck,
  Filter,
  Activity,
  Clock,
  X,
  Check,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';
import { get, del, apiRequest } from '@/lib/api/base';
import StatCard from '@/components/admin/users/StatCard';
import ErrorState from '@/components/ui/ErrorState';
import NotFound from '@/components/ui/NotFound';
import { useI18n } from '@/context/I18nContext';

const RoleChart = dynamic(() => import('@/components/admin/users/RoleChart'), {
  ssr: false,
  loading: () => (
    <div className='h-56 rounded-2xl bg-muted/50 animate-pulse' />
  ),
});
const SignupTrendChart = dynamic(
  () => import('@/components/admin/users/SignupTrendChart'),
  {
    ssr: false,
    loading: () => (
      <div className='h-56 rounded-2xl bg-muted/50 animate-pulse' />
    ),
  },
);
const SearchInput = dynamic(() => import('@/components/ui/SearchInput'));
const Loading = dynamic(
  () => import('@/components/ui/Loading').then((m) => m.Loading),
  { ssr: false, loading: () => <div className='min-h-[30vh]' /> },
);
const Stats = dynamic(
  () => import('@/components/ui/Stats').then((m) => m.Stats),
  { ssr: false },
);
const DeleteConfirmationDialog = dynamic(
  () => import('@/components/dialog/DeleteConfirmationDialog'),
  { ssr: false },
);
const StatusConfirmationDialog = dynamic(
  () =>
    import('@/components/ui/StatusConfirmationDialog').then(
      (m) => m.StatusConfirmationDialog,
    ),
  { ssr: false },
);

const userSchema = z.object({
  _id: z.string().optional(),
  name: z.string().min(2, 'Name must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
  role: z.string(),
  hostStatus: z.string(),
});
export type User = z.infer<typeof userSchema>;

export default function AdminUsersClient({
  initialUsers,
  initialToken,
}: {
  initialUsers: User[];
  initialToken?: string;
}) {
  const { t } = useI18n();
  const { toast } = useToast();
  const { token } = useAuth();
  const [users, setUsers] = useState<User[]>(initialUsers || []);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [selectedStatusUser, setSelectedStatusUser] = useState<User | null>(
    null,
  );
  const [nextStatus, setNextStatus] = useState<'approved' | 'rejected'>(
    'approved',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery] = useDebounce(searchQuery, 300);
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const usersPerPage = 8;
  const queryClient = useQueryClient();

  const form = useForm<User>({
    resolver: zodResolver(userSchema),
    defaultValues: { name: '', email: '', role: '', hostStatus: '' },
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () =>
      get<{ users: User[] }>(`/admin/users`, {
        token: token || initialToken,
        onError: (err) =>
          toast({
            title: 'Error',
            description: err.message,
            variant: 'destructive',
          }),
      }),
    enabled: !!(token || initialToken),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
    initialData: { users: initialUsers || [] },
  });

  useEffect(() => {
    setUsers(data?.users || []);
  }, [data]);

  const totalUsers = users.length;
  const totalAdmins = users.filter((u) => u.role === 'admin').length;
  const totalHosts = users.filter((u) => u.role === 'host').length;
  const totalRegular = users.filter((u) => u.role === 'user').length;
  const rejectedHosts = users.filter(
    (u) => u.role === 'host' && u.hostStatus === 'rejected',
  ).length;
  const activeUsers = totalUsers - rejectedHosts;
  const inactiveUsers = rejectedHosts;

  const roleChartData = [
    { label: t('common.admin', 'Admin'), value: totalAdmins, color: '#8b5cf6' },
    { label: t('common.host', 'Host'), value: totalHosts, color: '#f59e0b' },
    { label: t('common.user', 'User'), value: totalRegular, color: '#10b981' },
  ];
  const signupTrend = Array.from({ length: 6 }).map((_, i) => ({
    label: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'][i] || `M${i + 1}`,
    value: Math.max(
      1,
      Math.round((totalUsers || 10) * (0.5 + Math.sin((i + 1) * 0.8) * 0.3)),
    ),
  }));

  // Role/status are dropdown filters; text search, sorting and paging are handled by TanStack Table.
  const filteredUsers = useMemo(
    () =>
      users.filter(
        (user) =>
          (roleFilter === 'all' || user.role === roleFilter) &&
          (statusFilter === 'all' || user.hostStatus === statusFilter),
      ),
    [users, roleFilter, statusFilter],
  );

  const statusMutation = useMutation({
    mutationFn: async ({
      userId,
      hostStatus,
    }: {
      userId: string;
      hostStatus: 'approved' | 'rejected' | 'pending';
    }) =>
      apiRequest<{ message: string; user: User }>(
        `/admin/hosts/${userId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ hostStatus }),
          token,
        },
      ),
    onSuccess: (resp) => {
      toast({
        title: t('adminUsers.statusUpdated', 'Status Updated'),
        description: resp.message,
        className: 'bg-blue-600 text-white border-0',
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === resp.user._id ? (resp.user as any) : u)),
      );
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err: any) => {
      toast({
        title: t('common.error', 'Error'),
        description: err?.message || t('common.unexpectedError', 'An unexpected error occurred.'),
        className: 'bg-red-500 text-white border-0',
      });
    },
  });
  const handleToggleStatus = (
    user: User,
    newStatus: 'approved' | 'rejected' | 'pending',
  ) => {
    statusMutation.mutate({
      userId: user._id as string,
      hostStatus: newStatus,
    });
  };

  const deleteMutation = useMutation({
    mutationFn: async (userId: string) =>
      del<{ message: string }>(`/admin/users/${userId}`, { token }),
    onSuccess: (resp, userId) => {
      toast({
        title: t('adminUsers.userDeleted', 'User Deleted'),
        description: resp.message,
        className: 'bg-green-600 text-white border-0',
      });
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setIsDeleteModalOpen(false);
      setSelectedUser(null);
    },
    onError: (err: any) => {
      toast({
        title: t('common.error', 'Error'),
        description: err?.message || t('common.unexpectedError', 'An unexpected error occurred.'),
        className: 'bg-red-500 text-white border-0',
      });
    },
  });
  const confirmDelete = async () => {
    if (!selectedUser) return;
    deleteMutation.mutate(selectedUser._id as string);
  };

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((n) => n[0])
      .join('');

  const openStatusDialog = (
    user: User,
    status?: 'approved' | 'rejected',
  ) => {
    setSelectedStatusUser(user);
    if (status) setNextStatus(status);
    setIsStatusDialogOpen(true);
  };

  const columns = useMemo<ColumnDef<User>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('adminUsers.name', 'Name'),
        cell: ({ row }) => (
          <div className='flex items-center gap-3 font-medium'>
            <Avatar>
              <AvatarFallback className='bg-primary/10 text-primary'>
                {getInitials(row.original.name)}
              </AvatarFallback>
            </Avatar>
            <span className='text-foreground'>
              {row.original.name}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'email',
        header: t('adminUsers.email', 'Email'),
        cell: ({ getValue }) => (
          <span className='text-foreground'>
            {getValue<string>()}
          </span>
        ),
      },
      {
        accessorKey: 'role',
        header: t('adminUsers.role', 'Role'),
        cell: ({ getValue }) => (
          <Badge className='px-2.5 py-0.5 rounded-full text-xs capitalize'>
            {t(`common.${getValue<string>()}`, getValue<string>())}
          </Badge>
        ),
      },
      {
        id: 'joinDate',
        header: t('adminUsers.joinDate', 'Join Date'),
        enableSorting: false,
        cell: () => <span className='text-muted-foreground'>-</span>,
      },
      {
        accessorKey: 'hostStatus',
        header: t('adminUsers.hostStatus', 'Host Status'),
        cell: ({ row }) => {
          const user = row.original;
          if (user.role !== 'host') return '-';
          return (
            <Badge
              variant={
                user.hostStatus === 'pending'
                  ? 'default'
                  : user.hostStatus === 'approved'
                    ? 'success'
                    : user.hostStatus === 'rejected'
                      ? 'destructive'
                      : 'secondary'
              }
              className='capitalize px-2.5 py-0.5 rounded-full text-xs'
            >
              {user.hostStatus}
            </Badge>
          );
        },
      },
      {
        id: 'handleStatus',
        header: t('adminUsers.handleStatus', 'Handle Status'),
        enableSorting: false,
        cell: ({ row }) => {
          const user = row.original;
          if (user.role !== 'host') return null;
          const approveBtn = (
            <Button
              variant='outline'
              size='sm'
              className='text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-500/15 shadow-sm hover:shadow'
              onClick={() => openStatusDialog(user, 'approved')}
            >
              {t('common.approve', 'Approve')}
            </Button>
          );
          const rejectBtn = (
            <Button
              variant='outline'
              size='sm'
              className='text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 shadow-sm hover:shadow'
              onClick={() => openStatusDialog(user, 'rejected')}
            >
              {t('common.reject', 'Reject')}
            </Button>
          );
          if (user.hostStatus === 'pending')
            return (
              <div className='flex gap-2'>
                {approveBtn}
                {rejectBtn}
              </div>
            );
          return user.hostStatus === 'approved' ? rejectBtn : approveBtn;
        },
      },
      {
        id: 'actions',
        header: t('adminUsers.actions', 'Actions'),
        enableSorting: false,
        cell: ({ row }) => {
          const user = row.original;
          return (
            <div className='flex gap-2'>
              {user.role === 'host' && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant='outline'
                      size='icon'
                      aria-label={t('adminUsers.editUserStatus', 'Edit user status')}
                      onClick={() => openStatusDialog(user)}
                      className={
                        (user.hostStatus === 'approved'
                          ? 'text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-500/15 '
                          : 'text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-500/15 ') +
                        'shadow-sm hover:shadow'
                      }
                    >
                      {user.hostStatus === 'approved' ? (
                        <UserX className='h-4 w-4' />
                      ) : (
                        <UserCheck className='h-4 w-4' />
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{t('adminUsers.editStateUser', 'Edit State User')}</p>
                  </TooltipContent>
                </Tooltip>
              )}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant='outline'
                    size='icon'
                    aria-label={t('adminUsers.deleteUser2', 'Delete user')}
                    onClick={() => {
                      setSelectedUser(user);
                      setIsDeleteModalOpen(true);
                    }}
                    className='text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 shadow-sm hover:shadow'
                  >
                    <Trash2 className='h-4 w-4' />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t('adminUsers.deleteUser', 'Delete User')}</p>
                </TooltipContent>
              </Tooltip>
            </div>
          );
        },
      },
    ],
    [],
  );

  const adminCount = users.filter((e) => e.role === 'admin').length;
  const hostCount = users.filter((e) => e.role === 'host').length;
  const userCount = users.filter((e) => e.role === 'user').length;
  const pendingHostCount = users.filter(
    (e) => e.hostStatus === 'pending',
  ).length;
  const aproveHostCount = users.filter(
    (e) => e.hostStatus === 'aproved',
  ).length;
  const rejectedHostCount = users.filter(
    (e) => e.hostStatus === 'rejected',
  ).length;
  const kpis = useMemo(() => {
    const total = users.length;
    return [
      { title: t('common.total', 'Total'), value: total, change: '+0%', icon: Activity },
      { title: t('common.admin', 'Admin'), value: adminCount, change: '+0%', icon: Activity },
      { title: t('common.host', 'Host'), value: hostCount, change: '-0%', icon: Activity },
      { title: t('common.user', 'User'), value: userCount, change: '+0%', icon: Activity },
      {
        title: t('common.user', 'User'),
        value: pendingHostCount,
        change: '+0%',
        icon: Activity,
      },
      {
        title: t('common.user', 'User'),
        value: aproveHostCount,
        change: '+0%',
        icon: Activity,
      },
      {
        title: t('common.user', 'User'),
        value: rejectedHostCount,
        change: '+0%',
        icon: X,
      },
    ];
  }, [
    adminCount,
    hostCount,
    userCount,
    pendingHostCount,
    aproveHostCount,
    rejectedHostCount,
  ]);
  if (isLoading) {
    return <Loading />;
  }
  if (isError)
    return (
      <div className='p-6'>
        <ErrorState
          title={t('adminUsers.couldNotLoadUsers', 'Could not load users')}
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    );

  return (
    <div className='min-h-screen bg-gradient-to-br from-primary/5 to-blue-100 dark:to-blue-500/10 p-6'>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className='max-w-7xl mx-auto'
      >
        {/* Stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 my-6'
        >
          {kpis.map((k, index) => (
            <StatCard
              key={index}
              title={k.title}
              value={k.value}
              delta={k.change}
              icon={k.icon as any}
            />
          ))}
        </motion.div>

        {/* Charts */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className='grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8'
        >
          <div className='lg:col-span-1'>
            <RoleChart data={roleChartData} />
          </div>
          <div className='lg:col-span-2'>
            <SignupTrendChart data={signupTrend} />
          </div>
        </motion.div>

        {/* Filters and Search */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className='grid grid-cols-1 md:grid-cols-3 gap-4 mb-6'
        >
          <SearchInput
            name='Users'
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            setCurrentPage={() => undefined}
          />
          <Select
            value={roleFilter}
            onValueChange={setRoleFilter}
          >
            <SelectTrigger className='w-full'>
              <div className='flex items-center'>
                <User className='me-2 h-4 w-4' />
                <span>{roleFilter === 'all' ? t('adminUsers.allRoles', 'All Roles') : roleFilter}</span>
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>{t('adminUsers.allRoles', 'All Roles')}</SelectItem>
              <SelectItem value='host'>{t('common.host', 'Host')}</SelectItem>
              <SelectItem value='user'>{t('common.user', 'User')}</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={statusFilter}
            onValueChange={setStatusFilter}
          >
            <SelectTrigger className='w-full'>
              <div className='flex items-center'>
                <Filter className='me-2 h-4 w-4' />
                <span>
                  {statusFilter === 'all' ? t('adminUsers.allStatuses', 'All Statuses') : statusFilter}
                </span>
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>{t('adminUsers.allStatuses', 'All Statuses')}</SelectItem>
              <SelectItem value='approved'>approve</SelectItem>
              <SelectItem value='rejected'>rejecte</SelectItem>
              <SelectItem value='pending'>pending</SelectItem>
            </SelectContent>
          </Select>
        </motion.div>

        {/* Users Table (TanStack Table) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Card className='rounded-2xl border border-border/80 bg-card/80 backdrop-blur p-4 shadow-sm'>
            <TooltipProvider>
              <DataTable
                columns={columns}
                data={filteredUsers}
                globalFilter={debouncedQuery}
                pageSize={usersPerPage}
                getRowId={(user, i) => user._id ?? String(i)}
                initialSorting={[{ id: 'name', desc: false }]}
                emptyMessage={t('adminUsers.noUsersFound', 'No users found')}
                headerClassName='bg-card/60 backdrop-blur text-muted-foreground'
                rowClassName='border-b border-border/70 transition-colors hover:bg-card/60'
              />
            </TooltipProvider>
          </Card>
        </motion.div>

        {/* Stats */}
        <Stats users={users} />
      </motion.div>

      {/* Status Dialog */}
      <StatusConfirmationDialog
        open={isStatusDialogOpen}
        user={selectedStatusUser}
        status={nextStatus}
        onCancel={() => setIsStatusDialogOpen(false)}
        onConfirm={(user) => {
          if (user) handleToggleStatus(user, nextStatus);
          setIsStatusDialogOpen(false);
        }}
      />
      {/* Delete Confirmation Modal */}
      <DeleteConfirmationDialog
        open={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={() => {
          if (selectedUser) confirmDelete();
        }}
        user={selectedUser || undefined}
      />
    </div>
  );
}
