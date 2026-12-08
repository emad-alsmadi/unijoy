'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Loader2, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { fetchMyInvoice } from '@/lib/api/invoices';

/**
 * Printable invoice. The browser renders Arabic and RTL correctly and its
 * "Print -> Save as PDF" produces the PDF file, so no PDF fonts are needed.
 * Print rules below show only the invoice (site header, footer and buttons are hidden).
 */
const PRINT_CSS = `
@media print {
  @page { size: A4; margin: 16mm; }
  body * { visibility: hidden !important; }
  #invoice-print, #invoice-print * { visibility: visible !important; }
  #invoice-print { position: absolute; inset: 0; margin: 0; box-shadow: none !important; border: none !important; }
  .no-print { display: none !important; }
}`;

export default function InvoicePage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { token } = useAuth();
  const { t, language } = useI18n();
  const locale = language === 'ar' ? 'ar' : 'en';
  const Back = language === 'ar' ? ArrowRight : ArrowLeft;

  const { data: invoice, isLoading, isError, error } = useQuery({
    queryKey: ['invoice', eventId, token],
    queryFn: () => fetchMyInvoice(eventId, token),
    enabled: Boolean(token && eventId),
    retry: false,
  });

  const money = (amount: string, currency: string) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency }).format(Number(amount));
  const date = (value: string, withTime = false) =>
    new Intl.DateTimeFormat(locale, withTime ? { dateStyle: 'long', timeStyle: 'short' } : { dateStyle: 'long' }).format(
      new Date(value),
    );

  return (
    <main className='min-h-screen bg-gray-50 py-8'>
      <style>{PRINT_CSS}</style>
      <div className='mx-auto max-w-3xl px-4'>
        <div className='no-print mb-4 flex flex-wrap items-center justify-between gap-3'>
          <Link
            href={`/user/events/${eventId}`}
            className='inline-flex items-center gap-1 text-sm text-purple-700 hover:underline'
          >
            <Back className='h-4 w-4' aria-hidden />
            {t('invoice.back', 'Back to event')}
          </Link>
          {invoice && (
            <Button onClick={() => window.print()} className='bg-purple-600 text-white hover:bg-purple-700'>
              <Printer className='h-4 w-4' aria-hidden />
              {t('invoice.print', 'Print / Save as PDF')}
            </Button>
          )}
        </div>

        {isLoading && (
          <div className='flex items-center gap-2 text-gray-500' aria-busy='true'>
            <Loader2 className='h-5 w-5 animate-spin' aria-hidden />
            {t('registration.loading', 'Loading…')}
          </div>
        )}

        {isError && (
          <div role='alert' className='rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800'>
            {(error as Error)?.message || t('invoice.loadError', 'Could not load the invoice.')}
          </div>
        )}

        {invoice && (
          <article
            id='invoice-print'
            className='rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10'
            aria-labelledby='invoice-title'
          >
            <header className='flex flex-wrap items-start justify-between gap-6 border-b border-gray-100 pb-6'>
              <div>
                <p className='text-2xl font-extrabold text-purple-900'>{invoice.seller.name}</p>
                {invoice.seller.email && (
                  <p className='text-sm text-gray-500' dir='ltr'>
                    {invoice.seller.email}
                  </p>
                )}
              </div>
              <div className='text-end'>
                <h1 id='invoice-title' className='text-xl font-bold text-gray-900'>
                  {t('invoice.title', 'Invoice')}
                </h1>
                <p className='mt-1 font-mono text-sm text-gray-700' dir='ltr'>
                  {invoice.invoiceNumber}
                </p>
                <p className='text-sm text-gray-500'>{date(invoice.issuedAt)}</p>
                <p
                  className={`mt-2 inline-block rounded-full px-3 py-0.5 text-xs font-semibold ${
                    invoice.status === 'refunded' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'
                  }`}
                >
                  {invoice.status === 'refunded' ? t('invoice.refunded', 'Refunded') : t('invoice.paid', 'Paid')}
                </p>
              </div>
            </header>

            <section className='grid gap-6 border-b border-gray-100 py-6 sm:grid-cols-2'>
              <div>
                <h2 className='text-xs font-semibold uppercase tracking-wide text-gray-500'>
                  {t('invoice.billedTo', 'Billed to')}
                </h2>
                <p className='mt-1 font-medium text-gray-900'>{invoice.customer.name}</p>
                <p className='text-sm text-gray-600' dir='ltr'>
                  {invoice.customer.email}
                </p>
              </div>
              <div>
                <h2 className='text-xs font-semibold uppercase tracking-wide text-gray-500'>
                  {t('invoice.event', 'Event')}
                </h2>
                <p className='mt-1 font-medium text-gray-900'>{invoice.event.title}</p>
                <p className='text-sm text-gray-600'>{date(invoice.event.startDate, true)}</p>
                {invoice.event.location && <p className='text-sm text-gray-600'>{invoice.event.location}</p>}
                {invoice.event.host && (
                  <p className='text-sm text-gray-600'>
                    {t('invoice.organizer', 'Organizer: {name}', { name: invoice.event.host })}
                  </p>
                )}
              </div>
            </section>

            <table className='mt-6 w-full text-sm'>
              <thead>
                <tr className='border-b border-gray-200 text-gray-500'>
                  <th scope='col' className='py-2 text-start font-medium'>
                    {t('invoice.description', 'Description')}
                  </th>
                  <th scope='col' className='py-2 text-center font-medium'>
                    {t('invoice.quantity', 'Qty')}
                  </th>
                  <th scope='col' className='py-2 text-end font-medium'>
                    {t('invoice.unitPrice', 'Unit price')}
                  </th>
                  <th scope='col' className='py-2 text-end font-medium'>
                    {t('invoice.amount', 'Amount')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoice.lines.map((line, i) => (
                  <tr key={i} className='border-b border-gray-100'>
                    <td className='py-3 text-gray-900'>
                      {t('invoice.ticketFor', 'Ticket: {title}', { title: line.description })}
                    </td>
                    <td className='py-3 text-center tabular-nums'>{line.quantity}</td>
                    <td className='py-3 text-end tabular-nums'>{money(line.unitPrice, invoice.currency)}</td>
                    <td className='py-3 text-end tabular-nums'>{money(line.total, invoice.currency)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope='row' colSpan={3} className='pt-4 text-end text-base font-semibold text-gray-900'>
                    {t('invoice.total', 'Total')}
                  </th>
                  <td className='pt-4 text-end text-base font-bold tabular-nums text-purple-900'>
                    {money(invoice.total, invoice.currency)}
                  </td>
                </tr>
              </tfoot>
            </table>

            <footer className='mt-8 border-t border-gray-100 pt-4 text-xs text-gray-500'>
              <p>
                {t('invoice.paymentReference', 'Payment reference: {reference}', {
                  reference: invoice.payment.reference,
                })}
              </p>
              {invoice.status === 'refunded' && (
                <p className='mt-1 text-amber-700'>
                  {t('invoice.refundedNote', 'This payment has been refunded to the original payment method.')}
                </p>
              )}
            </footer>
          </article>
        )}
      </div>
    </main>
  );
}
