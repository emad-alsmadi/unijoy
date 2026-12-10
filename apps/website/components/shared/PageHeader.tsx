import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Title row for admin / host console pages: optional icon, title, description,
 * and actions (buttons) on the end side. Stacks on small screens.
 */
export function PageHeader({
  icon: Icon,
  title,
  description,
  actions,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        'mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className='flex min-w-0 items-center gap-3'>
        {Icon && (
          <span className='flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
            <Icon className='size-5' />
          </span>
        )}
        <div className='min-w-0'>
          <h1 className='truncate text-2xl font-bold tracking-tight text-foreground'>{title}</h1>
          {description && <p className='mt-0.5 text-sm text-muted-foreground'>{description}</p>}
        </div>
      </div>
      {actions && <div className='flex flex-wrap items-center gap-2'>{actions}</div>}
    </header>
  );
}

export default PageHeader;
