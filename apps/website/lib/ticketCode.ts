// Ticket codes look like "ABCD-EFGH-JK23": 3 groups of 4 symbols from an alphabet
// without look-alikes (no 0/O, 1/I). Must match ALPHABET in apps/api/services/ticketService.js.
const GROUP = '[A-HJ-NP-Z2-9]{4}';
const TICKET_RE = new RegExp(`^\\s*(${GROUP})[-\\s]?(${GROUP})[-\\s]?(${GROUP})\\s*$`, 'i');

/**
 * Returns the normalized ticket code ("ABCD-EFGH-JK23") if `text` is a UniJoy ticket
 * (as encoded in the ticket QR, or typed with/without dashes), otherwise null.
 */
export function extractTicketCode(text: string | null | undefined): string | null {
  const match = TICKET_RE.exec(String(text ?? ''));
  if (!match) return null;
  return `${match[1]}-${match[2]}-${match[3]}`.toUpperCase();
}
