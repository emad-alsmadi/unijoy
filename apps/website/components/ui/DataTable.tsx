'use client';

import * as React from 'react';
import {
  type ColumnDef,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useI18n } from '@/context/I18nContext';

export type { ColumnDef } from '@tanstack/react-table';

export interface DataTableProps<TData> {
  columns: ColumnDef<TData, any>[];
  data: TData[];
  /** Text matched against every column with a string/number value. */
  globalFilter?: string;
  /** Rows per page; omit to disable pagination. */
  pageSize?: number;
  loading?: boolean;
  emptyMessage?: React.ReactNode;
  getRowId?: (row: TData, index: number) => string;
  initialSorting?: SortingState;
  className?: string;
  headerClassName?: string;
  rowClassName?: string;
}

/**
 * Generic table built on TanStack Table (state: sorting, filtering, pagination)
 * rendered with the shared shadcn/Radix table primitives.
 * Columns opt out of sorting with `enableSorting: false`.
 */
export function DataTable<TData>({
  columns,
  data,
  globalFilter,
  pageSize,
  loading,
  emptyMessage = 'No results.',
  getRowId,
  initialSorting = [],
  className,
  headerClassName,
  rowClassName,
}: DataTableProps<TData>) {
  const { t } = useI18n();
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting);
  const paginated = typeof pageSize === 'number' && pageSize > 0;

  const table = useReactTable({
    data,
    columns,
    getRowId,
    state: { sorting, globalFilter: globalFilter ?? '' },
    onSortingChange: setSorting,
    globalFilterFn: 'includesString',
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    ...(paginated
      ? {
          getPaginationRowModel: getPaginationRowModel(),
          initialState: { pagination: { pageIndex: 0, pageSize } },
        }
      : {}),
    autoResetPageIndex: true,
  });

  const columnCount = table.getVisibleLeafColumns().length;
  const rows = table.getRowModel().rows;

  return (
    <div className={cn('space-y-4', className)}>
      <Table>
        <TableHeader className={headerClassName}>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const canSort = header.column.getCanSort();
                const sorted = header.column.getIsSorted();
                const label = header.isPlaceholder
                  ? null
                  : flexRender(header.column.columnDef.header, header.getContext());
                return (
                  <TableHead
                    key={header.id}
                    className='py-3 text-xs font-semibold uppercase tracking-wide'
                    aria-sort={
                      sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined
                    }
                  >
                    {canSort ? (
                      <button
                        type='button'
                        onClick={header.column.getToggleSortingHandler()}
                        className='inline-flex items-center gap-1 uppercase hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded'
                      >
                        {label}
                        {sorted === 'asc' ? (
                          <ArrowUp className='h-3.5 w-3.5' />
                        ) : sorted === 'desc' ? (
                          <ArrowDown className='h-3.5 w-3.5' />
                        ) : (
                          <ArrowUpDown className='h-3.5 w-3.5 opacity-40' />
                        )}
                      </button>
                    ) : (
                      label
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: pageSize ?? 5 }).map((_, i) => (
              <TableRow key={`skeleton-${i}`}>
                <TableCell colSpan={columnCount}>
                  <div className='h-8 w-full rounded bg-muted animate-pulse' />
                </TableCell>
              </TableRow>
            ))
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columnCount} className='h-24 text-center text-muted-foreground'>
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id} className={rowClassName}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className='py-3'>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {paginated && table.getPageCount() > 1 && (
        <div className='flex items-center justify-between gap-2 text-sm text-muted-foreground'>
          <span>
            {table.getState().pagination.pageIndex + 1} / {table.getPageCount()}
          </span>
          <div className='flex items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label={t('dataTable.previousPage', 'Previous page')}
            >
              <ChevronLeft className='h-4 w-4 rtl:rotate-180' />
            </Button>
            <Button
              variant='outline'
              size='sm'
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label={t('dataTable.nextPage', 'Next page')}
            >
              <ChevronRight className='h-4 w-4 rtl:rotate-180' />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataTable;
