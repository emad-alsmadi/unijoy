import { get, API_BASE_URL, ApiError, extractBackendMessage } from './base';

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

/**
 * Download the event report PDF (host of the event, or admin).
 * Uses fetch directly because the response is a file, not JSON.
 */
export async function downloadEventReport(eventId: string, token: string, filename?: string) {
  const res = await fetch(`${API_BASE_URL}/reports/event/${eventId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    // Same error formatting as the rest of the API client.
    throw new ApiError(extractBackendMessage(await res.text()), res.status);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `event-report-${eventId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
