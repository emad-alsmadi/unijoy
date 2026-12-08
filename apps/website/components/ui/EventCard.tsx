'use client';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { EventCategory } from '@/types';
import {
  Calendar1,
  MapPin,
  Tag,
  User2,
  Edit3,
  Trash2,
  Download,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import { ReactNode, memo } from 'react';
import { ActionMenu } from './ActionMenu';
import { API_BASE_URL } from '@/lib/api/base';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';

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
  const src = encodeURI(`${API_BASE_URL}/${event?.image?.replace(/\\/g, '/')}`);
  const detailsHref = href || `/events/${event._id}`;
  const {userRole} = useAuth();
  const { t } = useI18n();
  const fmt = useFormat();

  return (
    <motion.article
      role='article'
      aria-labelledby={`event-${event._id}-title`}
      aria-label={ariaLabel || event.title}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -6, scale: 1.005 }}
      whileTap={{ scale: 0.995 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className={cn(
        'group relative overflow-hidden rounded-2xl bg-card/90 backdrop-blur-[1px] border border-primary/15 shadow-sm hover:shadow-xl transition-all',
        className
      )}
    >
      {/* Role-based Controls */}
      {(role === 'admin' || role === 'host' || onDownloadInvoice) && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className='absolute z-20 top-2 end-2'
        >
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
            <div className='flex items-center gap-1 sm:gap-2'>
              {(role === 'admin' || role === 'host') && (
                <>
                  <button
                    type='button'
                    onClick={onApprove}
                    aria-label={t('eventCard.approve', 'Approve')}
                    className='inline-flex items-center justify-center rounded-full bg-card/90 hover:bg-card text-green-700 dark:text-green-300 ring-1 ring-inset ring-green-200 dark:ring-green-500/30 shadow px-2.5 py-1'
                  >
                    <ShieldCheck className='h-4 w-4' />
                  </button>
                  <button
                    type='button'
                    onClick={onReject}
                    aria-label={t('eventCard.reject', 'Reject')}
                    className='inline-flex items-center justify-center rounded-full bg-card/90 hover:bg-card text-red-600 dark:text-red-400 ring-1 ring-inset ring-red-200 dark:ring-red-500/30 shadow px-2.5 py-1'
                  >
                    <Workflow className='h-4 w-4 rotate-180' />
                  </button>
                  <button
                    type='button'
                    onClick={onStatusChange}
                    aria-label={t('eventCard.changeStatus', 'Change status')}
                    className='inline-flex items-center justify-center rounded-full bg-card/90 hover:bg-card text-primary ring-1 ring-inset ring-primary/25 shadow px-2.5 py-1'
                  >
                    <Workflow className='h-4 w-4' />
                  </button>
                  <button
                    type='button'
                    onClick={onEdit}
                    aria-label={t('hostDashboard.edit', 'Edit')}
                    className='inline-flex items-center justify-center rounded-full bg-card/90 hover:bg-card text-primary ring-1 ring-inset ring-primary/25 shadow px-2.5 py-1'
                  >
                      <Edit3 className='h-4 w-4' />
                      <Link href={`/${userRole}/events/${event._id}/edit`}>
                      </Link>
                  </button>
                  <button
                    type='button'
                    onClick={onDelete}
                    aria-label={t('hostDashboard.delete', 'Delete')}
                    className='inline-flex items-center justify-center rounded-full bg-card/90 hover:bg-card text-red-600 dark:text-red-400 ring-1 ring-inset ring-red-200 dark:ring-red-500/30 shadow px-2.5 py-1'
                  >
                    <Trash2 className='h-4 w-4' />
                  </button>
                </>
              )}
              <button
                type='button'
                onClick={onDownloadInvoice}
                aria-label={t('eventCard.downloadInvoice', 'Download invoice')}
                className='inline-flex items-center justify-center rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow px-2.5 py-1'
              >
                <Download className='h-4 w-4' />
              </button>
            </div>
          )}
        </motion.div>
      )}
      {/* Image */}
      <div className='relative h-44 sm:h-52 w-full overflow-hidden'>
        <Image
          src={src}
          alt={event.title || t('eventCard.eventImage', 'Event image')}
          fill
          sizes='(max-width: 640px) 100vw, 33vw'
          className='object-cover transition-transform duration-500 group-hover:scale-105'
          priority={false}
        />
        <div className='absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent' />

        {/* Top badges */}
        <div className='absolute top-2 start-2 flex items-center gap-2'>
          {typeof event.price === 'number' ? (
            <span className='rounded-md bg-primary/90 px-2 py-0.5 text-xs font-semibold text-white shadow'>
              {event.price === 0 ? t('events.freeLabel', 'FREE') : `${event.price} UE`}
            </span>
          ) : null}
          {event.category?.name ? (
            <span className='inline-flex items-center gap-1 rounded-md bg-card/90 px-2 py-0.5 text-xs font-medium text-primary ring-1 ring-inset ring-primary/25'>
              <Tag className='h-3 w-3' /> {event.category.name}
            </span>
          ) : null}
          {event.status ? (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset shadow',
                event.status === 'approved' &&
                  'bg-green-600/90 text-white ring-green-300/60 dark:ring-green-500/30',
                event.status === 'pending' &&
                  'bg-amber-500/90 text-white ring-amber-300/60 dark:ring-amber-500/30',
                event.status === 'rejected' &&
                  'bg-red-600/90 text-white ring-red-300/60 dark:ring-red-500/30'
              )}
            >
              {t(
                `eventCard.status_${event.status}`,
                String(event.status).toUpperCase(),
              )}
            </span>
          ) : null}
        </div>
      </div>

      {/* Body */}
      <div className='p-4 sm:p-5 bg-gradient-to-b from-card/90 via-card to-primary/5'>
        <Link
          href={detailsHref}
          aria-label={t('eventCard.viewDetailsFor', 'View details for {title}', { title: event.title || '' })}
        >
          <h3
            id={`event-${event._id}-title`}
            className='text-base sm:text-lg font-semibold tracking-tight text-primary line-clamp-2 hover:underline underline-offset-4'
          >
            {event.title}
          </h3>
        </Link>
        <p className='mt-2 line-clamp-2 text-xs sm:text-sm text-muted-foreground'>
          {event.description}
        </p>

        <div className='mt-4 grid grid-cols-1 xs:grid-cols-2 gap-2 text-xs sm:text-sm text-foreground'>
          <div className='inline-flex items-center gap-2'>
            <Calendar1 className='h-4 w-4 text-primary' />
            <span>
              {event.date
                ? fmt.date(event.date)
                : `${fmt.date(event.startDate)} - ${fmt.date(event.endDate)}`}
            </span>
          </div>
          <div className='inline-flex items-center gap-2'>
            <MapPin className='h-4 w-4 text-primary' />
            <span className='truncate'>{event.location}</span>
          </div>
          {event.host ? (
            <div className='inline-flex items-center gap-2'>
              <User2 className='h-4 w-4 text-primary' />
              <span className='truncate'>{String(event.host)}</span>
            </div>
          ) : null}
        </div>

        <div className='mt-4 flex items-center justify-between'>
          <Link
            href={detailsHref}
            className='inline-flex items-center rounded-full bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-2 text-xs sm:text-sm font-medium text-white shadow hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-all'
          >
            {t('eventCard.viewDetails', 'View Details')}
          </Link>
          {footer}
        </div>
      </div>
    </motion.article>
  );
};

export default memo(EventCard);
