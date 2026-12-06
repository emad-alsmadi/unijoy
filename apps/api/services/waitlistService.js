/**
 * Waitlist for full events (first come, first served).
 *
 * When a seat frees up:
 *  - FREE event: the next person in line is registered automatically and emailed a ticket.
 *  - PAID event: we cannot charge anyone automatically, so the next people in line
 *    (one per free seat) are emailed that a seat is available; whoever books first gets it.
 */
const Event = require('../models/Event');
const WaitlistEntry = require('../models/WaitlistEntry');
const notificationService = require('./notificationService');
const logger = require('../utils/loggers/winston');

const httpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const ACTIVE = ['waiting', 'notified'];

/** 1-based position among people still waiting, or null. */
async function positionOf(entry) {
  if (!entry || entry.status !== 'waiting') return null;
  const ahead = await WaitlistEntry.countDocuments({
    event: entry.event,
    status: 'waiting',
    $or: [
      { joinedAt: { $lt: entry.joinedAt } },
      { joinedAt: entry.joinedAt, _id: { $lt: entry._id } },
    ],
  });
  return ahead + 1;
}

async function join(eventId, userId) {
  const event = await Event.findById(eventId).select('status startDate capacity registeredUsers');
  if (!event) throw httpError('Event not found', 404);
  if (event.status !== 'approved') throw httpError('This event is not open for registration', 400);
  if (new Date() > new Date(event.startDate)) throw httpError('This event has already started', 400);
  if (event.registeredUsers.some((id) => id.equals(userId))) {
    throw httpError('You are already registered for this event', 409);
  }
  if (event.registeredUsers.length < event.capacity) {
    throw httpError('Seats are still available: register directly instead', 409);
  }

  const existing = await WaitlistEntry.findOne({ event: eventId, user: userId });
  if (existing && ACTIVE.includes(existing.status)) {
    return { status: existing.status, position: await positionOf(existing) };
  }

  let entry;
  try {
    entry = await WaitlistEntry.findOneAndUpdate(
      { event: eventId, user: userId },
      { $set: { status: 'waiting', joinedAt: new Date() }, $unset: { notifiedAt: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (err) {
    if (err.code !== 11000) throw err; // concurrent double-click: the other request created it
    entry = await WaitlistEntry.findOne({ event: eventId, user: userId });
  }
  return { status: entry.status, position: await positionOf(entry) };
}

async function leave(eventId, userId) {
  const res = await WaitlistEntry.updateOne(
    { event: eventId, user: userId, status: { $in: ACTIVE } },
    { status: 'left' }
  );
  if (res.modifiedCount === 0) throw httpError('You are not on the waitlist for this event', 404);
}

async function statusFor(eventId, userId) {
  const entry = await WaitlistEntry.findOne({ event: eventId, user: userId, status: { $in: ACTIVE } });
  if (!entry) return null;
  return { status: entry.status, position: await positionOf(entry), joinedAt: entry.joinedAt };
}

/**
 * Give freed seats to the waitlist. Safe to call any time (e.g. after an
 * unregistration); does nothing when there is no free seat or nobody waiting.
 * Never throws (it runs after the main operation already succeeded).
 */
async function fillFreedSeats(eventId) {
  try {
    // Lazy require: paymentService -> (tickets, notifications); avoids a require cycle.
    const { addRegistration } = require('./paymentService');

    const event = await Event.findById(eventId).select('status startDate capacity registeredUsers price');
    if (!event || event.status !== 'approved' || new Date() > new Date(event.startDate)) return;

    let free = event.capacity - event.registeredUsers.length;
    const isFree = !event.price || event.price === 0;

    while (free > 0) {
      // Atomically claim the next person in line.
      const entry = await WaitlistEntry.findOneAndUpdate(
        { event: eventId, status: 'waiting' },
        { status: 'notified', notifiedAt: new Date() },
        { sort: { joinedAt: 1, _id: 1 }, new: true }
      );
      if (!entry) return;

      if (!isFree) {
        notificationService.waitlistSeatAvailable(entry.user, eventId);
        free -= 1;
        continue;
      }

      const outcome = await addRegistration(eventId, entry.user, { fromWaitlist: true });
      if (outcome === 'registered' || outcome === 'already') {
        await WaitlistEntry.updateOne({ _id: entry._id }, { status: 'promoted' });
        if (outcome === 'registered') free -= 1;
      } else {
        // Seat taken meanwhile (or event closed): put the person back in line.
        await WaitlistEntry.updateOne({ _id: entry._id }, { status: 'waiting', $unset: { notifiedAt: 1 } });
        return;
      }
    }
  } catch (err) {
    logger.error(`Waitlist processing failed for event ${eventId}: ${err.stack || err.message}`);
  }
}

module.exports = { join, leave, statusFor, fillFreedSeats, positionOf };
