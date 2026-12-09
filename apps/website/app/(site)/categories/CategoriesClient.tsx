'use client';

import { useDebounce } from 'use-debounce';
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAllCategories } from '@/features/categories/hooks';
import ErrorState from '@/components/ui/ErrorState';
import SearchInput from '@/components/ui/SearchInput';
import NotFound from '@/components/ui/NotFound';
import CategorieCard from '@/components/ui/CategorieCard';
import Pagination from '@/components/ui/pagination';
import { useI18n } from '@/context/I18nContext';
import { ListingPageSkeleton } from '@/components/skeletons';

export default function CategoriesClient() {
  const { t } = useI18n();
  // Prefetched by page.tsx; shared with the category filters and select boxes.
  const { data, isPending, isError, error, refetch } = useAllCategories();
  const categories = data ?? [];
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery] = useDebounce(searchQuery, 300);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const categoriesPerPage = 6;

  const filtered = useMemo(() => {
    let temp = categories;
    if (activeFilter !== 'all') {
      temp = temp?.filter((c) => c.name === activeFilter);
    }
    if (debouncedQuery?.trim()) {
      temp = temp?.filter(
        (c) =>
          c.name.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
          c.description.toLowerCase().includes(debouncedQuery.toLowerCase()),
      );
    }
    return temp;
  }, [debouncedQuery, activeFilter, categories]);

  const uniqueFilters = [
    'all',
    ...Array.from(new Set((categories || [])?.map((c) => c.name))),
  ];

  const totalPages = Math.ceil((filtered?.length || 0) / categoriesPerPage);

  const indexOfLast = currentPage * categoriesPerPage;
  const indexOfFirst = indexOfLast - categoriesPerPage;
  const currentHostCategories = (filtered || []).slice(indexOfFirst, indexOfLast);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  return (
    <>
      {isError ? (
        <div className='p-6'>
          <ErrorState
            title={t('categories.loadError', 'Could not load categories')}
            error={error}
            onRetry={() => refetch()}
          />
        </div>
      ) : isPending ? (
        <ListingPageSkeleton variant='cards' />
      ) : (
        <motion.div
          className='p-6 space-y-10 bg-gradient-to-tr from-primary/10 via-card to-blue-100 dark:to-blue-500/10 min-h-screen'
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          <motion.div
            className='flex flex-col md:flex-row justify-between items-center gap-4'
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <SearchInput
              name='Categories Host'
              searchQuery={searchQuery}
              setSearchQuery={(v) => {
                setSearchQuery(v);
                setCurrentPage(1);
              }}
              setCurrentPage={() => setCurrentPage(1)}
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant='outline'
                  className='capitalize w-full md:w-40 text-primary border-primary hover:bg-primary/10'
                >
                  {activeFilter}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className='bg-card border border-primary/40 rounded-lg shadow-md'>
                {uniqueFilters?.map((filter, index) => (
                  <DropdownMenuItem
                    key={index}
                    onClick={() => {
                      setActiveFilter(filter);
                      setCurrentPage(1);
                    }}
                    className='capitalize cursor-pointer hover:bg-primary/10'
                  >
                    {filter}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </motion.div>

          {currentHostCategories?.length > 0 ? (
            <>
              <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-8'>
                {currentHostCategories.map((categorie, index) => (
                  <CategorieCard
                    key={categorie._id}
                    index={index}
                    categorie={categorie}
                  />
                ))}
              </div>
              {filtered.length > 0 && totalPages > 1 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  paginate={paginate}
                />
              )}
            </>
          ) : (
            <NotFound message={t('categories.notFound', 'The Host Categories are not found')} />
          )}
        </motion.div>
      )}
    </>
  );
}
