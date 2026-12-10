'use client';

import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type StatusTone = 'brand' | 'success' | 'warning' | 'destructive' | 'neutral';

const TONES: Record<StatusTone, { badge: string; ring: string; glow: string }> = {
  brand: { badge: 'bg-primary/10 text-primary', ring: 'border-primary/15', glow: 'bg-primary/15' },
  success: { badge: 'bg-success/10 text-success', ring: 'border-success/20', glow: 'bg-success/15' },
  warning: { badge: 'bg-warning/15 text-warning-foreground dark:text-warning', ring: 'border-warning/25', glow: 'bg-warning/20' },
  destructive: { badge: 'bg-destructive/10 text-destructive', ring: 'border-destructive/20', glow: 'bg-destructive/15' },
  neutral: { badge: 'bg-muted text-muted-foreground', ring: 'border-border', glow: 'bg-muted' },
};

type Props = {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode;
  tone?: StatusTone;
  /** Large faint code behind the icon, e.g. "404". */
  code?: string;
  /** Buttons / links under the text. */
  actions?: React.ReactNode;
  /** Extra content under the actions (e.g. a hint). */
  children?: React.ReactNode;
  /** Spin the icon (for "confirming…" states). */
  busy?: boolean;
  /** "page" fills the viewport area, "inline" fits inside a card or section. */
  variant?: 'page' | 'inline';
  className?: string;
};

/**
 * Centered illustration + message + actions, used for 404, unauthorized,
 * pending approval, payment results and empty / error states.
 */
export function StatusScreen({
  icon: Icon,
  title,
  description,
  tone = 'brand',
  code,
  actions,
  children,
  busy = false,
  variant = 'page',
  className,
}: Props) {
  const c = TONES[tone];
  return (
    <section
      className={cn(
        'relative flex flex-col items-center justify-center overflow-hidden px-4 text-center',
        variant === 'page' ? 'min-h-[70dvh] py-16' : 'py-12',
        className,
      )}
    >
      {code && (
        <span
          aria-hidden
          className='pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[60%] text-[9rem] leading-none font-black tracking-tighter text-foreground/[0.04] select-none sm:text-[13rem]'
        >
          {code}
        </span>
      )}

      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 20 }}
        className='relative mb-8 flex size-28 items-center justify-center'
      >
        <span aria-hidden className={cn('absolute inset-0 rounded-full blur-2xl', c.glow)} />
        <span aria-hidden className={cn('absolute inset-0 rounded-full border', c.ring)} />
        <span aria-hidden className={cn('absolute inset-3 rounded-full border', c.ring)} />
        <span className={cn('relative flex size-16 items-center justify-center rounded-2xl shadow-sm', c.badge)}>
          <Icon className={cn('size-8', busy && 'animate-spin')} />
        </span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.4 }}
        className='relative max-w-md'
      >
        <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>{title}</h1>
        {description && (
          <p className='mt-3 text-base leading-relaxed text-muted-foreground'>{description}</p>
        )}
        {actions && <div className='mt-8 flex flex-wrap items-center justify-center gap-3'>{actions}</div>}
        {children}
      </motion.div>
    </section>
  );
}

export default StatusScreen;
