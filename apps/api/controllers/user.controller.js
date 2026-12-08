const { validationResult } = require('express-validator');

const Event = require('../models/Event');
const User = require('../models/User');
const Payment = require('../models/Payment');
const paymentService = require('../services/paymentService');
const ticketService = require('../services/ticketService');
const waitlistService = require('../services/waitlistService');
const invoiceService = require('../services/invoiceService');
const Ticket = require('../models/Ticket');

const FRONTEND_BASE_URL =
  process.env.FRONTEND_BASE_URL || 'http://localhost:3000';

const httpError = (message, statusCode, data) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (data) error.data = data;
  return error;
};

/**
 * POST /users/me/events/:eventId/register
 * Free event  -> registers immediately (atomic capacity check).
 * Paid event  -> returns a Stripe Checkout URL. NO registration happens here;
 *                it is granted only after Stripe confirms payment
 *                (webhook or POST /confirm with the session id).
 */
exports.registerForEvent = async (req, res, next) => {
  const eventId = req.params.eventId;
  const userId = req.userId;

  try {
    if (req.userRole !== 'user') {
      throw httpError('Only users can register for events', 403);
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw httpError('Validation failed, incorrect data.', 422, errors.array());
    }

    const event = await Event.findById(eventId);
    if (!event) throw httpError('Event not found', 404);
    if (event.status !== 'approved') {
      throw httpError('Cannot register: event is not approved', 400);
    }
    if (new Date() > new Date(event.startDate)) {
      throw httpError('Registration closed: event has already started', 400);
    }
    if (event.registeredUsers.some((id) => id.equals(userId))) {
      throw httpError('User already registered for this event', 409);
    }
    if (event.registeredUsers.length >= event.capacity) {
      throw httpError('Event is fully booked. You can join the waitlist.', 409);
    }

    // FREE event: register directly (atomic).
    if (!event.price || event.price === 0) {
      const outcome = await paymentService.addRegistration(eventId, userId);
      if (outcome === 'full') throw httpError('Event is fully booked. You can join the waitlist.', 409);
      if (outcome === 'already') throw httpError('User already registered for this event', 409);
      if (outcome === 'unavailable') {
        throw httpError('Registration is no longer available for this event', 400);
      }
      return res
        .status(200)
        .json({ message: 'Successfully registered for free event' });
    }

    // PAID event: send the user to Stripe Checkout.
    let checkout;
    try {
      checkout = await paymentService.createCheckoutSession(event, userId, FRONTEND_BASE_URL);
    } catch (stripeErr) {
      if (String(stripeErr.type || '').startsWith('Stripe')) {
        // Stripe unreachable / rejected the request: clear message instead of a raw 500.
        throw httpError('The payment service is temporarily unavailable. Please try again.', 502);
      }
      throw stripeErr;
    }
    return res.status(200).json({ sessionId: checkout.sessionId, url: checkout.url });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

/**
 * POST /users/me/events/:eventId/confirm   body: { sessionId }
 * Called by the payment-success page. The session is fetched from Stripe with our
 * secret key, so the client cannot fake a payment.
 */
exports.confirmRegistration = async (req, res, next) => {
  const eventId = req.params.eventId;
  const userId = req.userId;

  try {
    if (req.userRole !== 'user') {
      throw httpError('Only users can confirm registration', 403);
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw httpError('Validation failed', 422, errors.array());
    }

    let session;
    try {
      session = await paymentService.retrieveCheckoutSession(req.body.sessionId);
    } catch (err) {
      // Stripe API errors (unknown / malformed session) -> clean 400.
      // Our own errors (e.g. Stripe not configured -> 503) pass through.
      if (String(err.type || '').startsWith('Stripe')) {
        throw httpError('Invalid checkout session', 400);
      }
      throw err;
    }

    // The session must belong to this user and this event.
    if (
      session.metadata?.userId !== String(userId) ||
      session.metadata?.eventId !== String(eventId)
    ) {
      throw httpError('This checkout session does not belong to you', 403);
    }

    if (session.payment_status !== 'paid') {
      throw httpError('Payment has not been completed', 402);
    }

    const result = await paymentService.fulfillCheckoutSession(session);

    if (result.status === 'refunded') {
      return res.status(409).json({
        message:
          'The event became unavailable or fully booked before your payment was confirmed. Your payment has been refunded.',
        status: result.status,
      });
    }

    return res.status(200).json({
      message:
        result.status === 'already'
          ? 'User already registered'
          : 'Registration confirmed successfully',
      status: result.status,
    });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

/**
 * DELETE /users/me/events/:eventId/unregister
 * Paid events are refunded through Stripe BEFORE the seat is released.
 */
exports.unregisterForEvent = async (req, res, next) => {
  const eventId = req.params.eventId;
  const userId = req.userId;

  try {
    if (req.userRole !== 'user') {
      throw httpError('Only users can unregister', 403);
    }

    const event = await Event.findById(eventId);
    if (!event) throw httpError('Event not found', 404);
    if (event.status !== 'approved') {
      throw httpError('Cannot unregister: event is not approved', 400);
    }
    if (new Date() > new Date(event.endDate)) {
      throw httpError('Cannot unregister: event has already ended', 400);
    }
    if (!event.registeredUsers.some((id) => id.equals(userId))) {
      throw httpError('You are not registered for this event', 400);
    }

    // Release the seat, cancel the ticket, then offer the seat to the waitlist.
    const removeRegistration = async () => {
      await Promise.all([
        Event.updateOne({ _id: eventId }, { $pull: { registeredUsers: userId } }),
        User.updateOne({ _id: userId }, { $pull: { registeredEvents: eventId } }),
        ticketService.cancelTicket(eventId, userId),
      ]);
      await waitlistService.fillFreedSeats(eventId); // never throws
    };

    // Free event: just remove the registration.
    if (!event.price || event.price === 0) {
      await removeRegistration();
      return res
        .status(200)
        .json({ message: 'Successfully unregistered from free event' });
    }

    // Paid event: refund first; only then release the seat.
    const payment = await Payment.findOne({
      user: userId,
      event: eventId,
      status: 'completed',
    });
    if (!payment) {
      throw httpError('Payment record not found or payment incomplete', 404);
    }

    try {
      await paymentService.refundPayment(payment);
    } catch (refundError) {
      if (refundError.statusCode) throw refundError;
      throw httpError('Stripe refund failed: ' + refundError.message, 502);
    }

    await removeRegistration();
    res.status(200).json({ message: 'Successfully unregistered and refunded' });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

exports.getUserRegisteredEvents = (req, res, next) => {
  if (req.userRole !== 'user') {
    const error = new Error(
      'Not authorized. Only users can view their registered events.'
    );
    error.statusCode = 403;
    return next(error);
  }

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.data = errors.array();
    return next(error);
  }

  const currentPage = parseInt(req.query.page) || 1;
  const perPage = parseInt(req.query.perPage) || 2;
  const filterType = req.query.type; // 'upcoming' or 'past'
  const now = new Date();

  let totalItems;
  let registeredEventIds;

  //Get the user's registered event IDs
  User.findById(req.userId)
    .then((user) => {
      if (!user) {
        const error = new Error('User not found.');
        error.statusCode = 404;
        throw error;
      }

      registeredEventIds = user.registeredEvents;
      totalItems = registeredEventIds.length;

      if (totalItems === 0) {
        // No registered events, return empty response early
        return [];
      }

      // Build filter for Event.find()
      let filter = { _id: { $in: registeredEventIds }, status: 'approved' };

      if (filterType === 'upcoming') {
        filter.endDate = { $gte: now };
      } else if (filterType === 'past') {
        filter.endDate = { $lt: now };
      }

      return Event.find(filter)
        .populate('hall', 'name location capacity')
        .populate('category', 'name')
        .skip((currentPage - 1) * perPage)
        .limit(perPage);
    })
    .then((events) => {
      res.status(200).json({
        message: 'Fetched registered events successfully',
        events: events,
        totalItems: totalItems,
        currentPage: currentPage,
        totalPages: Math.ceil(totalItems / perPage),
      });
    })
    .catch((err) => {
      if (!err.statusCode) err.statusCode = 500;
      next(err);
    });
};

exports.getUserRegisteredEvent = (req, res, next) => {
  if (req.userRole !== 'user') {
    const error = new Error(
      'Not authorized. Only users can view their registered events.'
    );
    error.statusCode = 403;
    return next(error);
  }

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.data = errors.array();
    return next(error);
  }

  const eventId = req.params.eventId;

  User.findById(req.userId)
    .then((user) => {
      if (!user) {
        const error = new Error('User not found.');
        error.statusCode = 404;
        throw error;
      }

      // Check if the eventId is in the user's registeredEvents array
      if (!user.registeredEvents.includes(eventId)) {
        const error = new Error('Not registered for this event.');
        error.statusCode = 403;
        throw error;
      }

      // Fetch the event details
      return Event.findById(eventId)
        .populate('hall', 'name location capacity')
        .populate('category', 'name');
    })
    .then((event) => {
      if (!event) {
        const error = new Error('Event not found.');
        error.statusCode = 404;
        throw error;
      }

      res.status(200).json({
        message: 'Fetched registered event successfully',
        event: event,
      });
    })
    .catch((err) => {
      if (!err.statusCode) err.statusCode = 500;
      next(err);
    });
};

/**
 * GET /users/me/events/:eventId/status
 * The source of truth for the event page: registration, ticket and waitlist state.
 * Registrations made before tickets existed get their ticket issued here on demand.
 */
exports.getMyEventStatus = async (req, res, next) => {
  try {
    if (req.userRole !== 'user') {
      throw httpError('Only users have event registrations', 403);
    }
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw httpError('Validation failed', 422, errors.array());
    }

    const { eventId } = req.params;
    const event = await Event.findById(eventId).select('registeredUsers capacity status startDate price');
    if (!event) throw httpError('Event not found', 404);

    const registered = event.registeredUsers.some((id) => id.equals(req.userId));
    let ticket = null;
    if (registered) {
      ticket = await Ticket.findOne({ event: eventId, user: req.userId, status: { $ne: 'cancelled' } });
      if (!ticket) ticket = await ticketService.issueTicket(eventId, req.userId);
    }

    res.status(200).json({
      registered,
      ticket: ticketService.toPublic(ticket),
      waitlist: registered ? null : await waitlistService.statusFor(eventId, req.userId),
      seatsLeft: Math.max(0, event.capacity - event.registeredUsers.length),
    });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

/** POST /users/me/events/:eventId/waitlist */
exports.joinWaitlist = async (req, res, next) => {
  try {
    if (req.userRole !== 'user') {
      throw httpError('Only users can join a waitlist', 403);
    }
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw httpError('Validation failed', 422, errors.array());
    }
    const waitlist = await waitlistService.join(req.params.eventId, req.userId);
    res.status(200).json({ message: 'You joined the waitlist', waitlist });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

/** DELETE /users/me/events/:eventId/waitlist */
exports.leaveWaitlist = async (req, res, next) => {
  try {
    if (req.userRole !== 'user') {
      throw httpError('Only users can leave a waitlist', 403);
    }
    await waitlistService.leave(req.params.eventId, req.userId);
    res.status(200).json({ message: 'You left the waitlist' });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

/**
 * GET /users/me/events/:eventId/invoice
 * Invoice data (JSON) for the website's printable, bilingual invoice page.
 */
exports.getMyInvoice = async (req, res, next) => {
  try {
    if (req.userRole !== 'user') {
      throw httpError('Only users have invoices for event registrations', 403);
    }
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw httpError('Validation failed', 422, errors.array());
    }
    const invoice = await invoiceService.getInvoice(req.params.eventId, req.userId);
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).json({ invoice });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};
