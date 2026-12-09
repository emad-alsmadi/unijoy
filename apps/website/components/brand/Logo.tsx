import Image from 'next/image';
import Link from 'next/link';
import logo from '@/public/images/logo.jpg';
import { cn } from '@/lib/utils';

type Props = {
  href?: string;
  className?: string;
  /** Show the "UniJoy" wordmark next to the badge. */
  withText?: boolean;
  /** Use light text (for dark / gradient backgrounds). */
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  priority?: boolean;
};

const SIZES = { sm: 32, md: 40, lg: 52 } as const;

export function Logo({
  href = '/',
  className,
  withText = true,
  inverted = false,
  size = 'md',
  priority = false,
}: Props) {
  const px = SIZES[size];
  return (
    <Link
      href={href}
      aria-label='UniJoy'
      className={cn(
        'group inline-flex shrink-0 items-center gap-2.5 rounded-lg',
        'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        className,
      )}
    >
      <span
        className='relative overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5 transition-transform duration-300 group-hover:scale-105'
        style={{ width: px, height: px }}
      >
        <Image
          src={logo}
          alt=''
          width={px}
          height={px}
          priority={priority}
          className='size-full object-contain p-0.5'
        />
      </span>
      {withText && (
        <span
          dir='ltr'
          className={cn(
            'font-bold tracking-tight',
            size === 'lg' ? 'text-2xl' : size === 'md' ? 'text-xl' : 'text-lg',
            inverted ? 'text-white' : 'text-brand-gradient',
          )}
        >
          UniJoy
        </span>
      )}
    </Link>
  );
}

export default Logo;
