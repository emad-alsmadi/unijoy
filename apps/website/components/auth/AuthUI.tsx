'use client';

import { forwardRef, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, type LucideIcon } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

/** Title block at the top of every auth form. */
export function AuthHeading({
  icon: Icon,
  title,
  subtitle,
  tone = 'brand',
}: {
  icon?: LucideIcon;
  title: string;
  subtitle?: string;
  tone?: 'brand' | 'success' | 'neutral';
}) {
  return (
    <div className='mb-8 text-center sm:text-start'>
      {Icon && (
        <span
          className={cn(
            'mb-5 inline-flex size-12 items-center justify-center rounded-2xl shadow-sm ring-1',
            tone === 'success' && 'bg-success/10 text-success ring-success/20',
            tone === 'brand' && 'bg-primary/10 text-primary ring-primary/15',
            tone === 'neutral' && 'bg-muted text-foreground ring-border',
          )}
        >
          <Icon className='size-6' />
        </span>
      )}
      <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>{title}</h1>
      {subtitle && <p className='mt-2 text-muted-foreground'>{subtitle}</p>}
    </div>
  );
}

/** Input with a leading icon. Use inside <FormControl>. */
export const IconInput = forwardRef<
  HTMLInputElement,
  React.ComponentProps<'input'> & { icon: LucideIcon }
>(function IconInput({ icon: Icon, className, ...props }, ref) {
  return (
    <div className='relative'>
      <Icon className='pointer-events-none absolute start-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground' />
      <Input ref={ref} className={cn(authInputCls, 'ps-11', className)} {...props} />
    </div>
  );
});

/** Password field with a show/hide toggle. Use inside <FormControl>. */
export const PasswordInput = forwardRef<
  HTMLInputElement,
  Omit<React.ComponentProps<'input'>, 'type'> & { icon?: LucideIcon }
>(function PasswordInput({ icon: Icon, className, ...props }, ref) {
  const [visible, setVisible] = useState(false);
  const { t } = useI18n();
  return (
    <div className='relative'>
      {Icon && (
        <Icon className='pointer-events-none absolute start-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground' />
      )}
      <Input
        ref={ref}
        type={visible ? 'text' : 'password'}
        className={cn(authInputCls, Icon && 'ps-11', 'pe-11', className)}
        {...props}
      />
      <button
        type='button'
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t('ui.auth.hidePassword', 'Hide password') : t('ui.auth.showPassword', 'Show password')}
        aria-pressed={visible}
        className='absolute end-1.5 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
      >
        {visible ? <EyeOff className='size-[18px]' /> : <Eye className='size-[18px]' />}
      </button>
    </div>
  );
});

/** Full-width primary button with an inline spinner while submitting. */
export function SubmitButton({
  loading,
  loadingText,
  children,
  className,
  ...props
}: React.ComponentProps<typeof Button> & { loading?: boolean; loadingText?: string }) {
  return (
    <Button
      type='submit'
      disabled={loading || props.disabled}
      className={cn(
        'h-11 w-full rounded-xl text-[15px] font-semibold shadow-md shadow-primary/20 transition-all active:scale-[0.99]',
        className,
      )}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className='animate-spin' />
          {loadingText ?? children}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

/** Inline error banner above a form. */
export function FormAlert({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div
      role='alert'
      className='mb-5 flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/[0.06] px-3.5 py-3 text-sm text-destructive'
    >
      <AlertCircle className='mt-0.5 size-4 shrink-0' />
      <span>{message}</span>
    </div>
  );
}

/** "──── text ────" divider. */
export function AuthDivider({ children }: { children: React.ReactNode }) {
  return (
    <div className='my-6 flex items-center gap-3 text-xs text-muted-foreground'>
      <span className='h-px flex-1 bg-border' />
      {children}
      <span className='h-px flex-1 bg-border' />
    </div>
  );
}

export const authInputCls =
  'h-11 rounded-xl bg-background px-3.5 text-[15px] shadow-xs transition-[border-color,box-shadow] placeholder:text-muted-foreground/70 focus-visible:border-primary/60 focus-visible:ring-primary/15';
