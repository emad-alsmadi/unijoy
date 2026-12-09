export interface TicketInfo {
  code: string;
  status: 'valid' | 'checked_in' | 'cancelled';
  checkedInAt: string | null;
}

export interface WaitlistInfo {
  status: 'waiting' | 'notified';
  position: number | null;
  joinedAt: string;
}

/** Registration, ticket and waitlist state of the signed-in user for one event. */
export interface MyEventStatus {
  registered: boolean;
  ticket: TicketInfo | null;
  waitlist: WaitlistInfo | null;
  seatsLeft: number;
}

export interface CheckInResult {
  status: 'checked_in';
  attendee: { _id: string; name: string; email: string };
  checkedInAt: string;
  registered: number;
  checkedIn: number;
}

export interface Attendance {
  registered: number;
  checkedIn: number;
}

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
