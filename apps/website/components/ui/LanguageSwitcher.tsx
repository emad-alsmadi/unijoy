'use client';

import { Check, Languages } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const LANGS = [
  { code: 'ar', native: 'العربية', short: 'ع' },
  { code: 'en', native: 'English', short: 'EN' },
] as const;

type Props = {
  className?: string;
  /** "icon" = compact round button (headers), "full" = button with the language name. */
  variant?: 'icon' | 'full';
};

export const LanguageSwitcher = ({ className, variant = 'icon' }: Props) => {
  const { language, setLanguage, t } = useI18n();
  const current = LANGS.find((l) => l.code === language) ?? LANGS[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type='button'
          aria-label={t('ui.language', 'Language')}
          className={cn(
            'inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-sm font-medium',
            'text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
            'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            variant === 'icon' ? 'min-w-9 px-2' : 'px-3',
            className,
          )}
        >
          <Languages className='size-[18px]' />
          <span className={variant === 'icon' ? 'text-xs font-semibold' : ''}>
            {variant === 'icon' ? current.short : current.native}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-40'>
        {LANGS.map((l) => (
          <DropdownMenuItem
            key={l.code}
            onSelect={() => setLanguage(l.code)}
            dir={l.code === 'ar' ? 'rtl' : 'ltr'}
            className='justify-between gap-3'
          >
            <span lang={l.code}>{l.native}</span>
            {language === l.code && <Check className='size-4 text-primary' />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
