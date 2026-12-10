'use client';
import { useToast } from '@/hooks/use-toast';
import { useDebounce } from 'use-debounce';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import dynamic from 'next/dynamic';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { HostCategory } from '@/types';
import NotFound from '@/components/ui/NotFound';
import ErrorState from '@/components/ui/ErrorState';
import {
  useCategoriesPage,
  useCreateCategory,
  useDeleteCategory,
} from '@/features/categories/hooks';
import { useI18n } from '@/context/I18nContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { Building2 } from 'lucide-react';
import { DashboardPageSkeleton } from '@/components/skeletons';

const SearchInput = dynamic(() => import('@/components/ui/SearchInput'));
const Pagination = dynamic(() => import('@/components/ui/pagination'), {
  ssr: false,
  loading: () => <div className='h-10' />,
});
const CategorieCard = dynamic(() => import('@/components/ui/CategorieCard'), {
  ssr: false,
  loading: () => (
    <div className='h-60 rounded-xl bg-primary/10 animate-pulse' />
  ),
});
const AddCategoryDialog = dynamic(
  () =>
    import('@/components/dialog/AddCategoryDialog').then(
      (m) => m.AddCategoryDialog,
    ),
  { ssr: false },
);
const EditCategoryDialog = dynamic(
  () => import('@/components/dialog/EditCategoryDialog'),
  { ssr: false },
);
const DeleteConfirmationDialog = dynamic(
  () => import('@/components/dialog/DeleteConfirmationDialog'),
  { ssr: false },
);

export default function AdminCategoriesClient({
  perPage,
}: {
  perPage: number;
}) {
  const { t } = useI18n();
  const { toast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState<HostCategory | null>(
    null,
  );
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery] = useDebounce(searchQuery, 300);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Page 1 comes prefetched from the server (page.tsx); later pages are fetched here.
  const { data, isPending, isError, error, refetch } = useCategoriesPage({
    page: currentPage,
    perPage,
  });
  const deleteCategory = useDeleteCategory();
  const createCategory = useCreateCategory();

  const categories = data?.categories ?? [];
  const totalPages = data?.totalPages ?? 1;

  const filtered = useMemo(() => {
    let temp = categories;
    if (activeFilter !== 'all')
      temp = temp.filter((c) => c.name === activeFilter);
    if (debouncedQuery.trim()) {
      const q = debouncedQuery.toLowerCase();
      temp = temp.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q),
      );
    }
    return temp;
  }, [categories, activeFilter, debouncedQuery]);

  const uniqueFilters = [
    'all',
    ...Array.from(new Set(categories?.map((c) => c?.name))),
  ] as string[];

  const showError = (err: Error) =>
    toast({
      title: t('common.error', 'Error'),
      description: err.message || t('common.somethingWentWrong', 'Something went wrong.'),
      variant: 'destructive',
    });

  const handleDelete = () => {
    if (!selectedCategory?._id) return;
    deleteCategory.mutate(selectedCategory._id, {
      onSuccess: () => {
        toast({
          title: t('adminCategories.categoryDeleted', 'Category Deleted'),
          description: t('adminCategories.categoryWasDeletedSuccessfully', 'Category was deleted successfully.'),
          className: 'bg-green-600 text-white border-0',
        });
        setIsDeleteDialogOpen(false);
      },
      onError: showError,
    });
  };
  const handleAdd = (newCategory: { name: string; description: string }) => {
    createCategory.mutate(newCategory, {
      onSuccess: (res) => {
        toast({
          title: t('adminCategories.successfully', 'successfully!'),
          description: res?.message || t('adminCategories.categoryAddedSuccessfully', 'Category added successfully!'),
          className: 'bg-green-600 text-white border-0',
        });
        setIsAddDialogOpen(false);
      },
      onError: showError,
    });
  };
  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  if (isPending) return <DashboardPageSkeleton variant='cards' stats={false} />;
  if (isError)
    return (
      <div className='p-6'>
        <ErrorState
          title={t('adminCategories.couldNotLoadCategories', 'Could not load categories')}
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    );

  return (
    <div className='mx-auto max-w-7xl space-y-6'>
      <PageHeader
        icon={Building2}
        title={t('admin.sidebar.hostCategories', 'Host categories')}
        description={t('ui.dashboard.categoriesDesc', 'Faculties, clubs and organisations that can host events.')}
        actions={
          <Button onClick={() => setIsAddDialogOpen(true)}>
            {t('adminCategories.addHostCategory', '+ Add Host Category')}
          </Button>
        }
      />
      <div className='flex flex-col md:flex-row justify-between items-center gap-4'>
        <SearchInput
          name='Host Categories'
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          setCurrentPage={() => setCurrentPage(1)}
        />
        <div className='flex justify-between items-center'>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant='outline'
                className='capitalize w-full md:w-40'
              >
                {activeFilter}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {uniqueFilters.map((filter) => (
                <DropdownMenuItem
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className='capitalize cursor-pointer'
                >
                  {filter}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6'>
          {filtered.map((categorie, index) => (
            <CategorieCard
              key={categorie._id}
              index={index}
              categorie={categorie}
              onEdit={() => {
                setSelectedCategory(categorie);
                setIsEditDialogOpen(true);
              }}
              onDelete={() => {
                setSelectedCategory(categorie);
                setIsDeleteDialogOpen(true);
              }}
            />
          ))}
        </div>
      ) : (
        <NotFound message={t('adminCategories.theHostCategoriesAreNot', 'The Host Categories are not found')} />
      )}

      <EditCategoryDialog
        open={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        category={selectedCategory}
      />
      <DeleteConfirmationDialog
        open={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        title={t('adminCategories.deleteHostCategory', 'Delete Host Category')}
        description={t('common.confirmDeleteName', 'Are you sure you want to delete {name}?', {
          name: selectedCategory?.name || '',
        })}
        onConfirm={handleDelete}
      />
      <AddCategoryDialog
        open={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onSubmit={handleAdd}
      />

      {filtered.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          paginate={paginate}
        />
      )}
    </div>
  );
}
