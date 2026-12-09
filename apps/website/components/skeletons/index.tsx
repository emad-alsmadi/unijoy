/**
 * Loading placeholders shaped like the real content, so nothing jumps when data arrives.
 * Server-safe (no hooks): usable from loading.tsx files and from client components.
 */
import { Skeleton, SkeletonGroup } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/* ───────────── building blocks ───────────── */

export function PageHeaderSkeleton({ actions = true, className }: { actions?: boolean; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className='space-y-3'>
        <Skeleton className='h-8 w-56 sm:w-72' />
        <Skeleton className='h-4 w-72 max-w-full sm:w-96' />
      </div>
      {actions && <Skeleton className='h-10 w-36 rounded-xl' />}
    </div>
  );
}

export function FilterBarSkeleton({ chips = 4 }: { chips?: number }) {
  return (
    <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
      <Skeleton className='h-11 w-full rounded-xl sm:max-w-sm' />
      <div className='flex gap-2 overflow-hidden'>
        {range(chips).map((i) => (
          <Skeleton key={i} className='h-9 w-20 shrink-0 rounded-full' />
        ))}
      </div>
    </div>
  );
}

/** Matches components/ui/EventCard: 16:9 image, title, meta lines, footer. */
export function EventCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-2xl border border-border bg-card shadow-xs', className)}>
      <Skeleton className='aspect-video w-full rounded-none' />
      <div className='space-y-3 p-5'>
        <div className='flex items-center gap-2'>
          <Skeleton className='h-5 w-16 rounded-full' />
          <Skeleton className='h-5 w-20 rounded-full' />
        </div>
        <Skeleton className='h-6 w-4/5' />
        <Skeleton className='h-4 w-full' />
        <Skeleton className='h-4 w-2/3' />
        <div className='flex items-center justify-between pt-3'>
          <Skeleton className='h-4 w-24' />
          <Skeleton className='h-9 w-24 rounded-xl' />
        </div>
      </div>
    </div>
  );
}

