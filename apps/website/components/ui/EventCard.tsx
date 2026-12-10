'use client';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { ReactNode, memo } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Edit3,
  MapPin,
  RefreshCw,
  Tag,
  Trash2,
  User2,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { EventCategory } from '@/types';
import { ActionMenu } from './ActionMenu';
import { apiAssetUrl } from '@/lib/assets';
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type EventCardProps = {
  event: EventCategory;
  href?: string;
  footer?: ReactNode;
  className?: string;
  'aria-label'?: string;
  // role-based actions
  role?: 'admin' | 'host' | 'user';
  actionsMode?: 'buttons' | 'menu';
  onEdit?: () => void;
  onDelete?: () => void;
  onStatusChange?: () => void;
  onDownloadInvoice?: () => void;
  onApprove?: () => void;
  onReject?: () => void;
};

const STATUS_TONE: Record<string, string> = {
  approved: 'bg-success text-success-foreground',
  pending: 'bg-warning text-warning-foreground',
  rejected: 'bg-destructive text-white',
  upcoming: 'bg-info text-info-foreground',
  past: 'bg-muted text-muted-foreground',
};

/** Small round icon button with a tooltip, used over the card image. */
function IconAction({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick?: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type='button'
          onClick={onClick}
          aria-label={label}
          className={cn(
            'inline-flex size-8 items-center justify-center rounded-full bg-card/95 shadow-sm ring-1 ring-border backdrop-blur transition-colors hover:bg-card',
            'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            className,
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

const EventCard = ({
  event,
  href,
  footer,
  className,
  'aria-label': ariaLabel,
  role,
  actionsMode = 'buttons',
  onEdit,
  onDelete,
  onStatusChange,
  onDownloadInvoice,
  onApprove,
  onReject,
}: EventCardProps) => {
  const src = apiAssetUrl(event?.image);
  const detailsHref = href || `/events/${event._id}`;
  const { t } = useI18n();
  const fmt = useFormat();

  const when = event.date || event.startDate;
  const whenDate = when ? new Date(when) : null;
  const validDate = whenDate && !Number.isNaN(whenDate.getTime()) ? whenDate : null;
  // `host` is either an id (not useful to show) or a populated object with a name.
  const hostName = typeof event.host === 'object' && event.host ? event.host.name : undefined;
  const isManager = role === 'admin' || role === 'host';
  const showActions = isManager || Boolean(onDownloadInvoice);
  const priceLabel =
    typeof event.price === 'number'
      ? event.price === 0
        ? t('events.freeLabel', 'FREE')
        : `${event.price} UE`
      : null;

  return (
    <motion.article
      aria-labelledby={`event-${event._id}-title`}
      aria-label={ariaLabel || event.title}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs',
        'transition-[box-shadow,transform,border-color] duration-300 hover:-translate-y-1 hover:border-primary/25 hover:shadow-lg',
        className,
      )}
    >
      {/* Image */}
      <div className='relative aspect-[16/10] w-full overflow-hidden bg-muted'>
        <Image
          src={src}
          alt={event.title || t('eventCard.eventImage', 'Event image')}
          fill
          sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
          className='object-cover transition-transform duration-700 group-hover:scale-105'
        />
        <div className='absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent' />

        {/* Date block */}
        {validDate && (
          <div className='absolute start-3 top-3 flex w-14 flex-col items-center overflow-hidden rounded-xl bg-card/95 text-center shadow-sm ring-1 ring-black/5 backdrop-blur'>
            <span className='w-full bg-primary py-0.5 text-[10px] font-semibold tracking-wide text-primary-foreground uppercase'>
              {fmt.month(validDate)}
            </span>
            <span className='py-1 text-xl leading-none font-bold text-foreground'>{validDate.getDate()}</span>
          </div>
        )}

        {/* Actions */}
        {showActions && (
          <div className='absolute end-3 top-3 z-10'>
            {actionsMode === 'menu' ? (
              <ActionMenu
                role={role || 'user'}
                onApprove={onApprove}
                onReject={onReject}
                onStatusChange={onStatusChange}
                onEdit={onEdit}
                onDelete={onDelete}
                onDownloadInvoice={onDownloadInvoice}
              />
            ) : (
              <div className='flex items-center gap-1.5'>
                {isManager && onApprove && (
                  <IconAction label={t('eventCard.approve', 'Approve')} onClick={onApprove} className='text-success'>
                    <CheckCircle2 className='size-4' />
                  </IconAction>
                )}
                {isManager && onReject && (
                  <IconAction label={t('eventCard.reject', 'Reject')} onClick={onReject} className='text-destructive'>
                    <XCircle className='size-4' />
                  </IconAction>
                )}
                {isManager && onStatusChange && (
                  <IconAction label={t('eventCard.changeStatus', 'Change status')} onClick={onStatusChange} className='text-primary'>
                    <RefreshCw className='size-4' />
                  </IconAction>
                )}
                {isManager && onEdit && (
                  <IconAction label={t('hostDashboard.edit', 'Edit')} onClick={onEdit} className='text-primary'>
                    <Edit3 className='size-4' />
                  </IconAction>
                )}
                {isManager && onDelete && (
                  <IconAction label={t('hostDashboard.delete', 'Delete')} onClick={onDelete} className='text-destructive'>
                    <Trash2 className='size-4' />
                  </IconAction>
                )}
                {onDownloadInvoice && (
                  <IconAction
                    label={t('eventCard.downloadInvoice', 'Download invoice')}
                    onClick={onDownloadInvoice}
                    className='bg-primary text-primary-foreground ring-primary hover:bg-primary/90'
                  >
                    <Download className='size-4' />
                  </IconAction>
                )}
              </div>
            )}
          </div>
        )}

        {/* Bottom badges over the image */}
        <div className='absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-1.5'>
          {priceLabel && (
            <span className='rounded-full bg-card/95 px-2.5 py-0.5 text-xs font-bold text-primary shadow-sm backdrop-blur'>
              {priceLabel}
            </span>
          )}
          {event.status && (
            <span
              className={cn(
                'rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm',
                STATUS_TONE[event.status] ?? 'bg-muted text-muted-foreground',
              )}
            >
              {t(`eventCard.status_${event.status}`, String(event.status))}
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className='flex flex-1 flex-col p-5'>
        {event.category?.name && (
          <span className='mb-2 inline-flex items-center gap-1 text-xs font-semibold text-primary'>
            <Tag className='size-3.5' />
            {event.category.name}
          </span>
        )}
        <Link
          href={detailsHref}
          className='rounded-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
          aria-label={t('eventCard.viewDetailsFor', 'View details for {title}', { title: event.title || '' })}
        >
          <h3
            dir='auto'
            id={`event-${event._id}-title`}
            className='line-clamp-2 text-lg leading-snug font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary'
          >
            {event.title}
          </h3>
        </Link>
        {event.description && (
          <p dir='auto' className='mt-2 line-clamp-2 text-start text-sm leading-relaxed text-muted-foreground'>
            {event.description}
          </p>
        )}

        <ul className='mt-4 space-y-1.5 text-sm text-muted-foreground'>
          <li className='flex items-center gap-2'>
            <MapPin className='size-4 shrink-0 text-primary/80' />
            <span className='truncate'>{event.location}</span>
          </li>
          {!event.date && event.startDate && event.endDate && (
            <li className='truncate ps-6 text-xs'>
              {fmt.date(event.startDate)} – {fmt.date(event.endDate)}
            </li>
          )}
          {hostName && (
            <li className='flex items-center gap-2'>
              <User2 className='size-4 shrink-0 text-primary/80' />
              <span className='truncate'>{hostName}</span>
            </li>
          )}
        </ul>

        <div className='mt-auto flex items-center justify-between gap-3 pt-5'>
          <Link
            href={detailsHref}
            className='inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
          >
            {t('eventCard.viewDetails', 'View Details')}
            <ArrowLeft className='size-4 transition-transform group-hover:-translate-x-0.5 ltr:rotate-180 ltr:group-hover:translate-x-0.5' />
          </Link>
          {footer}
        </div>
      </div>
    </motion.article>
  );
};

export default memo(EventCard);
