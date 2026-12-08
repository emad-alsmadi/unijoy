'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  ScanLine,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { ApiError } from '@/lib/api/base';
import { checkInTicket, fetchAttendance } from '@/lib/api/registrations';
import { extractTicketCode } from '@/lib/ticketCode';

// Camera code (and the jsQR fallback) is only downloaded when the host opens the camera.
const QrScanner = dynamic(() => import('@/components/events/QrScanner'), {
  ssr: false,
  loading: () => <div className='aspect-[4/3] w-full animate-pulse rounded-2xl bg-muted' />,
});

type Outcome =
  | { kind: 'ok'; name: string; email: string; at: string }
  | { kind: 'used'; message: string }
  | { kind: 'error'; message: string };

export default function CheckInPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { token } = useAuth();
  const { t, language } = useI18n();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [history, setHistory] = useState<(Outcome & { code: string })[]>([]);
  const Back = language === 'ar' ? ArrowRight : ArrowLeft;

  const attendanceKey = ['attendance', eventId, token];
  const { data: attendance } = useQuery({
    queryKey: attendanceKey,
    queryFn: () => fetchAttendance(eventId, token),
    enabled: Boolean(token && eventId),
  });

  const time = (value: string) =>
    new Intl.DateTimeFormat(language === 'ar' ? 'ar-u-nu-latn-ca-gregory' : 'en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(value));

  // Shared by manual entry and the camera. The ref blocks overlapping requests
  // (the camera can read a code again before React re-renders).
  const checkCode = async (value: string, source: 'manual' | 'camera') => {
    if (!value || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    let outcome: Outcome;
    try {
      const res = await checkInTicket(eventId, value, token);
      outcome = { kind: 'ok', name: res.attendee?.name, email: res.attendee?.email, at: res.checkedInAt };
      queryClient.setQueryData(attendanceKey, { registered: res.registered, checkedIn: res.checkedIn });
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      const message =
        status === 409
          ? t('checkIn.alreadyUsed', 'This ticket was already used.')
          : status === 410
            ? t('checkIn.cancelled', 'This ticket was cancelled.')
            : status === 404
              ? t('checkIn.notFound', 'No ticket with this code for this event.')
              : status === 422
                ? t('checkIn.badFormat', 'The code should look like ABCD-EFGH-JK23.')
                : (err as Error)?.message || t('events.unexpectedError', 'An unexpected error occurred.');
      outcome = status === 409 ? { kind: 'used', message } : { kind: 'error', message };
    }
    record(outcome, value);
    submittingRef.current = false;
    setSubmitting(false);
    if (source === 'manual') {
      setCode('');
      inputRef.current?.focus(); // ready for the next code / hardware scanner read
    }
  };

  const record = (outcome: Outcome, value: string) => {
    setHistory((prev) => [{ ...outcome, code: value.toUpperCase() }, ...prev].slice(0, 10));
    // Haptic feedback on phones: one short buzz = OK, three = problem.
    navigator.vibrate?.(outcome.kind === 'ok' ? 120 : [80, 60, 80, 60, 80]);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    checkCode(code.trim(), 'manual');
  };

  const onScan = (text: string) => {
    const ticketCode = extractTicketCode(text);
    if (!ticketCode) {
      record({ kind: 'error', message: t('checkIn.notATicket', 'This QR code is not a UniJoy ticket.') }, text.slice(0, 24));
      return;
    }
    checkCode(ticketCode, 'camera');
  };

  const latest = history[0];

  return (
    <main className='min-h-screen bg-muted/60 py-8'>
      <div className='mx-auto max-w-2xl px-4'>
        <Link
          href={`/host/events/${eventId}`}
          className='mb-4 inline-flex items-center gap-1 text-sm text-primary hover:underline'
        >
          <Back className='h-4 w-4' aria-hidden />
          {t('checkIn.back', 'Back to event')}
        </Link>

        <h1 className='text-2xl font-bold text-primary'>{t('checkIn.title', 'Check-in at the door')}</h1>
        <p className='mt-1 text-muted-foreground'>
          {t('checkIn.help', 'Scan the QR code with a scanner, or type the ticket code, then press Enter.')}
        </p>

        {attendance && (
          <p className='mt-4 text-lg font-semibold tabular-nums text-primary' aria-live='polite'>
            {t('checkIn.progress', '{checkedIn} of {registered} checked in', {
              checkedIn: attendance.checkedIn,
              registered: attendance.registered,
            })}
          </p>
        )}

        <div className='mt-6'>
          <Button
            type='button'
            variant={cameraOn ? 'outline' : 'default'}
            onClick={() => setCameraOn((on) => !on)}
            aria-pressed={cameraOn}
            className={cameraOn ? 'h-12 w-full' : 'h-12 w-full bg-primary text-primary-foreground hover:bg-primary/90'}
          >
            {cameraOn ? <CameraOff className='h-5 w-5' aria-hidden /> : <Camera className='h-5 w-5' aria-hidden />}
            {cameraOn ? t('checkIn.cameraStop', 'Stop camera') : t('checkIn.cameraStart', 'Scan with phone camera')}
          </Button>
          {cameraOn && (
            <div className='mt-4'>
              <QrScanner onDetect={onScan} paused={submitting} />
            </div>
          )}
        </div>

        <form onSubmit={submit} className='mt-6 flex gap-3'>
          <label htmlFor='ticket-code' className='sr-only'>
            {t('registration.ticketCode', 'Ticket code')}
          </label>
          <Input
            id='ticket-code'
            ref={inputRef}
            autoFocus
            autoComplete='off'
            spellCheck={false}
            dir='ltr'
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder='ABCD-EFGH-JK23'
            className='h-12 font-mono text-lg tracking-widest uppercase'
          />
          <Button type='submit' disabled={submitting || !code.trim()} className='h-12 bg-primary text-primary-foreground hover:bg-primary/90'>
            <ScanLine className='h-5 w-5' aria-hidden />
            {t('checkIn.submit', 'Check in')}
          </Button>
        </form>

        <div aria-live='assertive' className='mt-6'>
          {latest && latest.kind === 'ok' && (
            <div className='flex items-start gap-3 rounded-2xl border border-green-200 dark:border-green-500/30 bg-green-50 dark:bg-green-500/15 p-5 text-green-800 dark:text-green-300'>
              <CheckCircle2 className='mt-0.5 h-7 w-7 shrink-0' aria-hidden />
              <div>
                <p className='text-lg font-semibold'>{t('checkIn.welcome', 'Welcome, {name}!', { name: latest.name })}</p>
                <p className='text-sm' dir='ltr'>{latest.email}</p>
              </div>
            </div>
          )}
          {latest && latest.kind === 'used' && (
            <div className='flex items-start gap-3 rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 p-5 text-amber-800 dark:text-amber-300'>
              <AlertTriangle className='mt-0.5 h-7 w-7 shrink-0' aria-hidden />
              <p className='text-lg font-semibold'>{latest.message}</p>
            </div>
          )}
          {latest && latest.kind === 'error' && (
            <div className='flex items-start gap-3 rounded-2xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/15 p-5 text-red-800 dark:text-red-300'>
              <XCircle className='mt-0.5 h-7 w-7 shrink-0' aria-hidden />
              <p className='text-lg font-semibold'>{latest.message}</p>
            </div>
          )}
        </div>

        {history.length > 1 && (
          <section className='mt-8'>
            <h2 className='mb-2 text-sm font-semibold text-foreground'>{t('checkIn.recent', 'Recent scans')}</h2>
            <ul className='divide-y divide-border rounded-2xl border border-border bg-card'>
              {history.slice(1).map((h, i) => (
                <li key={i} className='flex items-center justify-between gap-3 px-4 py-2 text-sm'>
                  <span className='font-mono' dir='ltr'>{h.code}</span>
                  <span className={h.kind === 'ok' ? 'text-green-700 dark:text-green-300' : h.kind === 'used' ? 'text-amber-700 dark:text-amber-300' : 'text-red-700 dark:text-red-300'}>
                    {h.kind === 'ok' ? `${h.name} · ${time(h.at)}` : h.message}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
