'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDebounce } from 'use-debounce';
import { useQuery } from '@tanstack/react-query';
import { Command as CommandPrimitive } from 'cmdk';
import { CalendarDays, CornerDownLeft, Loader2, Search, type LucideIcon } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { eventsListOptions } from '@/features/events/queries';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';

export type QuickLink = { href: string; label: string; icon: LucideIcon; keywords?: string };

type Props = {
  /** Pages offered before (and alongside) the event results. */
  links: QuickLink[];
  /** Also search events through the public events API. */
  searchEvents?: boolean;
  /** Render the trigger as a wide "search…" field instead of an icon button. */
  wide?: boolean;
  /** Large search-field trigger for hero sections (implies wide). */
  hero?: boolean;
  /** Listen for Ctrl/⌘+K. Only one instance per page should, or several dialogs open at once. */
  hotkey?: boolean;
  className?: string;
};

function isMac() {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
}

export function SearchCommand({
  links,
  searchEvents = true,
  wide = false,
  hero = false,
  hotkey = true,
  className,
}: Props) {
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debounced] = useDebounce(query, 250);
  const [mac, setMac] = useState(false);

  useEffect(() => setMac(isMac()), []);

  // Ctrl/⌘ + K opens the palette from anywhere.
  useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hotkey]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const term = debounced.trim();
  // Same query definition as the public events list (shared cache), but only while the palette is open.
  const { data, isFetching } = useQuery({
    ...eventsListOptions('public', { page: 1, perPage: 6, search: term }),
    enabled: searchEvents && open && term.length >= 2,
    staleTime: 60_000,
  });
  const events = term.length >= 2 ? (data?.events ?? []) : [];

  const q = query.trim().toLowerCase();
  const pages = q
    ? links.filter((l) => `${l.label} ${l.keywords ?? ''} ${l.href}`.toLowerCase().includes(q))
    : links;

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const placeholder = searchEvents
    ? t('ui.searchPlaceholder', 'Search events and pages…')
    : t('ui.searchPagesPlaceholder', 'Search pages…');

  return (
    <>
      {hero ? (
        <button
          type='button'
          onClick={() => setOpen(true)}
          className={cn(
            'group flex h-14 w-full items-center gap-3 rounded-2xl border border-white/20 bg-white/95 ps-5 pe-2 text-start text-base text-muted-foreground shadow-xl shadow-black/10 backdrop-blur',
            'transition-[box-shadow,transform] hover:shadow-2xl dark:border-white/10 dark:bg-card/90',
            'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40',
            className,
          )}
        >
          <Search className='size-5 shrink-0 text-primary' />
          <span className='flex-1 truncate'>{placeholder}</span>
          <span className='inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors group-hover:bg-primary/90'>
            {t('ui.search', 'Search')}
          </span>
        </button>
      ) : wide ? (
        <button
          type='button'
          onClick={() => setOpen(true)}
          className={cn(
            'group inline-flex h-9 w-full max-w-72 items-center gap-2 rounded-full border border-border bg-muted/50 ps-3 pe-1.5 text-sm text-muted-foreground',
            'transition-colors hover:border-primary/30 hover:bg-muted',
            'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            className,
          )}
        >
          <Search className='size-4' />
          <span className='flex-1 truncate text-start'>{placeholder}</span>
          <kbd className='hidden rounded-md border border-border bg-background px-1.5 py-0.5 font-sans text-[10px] font-medium sm:inline'>
            {mac ? '⌘' : 'Ctrl'} K
          </kbd>
        </button>
      ) : (
        <button
          type='button'
          onClick={() => setOpen(true)}
          aria-label={t('ui.search', 'Search')}
          className={cn(
            'inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors',
            'hover:bg-accent hover:text-accent-foreground',
            'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            className,
          )}
        >
          <Search className='size-[18px]' />
        </button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className='top-[15%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl'
        >
          <DialogTitle className='sr-only'>{t('ui.search', 'Search')}</DialogTitle>
          <DialogDescription className='sr-only'>{placeholder}</DialogDescription>
          <CommandPrimitive shouldFilter={false} loop className='flex flex-col'>
            <div className='flex items-center gap-3 border-b border-border px-4'>
              {isFetching ? (
                <Loader2 className='size-5 shrink-0 animate-spin text-primary' />
              ) : (
                <Search className='size-5 shrink-0 text-muted-foreground' />
              )}
              <CommandPrimitive.Input
                value={query}
                onValueChange={setQuery}
                placeholder={placeholder}
                className='h-14 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground'
              />
              <kbd className='hidden rounded-md border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline'>
                Esc
              </kbd>
            </div>
            <CommandPrimitive.List className='max-h-[60vh] overflow-y-auto p-2 scrollbar-thin'>
              <CommandPrimitive.Empty className='py-10 text-center text-sm text-muted-foreground'>
                {isFetching ? t('ui.searching', 'Searching…') : t('ui.noResults', 'No results found')}
              </CommandPrimitive.Empty>

              {events.length > 0 && (
                <CommandPrimitive.Group
                  heading={t('ui.events', 'Events')}
                  className='[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground'
                >
                  {events.map((ev) => (
                    <CommandPrimitive.Item
                      key={ev._id}
                      value={`event-${ev._id}`}
                      onSelect={() => go(`/events/${ev._id}`)}
                      className={itemCls}
                    >
                      <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary'>
                        <CalendarDays className='size-4' />
                      </span>
                      <span className='min-w-0 flex-1'>
                        <span className='block truncate font-medium'>{ev.title}</span>
                        <span className='block truncate text-xs text-muted-foreground'>
                          {[ev.location, ev.startDate?.slice(0, 10)].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <CornerDownLeft className='size-4 text-muted-foreground opacity-0 group-data-[selected=true]:opacity-100' />
                    </CommandPrimitive.Item>
                  ))}
                </CommandPrimitive.Group>
              )}

              {pages.length > 0 && (
                <CommandPrimitive.Group
                  heading={t('ui.pages', 'Pages')}
                  className='[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground'
                >
                  {pages.map((l) => (
                    <CommandPrimitive.Item
                      key={l.href}
                      value={`page-${l.href}`}
                      onSelect={() => go(l.href)}
                      className={itemCls}
                    >
                      <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground'>
                        <l.icon className='size-4' />
                      </span>
                      <span className='flex-1 truncate'>{l.label}</span>
                      <CornerDownLeft className='size-4 text-muted-foreground opacity-0 group-data-[selected=true]:opacity-100' />
                    </CommandPrimitive.Item>
                  ))}
                </CommandPrimitive.Group>
              )}
            </CommandPrimitive.List>
          </CommandPrimitive>
        </DialogContent>
      </Dialog>
    </>
  );
}

const itemCls =
  'group flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm outline-none data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground';

export default SearchCommand;
