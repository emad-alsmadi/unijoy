import { cn } from '@/lib/utils';

/**
 * Placeholder block shown while content loads. A soft highlight sweeps across it
 * (the sweep stops when the OS asks for reduced motion — see globals.css).
 * Size it exactly like the content it stands in for, so nothing jumps on load.
 */
function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='skeleton'
      aria-hidden='true'
      className={cn(
        'relative isolate overflow-hidden rounded-md bg-muted',
        'after:absolute after:inset-0 after:-z-0 after:animate-shimmer',
        'after:bg-gradient-to-r after:from-transparent after:via-foreground/[0.06] after:to-transparent',
        'rtl:after:[animation-direction:reverse]',
        className,
      )}
      {...props}
    />
  );
}

/** Wraps a group of skeletons so screen readers announce a single "loading" state. */
function SkeletonGroup({
  label = 'Loading…',
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & { label?: string }) {
  return (
    <div
      role='status'
      aria-busy='true'
      aria-live='polite'
      className={className}
      {...props}
    >
      <span className='sr-only'>{label}</span>
      {children}
    </div>
  );
}

export { Skeleton, SkeletonGroup };
