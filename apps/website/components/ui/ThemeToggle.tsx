'use client';
import { Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '@/context/ThemeContext';
import { useI18n } from '@/context/I18nContext';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type Props = { className?: string };

export default function ThemeToggle({ className }: Props) {
  const { theme, toggle } = useTheme();
  const { t } = useI18n();
  const isDark = theme === 'dark';
  const label = t(`theme.${isDark ? 'lightMode' : 'darkMode'}`);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type='button'
          onClick={toggle}
          aria-label={label}
          className={cn(
            'relative inline-flex size-9 items-center justify-center overflow-hidden rounded-full',
            'text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
            'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            className,
          )}
        >
          <AnimatePresence mode='wait' initial={false}>
            <motion.span
              key={isDark ? 'sun' : 'moon'}
              initial={{ y: -14, opacity: 0, rotate: -45 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              exit={{ y: 14, opacity: 0, rotate: 45 }}
              transition={{ duration: 0.2 }}
              className='inline-flex'
            >
              {isDark ? <Sun className='size-[18px]' /> : <Moon className='size-[18px]' />}
            </motion.span>
          </AnimatePresence>
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