export function EventGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 md:gap-8', className)}>
      {range(count).map((i) => (
        <EventCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Category / hall cards: icon or image, title, two text lines. */
export function InfoCardSkeleton({ media = false }: { media?: boolean }) {
  return (
    <div className='overflow-hidden rounded-2xl border border-border bg-card shadow-xs'>
      {media && <Skeleton className='h-44 w-full rounded-none' />}
      <div className='space-y-3 p-5'>
        {!media && <Skeleton className='size-12 rounded-xl' />}
        <Skeleton className='h-6 w-2/3' />
        <Skeleton className='h-4 w-full' />
        <Skeleton className='h-4 w-4/5' />
        <div className='flex gap-2 pt-2'>
          <Skeleton className='h-6 w-16 rounded-full' />
          <Skeleton className='h-6 w-20 rounded-full' />
        </div>
      </div>
    </div>
  );
}

export function CardGridSkeleton({
  count = 6,
  media = false,
  className,
}: {
  count?: number;
  media?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3', className)}>
      {range(count).map((i) => (
        <InfoCardSkeleton key={i} media={media} />
      ))}
    </div>
  );
}

export function StatCardsSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4', className)}>
      {range(count).map((i) => (
        <div key={i} className='rounded-2xl border border-border bg-card p-5 shadow-xs'>
          <div className='flex items-start justify-between'>
            <div className='space-y-3'>
              <Skeleton className='h-4 w-24' />
              <Skeleton className='h-8 w-16' />
            </div>
            <Skeleton className='size-11 rounded-xl' />
          </div>
          <Skeleton className='mt-4 h-3 w-32' />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton({ className, title = true }: { className?: string; title?: boolean }) {
  const bars = [55, 80, 40, 95, 65, 75, 50, 85, 60, 70];
  return (
    <div className={cn('rounded-2xl border border-border bg-card p-5 shadow-xs', className)}>
      {title && (
        <div className='mb-6 space-y-2'>
          <Skeleton className='h-5 w-40' />
          <Skeleton className='h-3.5 w-56' />
        </div>
      )}
      <div className='flex h-48 items-end gap-2 sm:gap-3'>
        {bars.map((h, i) => (
          <Skeleton key={i} className='flex-1 rounded-t-md rounded-b-none' style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

export function TableSkeleton({
  rows = 8,
  cols = 5,
  toolbar = true,
  className,
}: {
  rows?: number;
  cols?: number;
  toolbar?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('overflow-hidden rounded-2xl border border-border bg-card shadow-xs', className)}>
      {toolbar && (
        <div className='flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between'>
          <Skeleton className='h-10 w-full rounded-lg sm:w-72' />
          <div className='flex gap-2'>
            <Skeleton className='h-10 w-24 rounded-lg' />
            <Skeleton className='h-10 w-28 rounded-lg' />
          </div>
        </div>
      )}
      <div className='grid gap-4 border-b border-border bg-muted/40 px-4 py-3' style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {range(cols).map((i) => (
          <Skeleton key={i} className='h-3.5 w-2/3' />
        ))}
      </div>
      <div className='divide-y divide-border'>
        {range(rows).map((r) => (
          <div
            key={r}
            className='grid items-center gap-4 px-4 py-3.5'
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {range(cols).map((c) =>
              c === 0 ? (
                <div key={c} className='flex items-center gap-3'>
                  <Skeleton className='size-9 shrink-0 rounded-full' />
                  <div className='w-full space-y-1.5'>
                    <Skeleton className='h-3.5 w-3/4' />
                    <Skeleton className='h-3 w-1/2' />
                  </div>
                </div>
              ) : (
                <Skeleton key={c} className={cn('h-4', c === cols - 1 ? 'ms-auto w-16 rounded-full' : 'w-4/5')} />
              ),
            )}
          </div>
        ))}
      </div>
      <div className='flex items-center justify-between p-4'>
        <Skeleton className='h-4 w-32' />
        <div className='flex gap-1.5'>
          {range(4).map((i) => (
            <Skeleton key={i} className='size-9 rounded-lg' />
          ))}
        </div>
      </div>
    </div>
  );
}

export function FormSkeleton({ fields = 5, className }: { fields?: number; className?: string }) {
  return (
    <div className={cn('space-y-6 rounded-2xl border border-border bg-card p-6 shadow-xs', className)}>
      {range(fields).map((i) => (
        <div key={i} className='space-y-2'>
          <Skeleton className='h-4 w-28' />
          <Skeleton className={cn('w-full rounded-xl', i === fields - 1 ? 'h-28' : 'h-11')} />
        </div>
      ))}
      <div className='flex justify-end gap-2 pt-2'>
        <Skeleton className='h-11 w-24 rounded-xl' />
        <Skeleton className='h-11 w-32 rounded-xl' />
      </div>
    </div>
  );
}

/* ───────────── page-level compositions ───────────── */

/** Public listing page (events, categories, halls). */
export function ListingPageSkeleton({
  variant = 'events',
  label,
}: {
  variant?: 'events' | 'cards' | 'media';
  label?: string;
}) {
  return (
    <SkeletonGroup label={label} className='mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8'>
      <PageHeaderSkeleton actions={false} />
      <FilterBarSkeleton />
      {variant === 'events' ? (
        <EventGridSkeleton />
      ) : (
        <CardGridSkeleton media={variant === 'media'} />
      )}
    </SkeletonGroup>
  );
}

export function EventDetailsSkeleton({ label }: { label?: string }) {
  return (
    <SkeletonGroup label={label} className='pb-16'>
      <Skeleton className='h-64 w-full rounded-none sm:h-80 lg:h-96' />
      <div className='mx-auto -mt-16 grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_360px] lg:px-8'>
        <div className='space-y-6 rounded-2xl border border-border bg-card p-6 shadow-sm'>
          <div className='flex gap-2'>
            <Skeleton className='h-6 w-20 rounded-full' />
            <Skeleton className='h-6 w-24 rounded-full' />
          </div>
          <Skeleton className='h-9 w-3/4' />
          <div className='grid gap-4 sm:grid-cols-3'>
            {range(3).map((i) => (
              <div key={i} className='flex items-center gap-3'>
                <Skeleton className='size-10 rounded-xl' />
                <div className='flex-1 space-y-1.5'>
                  <Skeleton className='h-3 w-14' />
                  <Skeleton className='h-4 w-24' />
                </div>
              </div>
            ))}
          </div>
          <div className='space-y-2.5 pt-2'>
            {range(5).map((i) => (
              <Skeleton key={i} className={cn('h-4', i === 4 ? 'w-1/2' : 'w-full')} />
            ))}
          </div>
        </div>
        <div className='h-fit space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm'>
          <Skeleton className='h-8 w-28' />
          <Skeleton className='h-2 w-full rounded-full' />
          <Skeleton className='h-4 w-40' />
          <Skeleton className='h-12 w-full rounded-xl' />
          <Skeleton className='h-4 w-2/3' />
        </div>
      </div>
    </SkeletonGroup>
  );
}

export function ProfileSkeleton({ label }: { label?: string }) {
  return (
    <SkeletonGroup label={label} className='mx-auto max-w-5xl px-4 py-10 sm:px-6'>
      <div className='overflow-hidden rounded-3xl border border-border bg-card shadow-sm'>
        <Skeleton className='h-36 w-full rounded-none' />
        <div className='flex flex-col items-center gap-4 px-6 pb-8 sm:flex-row sm:items-end'>
          <Skeleton className='-mt-12 size-28 rounded-full ring-4 ring-card' />
          <div className='flex-1 space-y-2 text-center sm:text-start'>
            <Skeleton className='mx-auto h-7 w-48 sm:mx-0' />
            <Skeleton className='mx-auto h-4 w-64 sm:mx-0' />
          </div>
          <Skeleton className='h-10 w-32 rounded-xl' />
        </div>
      </div>
      <div className='mt-8 grid gap-6 md:grid-cols-3'>
        {range(3).map((i) => (
          <div key={i} className='space-y-3 rounded-2xl border border-border bg-card p-5'>
            <Skeleton className='h-4 w-24' />
            <Skeleton className='h-7 w-16' />
          </div>
        ))}
      </div>
      <FormSkeleton fields={4} className='mt-8' />
    </SkeletonGroup>
  );
}

export function TicketListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className='space-y-4'>
      {range(count).map((i) => (
        <div key={i} className='flex overflow-hidden rounded-2xl border border-border bg-card shadow-xs'>
          <Skeleton className='hidden w-40 shrink-0 rounded-none sm:block' />
          <div className='flex-1 space-y-3 p-5'>
            <Skeleton className='h-5 w-20 rounded-full' />
            <Skeleton className='h-6 w-3/5' />
            <Skeleton className='h-4 w-2/5' />
          </div>
          <div className='flex items-center border-s border-dashed border-border p-5'>
            <Skeleton className='size-20 rounded-lg' />
          </div>
        </div>
      ))}
    </div>
  );
}

export function InvoiceSkeleton({ label }: { label?: string }) {
  return (
    <SkeletonGroup label={label} className='mx-auto max-w-3xl px-4 py-10'>
      <div className='space-y-8 rounded-2xl border border-border bg-card p-8 shadow-sm'>
        <div className='flex justify-between'>
          <div className='space-y-2'>
            <Skeleton className='h-8 w-32' />
            <Skeleton className='h-4 w-48' />
          </div>
          <Skeleton className='size-16 rounded-xl' />
        </div>
        <div className='grid gap-6 sm:grid-cols-2'>
          {range(2).map((i) => (
            <div key={i} className='space-y-2'>
              <Skeleton className='h-3.5 w-20' />
              <Skeleton className='h-4 w-40' />
              <Skeleton className='h-4 w-32' />
            </div>
          ))}
        </div>
        <TableSkeleton rows={3} cols={4} toolbar={false} />
        <div className='ms-auto w-56 space-y-2'>
          <Skeleton className='h-4 w-full' />
          <Skeleton className='h-6 w-full' />
        </div>
      </div>
    </SkeletonGroup>
  );
}

/** Admin / host console page: header, KPI row, then a chart, table or card grid. */
export function DashboardPageSkeleton({
  variant = 'table',
  stats = true,
  label,
}: {
  variant?: 'table' | 'overview' | 'cards' | 'events' | 'form';
  stats?: boolean;
  label?: string;
}) {
  return (
    <SkeletonGroup label={label} className='space-y-6'>
      <PageHeaderSkeleton />
      {stats && <StatCardsSkeleton />}
      {variant === 'overview' && (
        <>
          <div className='grid gap-6 lg:grid-cols-3'>
            <ChartSkeleton className='lg:col-span-2' />
            <ChartSkeleton />
          </div>
          <TableSkeleton rows={5} />
        </>
      )}
      {variant === 'table' && <TableSkeleton />}
      {variant === 'cards' && <CardGridSkeleton />}
      {variant === 'events' && <EventGridSkeleton />}
      {variant === 'form' && <FormSkeleton />}
    </SkeletonGroup>
  );
}

/** Create / edit pages on the public chrome. */
export function FormPageSkeleton({ label }: { label?: string }) {
  return (
    <SkeletonGroup label={label} className='mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6'>
      <PageHeaderSkeleton actions={false} />
      <FormSkeleton fields={6} />
    </SkeletonGroup>
  );
}

export function HomeSkeleton({ label }: { label?: string }) {
  return (
    <SkeletonGroup label={label}>
      <div className='mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24'>
        <div className='space-y-5'>
          <Skeleton className='h-6 w-48 rounded-full' />
          <Skeleton className='h-14 w-full' />
          <Skeleton className='h-14 w-4/5' />
          <Skeleton className='h-5 w-full' />
          <Skeleton className='h-5 w-3/4' />
          <div className='flex gap-3 pt-4'>
            <Skeleton className='h-12 w-40 rounded-full' />
            <Skeleton className='h-12 w-32 rounded-full' />
          </div>
        </div>
        <Skeleton className='aspect-[4/3] w-full rounded-3xl' />
      </div>
      <div className='mx-auto max-w-7xl space-y-8 px-4 pb-16 sm:px-6 lg:px-8'>
        <PageHeaderSkeleton actions={false} />
        <EventGridSkeleton count={3} />
      </div>
    </SkeletonGroup>
  );
}
