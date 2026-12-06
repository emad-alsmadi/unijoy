/**
 * Tickets: one per registration, checked in once at the door.
 */
const crypto = require('crypto');
const Ticket = require('../models/Ticket');
const Event = require('../models/Event');

// 32 symbols without look-alikes (no 0/O, 1/I): 12 symbols = 60 bits of entropy.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const httpError = (message, statusCode, data) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (data) error.data = data;
  return error;
};

const newCode = () => {
  const bytes = crypto.randomBytes(12);
  let s = '';
  for (const b of bytes) s += ALPHABET[b & 31];
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`;
};

/** Accepts "abcd efgh jk23", "ABCDEFGHJK23", "ABCD-EFGH-JK23" ... -> "ABCD-EFGH-JK23" */
const normalizeCode = (input) => {
  const raw = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (raw.length !== 12) return null;
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
};

const toPublic = (ticket) =>
  ticket && {
    code: ticket.code,
    status: ticket.status,
    checkedInAt: ticket.checkedInAt || null,
  };

/**
 * Issue (or re-activate) the ticket for a registration. Idempotent: an existing
 * valid / checked-in ticket is returned unchanged, so its code never changes.
 */
async function issueTicket(eventId, userId) {
  const existing = await Ticket.findOne({ event: eventId, user: userId });
  if (existing && existing.status !== 'cancelled') return existing;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await Ticket.findOneAndUpdate(
        { event: eventId, user: userId },
        { $set: { code: newCode(), status: 'valid' }, $unset: { checkedInAt: 1, checkedInBy: 1 } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    } catch (err) {
      if (err.code !== 11000) throw err;
      // Either a code collision (retry with a new code) or a concurrent upsert for the
      // same registration (the other one won: return it).
      const winner = await Ticket.findOne({ event: eventId, user: userId });
      if (winner && winner.status !== 'cancelled') return winner;
    }
  }
  throw httpError('Could not issue a ticket, please try again', 500);
}

const cancelTicket = (eventId, userId) =>
  Ticket.updateOne({ event: eventId, user: userId, status: { $ne: 'cancelled' } }, { status: 'cancelled' });

/**
 * Check a ticket in at the door. Only the event's host or an admin may do this.
 * Atomic: two scans of the same code at the same moment check in only once.
 */
async function checkIn(eventId, rawCode, staff) {
  const event = await Event.findById(eventId).select('host title registeredUsers');
  if (!event) throw httpError('Event not found', 404);
  if (staff.role !== 'admin' && String(event.host) !== String(staff.id)) {
    throw httpError('Only the event host or an admin can check in attendees', 403);
  }

  const code = normalizeCode(rawCode);
  if (!code) throw httpError('Invalid ticket code format', 422);

  const ticket = await Ticket.findOneAndUpdate(
    { event: eventId, code, status: 'valid' },
    { status: 'checked_in', checkedInAt: new Date(), checkedInBy: staff.id },
    { new: true }
  ).populate('user', 'name email');

  const counts = async () => ({
    registered: event.registeredUsers.length,
    checkedIn: await Ticket.countDocuments({ event: eventId, status: 'checked_in' }),
  });

  if (ticket) {
    return { status: 'checked_in', attendee: ticket.user, checkedInAt: ticket.checkedInAt, ...(await counts()) };
  }

  const other = await Ticket.findOne({ code }).populate('user', 'name email');
  if (!other || String(other.event) !== String(eventId)) {
    throw httpError('Ticket not found for this event', 404);
  }
  if (other.status === 'checked_in') {
    throw httpError('This ticket was already used', 409, {
      attendee: other.user,
      checkedInAt: other.checkedInAt,
    });
  }
  throw httpError('This ticket was cancelled', 410, { attendee: other.user });
}

async function attendance(eventId, staff) {
  const event = await Event.findById(eventId).select('registeredUsers host');
  if (!event) throw httpError('Event not found', 404);
  if (staff.role !== 'admin' && String(event.host) !== String(staff.id)) {
    throw httpError('Only the event host or an admin can view attendance', 403);
  }
  return {
    registered: event.registeredUsers.length,
    checkedIn: await Ticket.countDocuments({ event: eventId, status: 'checked_in' }),
  };
}

module.exports = { issueTicket, cancelTicket, checkIn, attendance, normalizeCode, toPublic, newCode };
