/**
 * Payment / registration service.
 *
 * Security model: a paid registration is ONLY granted after Stripe itself says the
 * Checkout Session is paid. The session is either fetched from Stripe with our secret
 * key (confirm endpoint) or delivered by a signature-verified webhook. Nothing the
 * browser sends is trusted beyond the session id used to look the session up.
 */
const Event = require('../models/Event');
const User = require('../models/User');
const Payment = require('../models/Payment');
const WaitlistEntry = require('../models/WaitlistEntry');
const ticketService = require('./ticketService');
const notificationService = require('./notificationService');

const stripe = process.env.STRIPE_SECRET_KEY
  ? require('stripe')(process.env.STRIPE_SECRET_KEY)
  : null;

const httpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/** Prices are stored in dollars; Stripe wants integer cents. */
const toCents = (amount) => Math.round(Number(amount) * 100);

const getStripe = () => {
  if (!stripe) {
    throw httpError('Stripe is not configured. Payment functionality is unavailable.', 503);
  }
  return stripe;
};

/**
 * Atomically add a user to an event's attendees.
 * The capacity / status / duplicate checks run inside the same update, so two
 * concurrent requests can never push the event over capacity.
 *
 * @param {string} eventId
 * @param {string} userId
 * On success it also issues the ticket, closes any waitlist entry of the user and
 * emails the confirmation (fire-and-forget).
 *
 * @param {string} eventId
 * @param {string} userId
 * @param {{ requireNotStarted?: boolean, fromWaitlist?: boolean }} [options]
 * @returns {Promise<'registered'|'already'|'full'|'unavailable'>}
 */
const addRegistration = async (
  eventId,
  userId,
  { requireNotStarted = true, fromWaitlist = false } = {}
) => {
  const now = new Date();
  const filter = {
    _id: eventId,
    status: 'approved',
    registeredUsers: { $ne: userId },
    $expr: { $lt: [{ $size: '$registeredUsers' }, '$capacity'] },
  };
  if (requireNotStarted) filter.startDate = { $gt: now };

  const result = await Event.updateOne(filter, { $addToSet: { registeredUsers: userId } });

  if (result.modifiedCount === 1) {
    await User.updateOne({ _id: userId }, { $addToSet: { registeredEvents: eventId } });
    const ticket = await ticketService.issueTicket(eventId, userId);
    await WaitlistEntry.updateOne(
      { event: eventId, user: userId, status: { $in: ['waiting', 'notified'] } },
      { status: 'promoted' }
    );
    notificationService.registrationConfirmed(userId, eventId, {
      ticketCode: ticket.code,
      fromWaitlist,
    });
    return 'registered';
  }

  // Work out why the update did not apply.
  const event = await Event.findById(eventId).select('registeredUsers capacity status startDate');
  if (!event) return 'unavailable';
  if (event.registeredUsers.some((id) => id.equals(userId))) {
    // Keep the user side consistent in case a previous attempt failed half-way.
    await User.updateOne({ _id: userId }, { $addToSet: { registeredEvents: eventId } });
    return 'already';
  }
  if (event.status !== 'approved') return 'unavailable';
  if (requireNotStarted && event.startDate <= now) return 'unavailable';
  return 'full';
};

/**
 * Create a Stripe Checkout Session for a paid event and a pending Payment record.
 * @returns {Promise<{ sessionId: string, url: string }>}
 */
const createCheckoutSession = async (event, userId, frontendBaseUrl) => {
  const client = getStripe();
  const eventId = event._id.toString();

  const session = await client.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: 'usd',
          product_data: { name: event.title, description: event.description },
          unit_amount: toCents(event.price),
        },
        quantity: 1,
      },
    ],
    client_reference_id: userId,
    metadata: { eventId, userId },
    // Stripe substitutes {CHECKOUT_SESSION_ID}; the success page sends it back to /confirm.
    success_url: `${frontendBaseUrl}/payment-success?eventId=${eventId}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${frontendBaseUrl}/payment-fail?eventId=${eventId}`,
    // Shortest allowed window, so abandoned sessions do not linger as "pending".
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
  });

  await new Payment({
    user: userId,
    event: eventId,
    stripeSessionId: session.id,
    amount: event.price,
    status: 'pending',
  }).save();

  return { sessionId: session.id, url: session.url };
};

/** Fetch a Checkout Session from Stripe (the only trusted source of payment state). */
const retrieveCheckoutSession = (sessionId) => getStripe().checkout.sessions.retrieve(sessionId);

/**
 * Refund a completed payment through Stripe and mark it refunded.
 */
const refundPayment = async (payment) => {
  if (!payment.stripePaymentIntentId) {
    throw httpError('No Stripe payment intent found for refund', 400);
  }
  await getStripe().refunds.create({
    payment_intent: payment.stripePaymentIntentId,
    amount: toCents(payment.amount),
  });
  payment.status = 'refunded';
  await payment.save();
};

/**
 * Grant the registration for a PAID Checkout Session. Idempotent: safe to call from
 * both the webhook and the confirm endpoint, in any order, any number of times.
 *
 * @param {object} session - Stripe Checkout Session object (from Stripe, never from the client)
 * @returns {Promise<{ status: 'registered'|'already'|'refunded'|'unpaid' }>}
 */
const fulfillCheckoutSession = async (session) => {
  if (session.payment_status !== 'paid') {
    return { status: 'unpaid' };
  }

  const payment = await Payment.findOne({ stripeSessionId: session.id });
  if (!payment) {
    throw httpError('Payment record not found for this checkout session', 404);
  }

  const { userId, eventId } = session.metadata || {};
  if (String(payment.user) !== userId || String(payment.event) !== eventId) {
    throw httpError('Checkout session does not match the payment record', 400);
  }
  if (session.amount_total !== toCents(payment.amount)) {
    throw httpError('Paid amount does not match the event price', 400);
  }

  const paymentIntentId =
    typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.payment_intent?.id;

  // Atomic pending -> completed transition: only one caller wins.
  const claimed = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $in: ['pending', 'expired'] } },
    { status: 'completed', stripePaymentIntentId: paymentIntentId },
    { new: true }
  );

  if (!claimed) {
    // Already processed by another call.
    const current = await Payment.findById(payment._id);
    if (current.status === 'refunded') return { status: 'refunded' };
    await addRegistration(eventId, userId, { requireNotStarted: false });
    return { status: 'already' };
  }

  const outcome = await addRegistration(eventId, userId, { requireNotStarted: false });

  if (outcome === 'full' || outcome === 'unavailable') {
    // Paid, but the seat is gone (race) or the event was withdrawn: give the money back.
    await refundPayment(claimed);
    return { status: 'refunded' };
  }

  return { status: outcome === 'already' ? 'already' : 'registered' };
};

/** Mark an abandoned Checkout Session as expired (webhook: checkout.session.expired). */
const expireCheckoutSession = (sessionId) =>
  Payment.updateOne({ stripeSessionId: sessionId, status: 'pending' }, { status: 'expired' });

module.exports = {
  toCents,
  addRegistration,
  createCheckoutSession,
  retrieveCheckoutSession,
  fulfillCheckoutSession,
  expireCheckoutSession,
  refundPayment,
  isStripeConfigured: () => Boolean(stripe),
  stripe,
};
