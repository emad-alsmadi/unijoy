import { get } from './base';

export interface Invoice {
  invoiceNumber: string;
  issuedAt: string;
  status: 'paid' | 'refunded';
  currency: string;
  seller: { name: string; email: string | null };
  customer: { name: string; email: string };
  event: { id: string; title: string; startDate: string; location: string; host: string | null };
  lines: { description: string; quantity: number; unitPrice: string; total: string }[];
  total: string;
  payment: { reference: string; method: string };
}

/** Invoice of the signed-in user's paid registration (amounts are strings in dollars, e.g. "19.99"). */
export const fetchMyInvoice = (eventId: string, token: string) =>
  get<{ invoice: Invoice }>(`/users/me/events/${eventId}/invoice`, { token }).then((r) => r.invoice);

// The event report download moved to features/events (api.ts + useDownloadEventReport).
