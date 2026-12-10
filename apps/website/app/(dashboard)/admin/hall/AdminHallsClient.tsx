'use client';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useDebounce } from 'use-debounce';
import { useToast } from '@/hooks/use-toast';
import { HallType } from '@/types';
import dynamic from 'next/dynamic';
import { useCreateHall, useDeleteHall, useHallsPage } from '@/features/halls/hooks';
import ErrorState from '@/components/ui/ErrorState';

const DeleteConfirmationDialog = dynamic(
  () => import('@/components/dialog/DeleteConfirmationDialog'),
  { ssr: false },
);
const EditHallDialog = dynamic(
  () => import('@/components/dialog/EditHallDialog'),
  { ssr: false },
);
const SearchInput = dynamic(() => import('@/components/ui/SearchInput'));
const Pagination = dynamic(() => import('@/components/ui/pagination'));
const NotFound = dynamic(() => import('@/components/ui/NotFound'));
const HallCard = dynamic(() => import('@/components/ui/HallCard'));
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AddHallDialog } from '@/components/dialog/AddHallDialog';
import { useI18n } from '@/context/I18nContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { University } from 'lucide-react';
import { DashboardPageSkeleton } from '@/components/skeletons';

export default function AdminHallsClient({
  perPage,
}: {
  perPage: number;
}) {
  const { t } = useI18n();
  const { toast } = useToast();

  const [selectedHall, setSelectedHall] = useState<HallType | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery] = useDebounce(searchQuery, 300);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState<
    'all' | 'available' | 'unavailable'
  >('all');
  const [capacityFilter, setCapacityFilter] = useState<
    'all' | '<=50' | '51-100' | '101-200' | '>200'
  >('all');

  const [currentPage, setCurrentPage] = useState(1);

  // Page 1 comes prefetched from the server (page.tsx); later pages are fetched here.
  const { data, isPending, isError, error, refetch } = useHallsPage({
    page: currentPage,
    perPage,
  });
  const deleteHall = useDeleteHall();
  const createHall = useCreateHall();
  const halls = data?.halls ?? [];
  const totalPages = data?.totalPages ?? 1;

  const showError = (err: Error, fallback: string) =>
    toast({
      title: t('common.error', 'Error'),
      description: err?.message || fallback,
      variant: 'destructive',
    });

  const handleDelete = (hallId: string) => {
    deleteHall.mutate(hallId, {
      onSuccess: () => {
        toast({
          title: t('adminHalls.deletedSuccessfully', 'Deleted Successfully'),
          description: t('adminHalls.hallDeleted', 'Hall deleted.'),
          className: 'bg-green-500 text-white',
        });
        setIsDeleteDialogOpen(false);
        setSelectedHall(null);
      },
      onError: (err) =>
        showError(err, t('adminHalls.failedToDeleteHall', 'Failed to delete hall')),
    });
  };

  const handleAdd = (newHall: HallType) => {
    createHall.mutate(newHall, {
      onSuccess: (res) => {
        toast({
          title: t('adminHalls.successfully', 'Successfully!'),
          description: res?.message || t('adminHalls.hallCreated', 'Hall created.'),
          className: 'bg-green-600 text-white border-0',
        });
        setIsAddDialogOpen(false);
      },
      onError: (err) =>
        showError(err, t('common.somethingWentWrong', 'Something went wrong.')),
    });
  };

  // Search and filters narrow the page the server returned.
  const filteredHalls = useMemo(() => {
    return (halls || []).filter((hall) => {
      const matchesQuery =
        hall?.name?.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
        hall?.location?.toLowerCase().includes(debouncedQuery.toLowerCase());
      const matchesStatus =
        statusFilter === 'all' || (hall.status as any) === statusFilter;
      const c = hall.capacity ?? 0;
      const matchesCapacity =
        capacityFilter === 'all' ||
        (capacityFilter === '<=50' && c <= 50) ||
        (capacityFilter === '51-100' && c >= 51 && c <= 100) ||
        (capacityFilter === '101-200' && c >= 101 && c <= 200) ||
        (capacityFilter === '>200' && c > 200);
      return matchesQuery && matchesStatus && matchesCapacity;
    });
  }, [halls, debouncedQuery, statusFilter, capacityFilter]);

  // The server already paginates: slicing again here hid every page after the first.
  const currentHalls = filteredHalls;

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, capacityFilter, debouncedQuery]);

  if (isPending) return <DashboardPageSkeleton variant='cards' stats={false} />;
  if (isError)
    return (
      <div className='p-6'>
        <ErrorState
          title={t('adminHalls.couldNotLoadHalls', 'Could not load halls')}
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    );

  return (
    <div className='max-w-7xl mx-auto p-6 space-y-6'>
      <PageHeader
        icon={University}
        title={t('admin.sidebar.hall', 'Halls')}
        description={t('ui.dashboard.hallsDesc', 'Venues, their capacity and availability.')}
        actions={
          <Button onClick={() => setIsAddDialogOpen(true)} className='gap-2'>
            <Plus className='h-4 w-4' /> {t('adminHalls.addHall', 'Add Hall')}
          </Button>
        }
      />
      <div className='flex justify-between items-center gap-4 flex-wrap'>
        <SearchInput
          name='Hall'
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          setCurrentPage={() => setCurrentPage(1)}
        />
        <div className='flex items-center gap-3 flex-wrap'>
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as any)}
          >
            <SelectTrigger className='w-[160px] rounded-full border-primary/25 focus:ring-primary'>
              <SelectValue placeholder={t('adminHalls.status', 'Status')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>{t('adminHalls.allStatus', 'All Status')}</SelectItem>
              <SelectItem value='available'>{t('adminHalls.available', 'Available')}</SelectItem>
              <SelectItem value='unavailable'>{t('adminHalls.unavailable', 'Unavailable')}</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={capacityFilter}
            onValueChange={(v) => setCapacityFilter(v as any)}
          >
            <SelectTrigger className='w-[180px] rounded-full border-primary/25 focus:ring-primary'>
              <SelectValue placeholder={t('common.capacity', 'Capacity')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>{t('adminHalls.allCapacities', 'All Capacities')}</SelectItem>
              <SelectItem value='<=50'>{t('adminHalls.upTo50', 'Up to 50')}</SelectItem>
              <SelectItem value='51-100'>51 - 100</SelectItem>
              <SelectItem value='101-200'>101 - 200</SelectItem>
              <SelectItem value='>200'>200+</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {currentHalls?.length > 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6'
        >
          {currentHalls?.map((hall, index) => (
            <HallCard
              key={hall._id || index}
              hall={hall}
              isAdmin
              onEdit={() => {
                setSelectedHall(hall);
                setIsEditDialogOpen(true);
              }}
              onDelete={() => {
                setSelectedHall(hall);
                setIsDeleteDialogOpen(true);
              }}
            />
          ))}
        </motion.div>
      ) : (
        <NotFound message={t('adminHalls.noHallsFound', 'No halls found')} />
      )}

      {filteredHalls.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          paginate={setCurrentPage}
        />
      )}

      <AddHallDialog
        open={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onSubmit={handleAdd}
      />

      <EditHallDialog
        open={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        hall={selectedHall}
      />

      <DeleteConfirmationDialog
        open={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        title={t('adminHalls.deleteHall', 'Delete Hall')}
        description={t('common.confirmDeleteName', 'Are you sure you want to delete {name}?', {
          name: selectedHall?.name || '',
        })}
        onConfirm={() => {
          if (selectedHall?._id) handleDelete(selectedHall._id);
        }}
      />
    </div>
  );
}
