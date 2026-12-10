import { cn } from '@/lib/utils';

/** Eyebrow + title + optional description, used to open each home / marketing section. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'center',
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'center' | 'start';
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mb-10 flex flex-col gap-4 sm:mb-12',
        align === 'center' ? 'items-center text-center' : 'sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className={align === 'center' ? 'max-w-2xl' : 'max-w-2xl'}>
        {eyebrow && (
          <span className='inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary'>
            {eyebrow}
          </span>
        )}
        <h2 className='mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>{title}</h2>
        {description && <p className='mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg'>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export default SectionHeading;
