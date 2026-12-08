'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, Clock, Hourglass, Loader2, Ticket, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import UnregisterConfirmationDialog from '@/components/dialog/UnregisterConfirmationDialog';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useToast } from '@/hooks/use-toast';
import {
  fetchMyEventStatus,
  joinWaitlist,
  leaveWaitlist,
  registerForEvent,
  unregisterFromEvent,
} from '@/lib/api/registrations';
import { EventCategory } from '@/types';

/**
 * The user's side of an event page: book a seat, show the ticket (QR + code),
 * cancel, or join / leave the waitlist when the event is full.
 * All state comes from GET /users/me/events/:id/status (never from localStorage).
 */
export default function RegistrationPanel({ event }: { event: EventCategory }) {
  const { token } = useAuth();
  const { t, language } = useI18n();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const eventId = String(event._id);
  const queryKey = ['event-status', eventId, token];

  const { data: status, isLoading, isError, refetch } = useQuery({
    queryKey,
    queryFn: () => fetchMyEventStatus(eventId, token),
    enabled: Boolean(token),
  });

  const fail = (err: unknown) =>
    toast({
      title: t('events.errorTitle', 'Error'),
      description: (err as Error)?.message || t('events.unexpectedError', 'An unexpected error occurred.'),
      variant: 'destructive',
    });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['event-status', eventId] });

  const book = useMutation({
    mutationFn: () => registerForEvent(eventId, token),
    onSuccess: (data) => {
      if (data?.url) {
        window.location.href = data.url; // paid: continue on Stripe Checkout
        return;
      }
      toast({
        title: t('registration.bookedTitle', 'You are registered'),
        description: t('registration.bookedDesc', 'Your ticket is ready below and was emailed to you.'),
        className: 'bg-green-600 text-white border-0',
      });
      refresh();
    },
    onError: (err) => {
      fail(err);
      refresh(); // e.g. the last seat was just taken: show the waitlist option
    },
  });

  const cancel = useMutation({
    mutationFn: () => unregisterFromEvent(eventId, token),
    onSuccess: (data) => {
      setConfirmCancel(false);
      toast({
        title: t('registration.cancelledTitle', 'Registration cancelled'),
        description: data?.message,
        className: 'bg-green-600 text-white border-0',
      });
      refresh();
    },
    onError: fail,
  });

  const join = useMutation({
    mutationFn: () => joinWaitlist(eventId, token),
    onSuccess: (data) => {
      toast({
        title: t('registration.waitlistJoinedTitle', 'You joined the waitlist'),
        description: t('registration.waitlistPosition', 'Your position: {position}', {
          position: data.waitlist.position ?? '—',
        }),
        className: 'bg-green-600 text-white border-0',
      });
      refresh();
    },
    onError: fail,
  });

  const leave = useMutation({
    mutationFn: () => leaveWaitlist(eventId, token),
    onSuccess: refresh,
    onError: fail,
  });

  const started = new Date(event.startDate) <= new Date();
  const isPaid = Boolean(event.price && Number(event.price) > 0);
  const busy = book.isPending || cancel.isPending || join.isPending || leave.isPending;
  const formatDateTime = (value: string) =>
    // Same locale as hooks/useFormat: Arabic month names, Western digits.
    new Intl.DateTimeFormat(language === 'ar' ? 'ar-u-nu-latn-ca-gregory' : 'en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(
      new Date(value),
    );

  return (
    <section
      aria-labelledby='registration-heading'
      className='bg-card rounded-2xl border border-primary/15 shadow-sm p-6 md:p-8'
    >
      <h2 id='registration-heading' className='text-xl font-semibold text-primary'>
        {t('registration.title', 'Your registration')}
      </h2>

      {isLoading && (
        <div className='mt-6 flex items-center gap-2 text-muted-foreground' aria-busy='true'>
          <Loader2 className='h-5 w-5 animate-spin' aria-hidden />
          {t('registration.loading', 'Loading…')}
        </div>
      )}

      {isError && (
        <div className='mt-6 text-red-700 dark:text-red-300'>
          {t('registration.loadError', 'Could not load your registration.')}{' '}
          <button type='button' className='underline' onClick={() => refetch()}>
            {t('adminDashboard.retry', 'Try again')}
          </button>
        </div>
      )}

      {status?.registered && status.ticket && (
        <div className='mt-6 flex flex-col gap-6 sm:flex-row sm:items-center'>
          <div className='mx-auto rounded-xl border border-primary/15 bg-card p-3 shadow-sm sm:mx-0'>
            <QRCodeSVG
              value={status.ticket.code}
              size={168}
              level='M'
              marginSize={2}
              title={t('registration.qrTitle', 'Ticket QR code')}
            />
          </div>
          <div className='min-w-0 flex-1'>
            <p className='flex items-center gap-2 text-sm text-muted-foreground'>
              <Ticket className='h-4 w-4 text-primary' aria-hidden />
              {t('registration.ticketCode', 'Ticket code')}
            </p>
            <p className='mt-1 font-mono text-2xl font-bold tracking-widest text-primary' dir='ltr'>
              {status.ticket.code}
            </p>
            {status.ticket.status === 'checked_in' ? (
              <p className='mt-3 inline-flex items-center gap-2 rounded-full bg-green-50 dark:bg-green-500/15 px-3 py-1 text-sm text-green-700 dark:text-green-300'>
                <CheckCircle2 className='h-4 w-4' aria-hidden />
                {t('registration.checkedIn', 'Checked in {time}', {
                  time: status.ticket.checkedInAt ? formatDateTime(status.ticket.checkedInAt) : '',
                })}
              </p>
            ) : (
              <p className='mt-3 text-sm text-muted-foreground'>
                {t('registration.showAtDoor', 'Show this QR code (or the code) at the entrance.')}
              </p>
            )}
            {!started && status.ticket.status !== 'checked_in' && (
              <Button
                variant='outline'
                className='mt-4 border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/15'
                disabled={busy}
                onClick={() => setConfirmCancel(true)}
              >
                {t('registration.cancel', 'Cancel registration')}
              </Button>
            )}
            {isPaid && (
              <Link
                href={`/user/events/${eventId}/invoice`}
                className='mt-4 ms-3 inline-flex items-center text-sm font-medium text-primary hover:underline'
              >
                {t('invoice.view', 'View invoice')}
              </Link>
            )}
          </div>
        </div>
      )}

      {status && !status.registered && (
        <div className='mt-6'>
          {started ? (
            <p className='text-muted-foreground'>{t('registration.closed', 'Registration is closed: the event has started.')}</p>
          ) : status.seatsLeft > 0 ? (
            <div className='flex flex-wrap items-center justify-between gap-4'>
              <p className='flex items-center gap-2 text-sm text-muted-foreground'>
                <Users className='h-4 w-4 text-primary' aria-hidden />
                {t('registration.seatsLeft', '{count} seats left', { count: status.seatsLeft })}
              </p>
              <Button
                onClick={() => book.mutate()}
                disabled={busy}
                className='bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow hover:brightness-110'
              >
                {book.isPending
                  ? t('eventDetails.booking', 'Booking...')
                  : isPaid
                    ? t('registration.payAndBook', 'Pay & book your spot')
                    : t('eventDetails.bookSpot', 'Book your spot')}
              </Button>
            </div>
          ) : status.waitlist ? (
            <div className='flex flex-wrap items-center justify-between gap-4'>
              <p className='flex items-center gap-2 text-foreground'>
                <Hourglass className='h-4 w-4 text-amber-600 dark:text-amber-400' aria-hidden />
                {status.waitlist.status === 'notified'
                  ? t('registration.waitlistNotified', 'A seat opened up and we emailed you: book it before someone else does.')
                  : t('registration.waitlistPosition', 'Your position: {position}', {
                      position: status.waitlist.position ?? '—',
                    })}
              </p>
              <Button variant='outline' disabled={busy} onClick={() => leave.mutate()}>
                {t('registration.leaveWaitlist', 'Leave waitlist')}
              </Button>
            </div>
          ) : (
            <div className='flex flex-wrap items-center justify-between gap-4'>
              <p className='flex items-center gap-2 text-foreground'>
                <Clock className='h-4 w-4 text-amber-600 dark:text-amber-400' aria-hidden />
                {isPaid
                  ? t('registration.fullPaid', 'Fully booked. Join the waitlist and we will email you if a seat opens.')
                  : t('registration.fullFree', 'Fully booked. Join the waitlist: if a seat opens you get it automatically.')}
              </p>
              <Button
                disabled={busy}
                onClick={() => join.mutate()}
                className='bg-amber-500 text-white hover:bg-amber-600'
              >
                {t('registration.joinWaitlist', 'Join waitlist')}
              </Button>
            </div>
          )}
        </div>
      )}

      <UnregisterConfirmationDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        onConfirm={() => cancel.mutate()}
        event={event}
        title={t('registration.cancelConfirmTitle', 'Cancel your registration?')}
        description={
          isPaid
            ? t('registration.cancelConfirmPaid', 'Your seat will be released and your payment refunded.')
            : t('registration.cancelConfirmFree', 'Your seat will be released to the next person.')
        }
        confirmLabel={t('registration.cancel', 'Cancel registration')}
        cancelLabel={t('registration.keep', 'Keep my seat')}
      />
    </section>
  );
}
