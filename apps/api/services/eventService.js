const Event = require('../models/Event');
const User = require('../models/User');
const Hall = require('../models/Hall');
const HallReservation = require('../models/HallReservation');
const Payment = require('../models/Payment');
const Ticket = require('../models/Ticket');
const WaitlistEntry = require('../models/WaitlistEntry');
const notificationService = require('./notificationService');
const { checkReservationConflict } = require('../util/conflictChecker');

const stripe = process.env.STRIPE_SECRET_KEY
  ? require('stripe')(process.env.STRIPE_SECRET_KEY)
  : null;

const getDefaultImageUrl = () => {
  const defaultImages = [
    'https://images.unsplash.com/photo-1492684228672-755b87908021?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1479222724629-152724b6e765?w=800&h=600&fit=crop',
  ];
  return defaultImages[Math.floor(Math.random() * defaultImages.length)];
};

/**
 * Check if a hall has reservation conflicts
 * @param {string} hallId - Hall ID
 * @param {Date} startDate - Start date
 * @param {Date} endDate - End date
 * @param {string} excludeEventId - Event ID to exclude from check
 * @returns {Promise<boolean>} - True if conflict exists
 */
const checkHallConflict = async (hallId, startDate, endDate, excludeEventId) => {
  if (excludeEventId) {
    return checkReservationConflict(hallId, startDate, endDate, excludeEventId);
  }
  return checkReservationConflict(hallId, startDate, endDate);
};

/**
 * Create a new event
 * @param {Object} eventData - Event data from request
 * @param {string} eventData.title - Event title
 * @param {string} eventData.description - Event description
 * @param {Date} eventData.date - Event date
 * @param {Date} eventData.startDate - Start date
 * @param {Date} eventData.endDate - End date
 * @param {string} eventData.time - Event time
 * @param {number} eventData.capacity - Maximum capacity
 * @param {string} eventData.location - Event location
 * @param {string} eventData.hall - Hall ID (optional)
 * @param {string} eventData.category - Category ID (optional)
 * @param {Object} eventData.image - Image result from upload service
 * @param {string} eventData.hostId - Host user ID
 * @returns {Promise<Object>} - Created event
 */
const createEvent = async (eventData, hostId) => {
  const {
    title,
    description,
    date,
    startDate,
    endDate,
    time,
    capacity,
    location,
    hall,
    category,
    image,
  } = eventData;

  const host = await User.findById(hostId).select('role hostCategory');

  if (!host || (host.role !== 'host' && host.role !== 'admin')) {
    const error = new Error(
      'Not authorized. Only hosts or admins can create events.'
    );
    error.statusCode = 403;
    throw error;
  }

  // If hall specified, check for reservation conflicts
  if (hall) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const conflict = await checkHallConflict(hall, start, end);

    if (conflict) {
      const error = new Error(
        'This hall is already reserved for the selected time period.'
      );
      error.statusCode = 409;
      throw error;
    }
  }

  const event = new Event({
    title,
    description,
    date: new Date(date),
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    time,
    image: image.url,
    capacity,
    price: eventData.price || 0,
    location,
    host: hostId,
    hall: hall || null,
    category,
    status: 'pending',
  });

  return await event.save();
};

/**
 * Get events by host with pagination
 * @param {string} hostId - Host user ID
 * @param {Object} query - Query parameters (page, perPage, type)
 * @returns {Promise<Object>} - Paginated events
 */
const getHostEvents = async (hostId, query = {}) => {
  const currentPage = parseInt(query.page) || 1;
  const perPage = parseInt(query.perPage) || 2;
  const filterType = query.type; // "upcoming", "past", or undefined
  const now = new Date();

  let filter = { host: hostId };

  if (filterType === 'upcoming') {
    filter.endDate = { $gte: now };
  } else if (filterType === 'past') {
    filter.endDate = { $lt: now };
  }

  let totalItems;
  const events = await Event.find(filter)
    .populate('hall', 'name location capacity')
    .populate('category', 'name')
    .skip((currentPage - 1) * perPage)
    .limit(perPage);

  totalItems = await Event.countDocuments(filter);

  return {
    events,
    totalItems,
    currentPage,
    totalPages: Math.ceil(totalItems / perPage),
  };
};

/**
 * Get event by ID with authorization check
 * @param {string} eventId - Event ID
 * @param {string} userId - Current user ID
 * @param {string} userRole - Current user role
 * @returns {Promise<Object>} - Event details
 */
const getEventById = async (eventId, userId, userRole) => {
  const event = await Event.findById(eventId)
    .populate('hall', 'name location capacity')
    .populate('category', 'name');

  if (!event) {
    const error = new Error('Event not found');
    error.statusCode = 404;
    throw error;
  }

  if (userRole !== 'admin' && event.host.toString() !== userId) {
    const error = new Error('Not authorized to access this event');
    error.statusCode = 403;
    throw error;
  }

  return event;
};

/**
 * Update an event
 * @param {string} eventId - Event ID
 * @param {Object} updateData - Fields to update
 * @param {string} updateData.title - New title
 * @param {string} updateData.description - New description
 * @param {Date} updateData.date - New date
 * @param {string} updateData.time - New time
 * @param {number} updateData.capacity - New capacity
 * @param {string} updateData.location - New location
 * @param {number} updateData.price - New price
 * @param {string} updateData.hall - New hall ID (optional)
 * @param {string} updateData.category - New category ID (optional)
 * @param {string} updateData.imageUrl - New image URL (optional)
 * @param {string} req.userId - Current user ID
 * @param {string} req.userRole - Current user role
 * @returns {Promise<Object>} - Updated event
 */
const updateEvent = async (eventId, updateData, userId, userRole) => {
  const {
    title,
    description,
    date,
    startDate,
    endDate,
    time,
    capacity,
    location,
    price,
    hall,
    category,
    imageUrl,
  } = updateData;

  const event = await Event.findById(eventId);

  if (!event) {
    const error = new Error('Event not found');
    error.statusCode = 404;
    throw error;
  }

  // Authorization check
  if (event.host.toString() !== String(userId) && userRole !== 'admin') {
    const error = new Error('Not authorized to update this event');
    error.statusCode = 403;
    throw error;
  }

  // Work out the NEW schedule before touching the document, so we can compare
  // it with the OLD one. (hall: undefined = unchanged, '' / null = no hall)
  const oldHallId = event.hall ? event.hall.toString() : null;
  const newHallId = hall === undefined ? oldHallId : hall ? String(hall) : null;
  const newStart = startDate ? new Date(startDate) : event.startDate;
  const newEnd = endDate ? new Date(endDate) : event.endDate;

  if (newStart >= newEnd) {
    const error = new Error('endDate must be after startDate');
    error.statusCode = 422;
    throw error;
  }

  const scheduleChanged =
    newHallId !== oldHallId ||
    newStart.getTime() !== event.startDate.getTime() ||
    newEnd.getTime() !== event.endDate.getTime();

  if (scheduleChanged && newHallId) {
    const conflict = await checkHallConflict(newHallId, newStart, newEnd, event._id);
    if (conflict) {
      const error = new Error('Hall is already reserved for the selected time');
      error.statusCode = 409;
      throw error;
    }
  }

  if (capacity !== undefined && Number(capacity) < event.registeredUsers.length) {
    const error = new Error(
      `Capacity cannot be lower than the number of registered users (${event.registeredUsers.length}).`
    );
    error.statusCode = 422;
    throw error;
  }

  // Apply the changes
  if (title) event.title = title;
  if (description) event.description = description;
  if (date) event.date = new Date(date);
  if (time) event.time = time;
  if (capacity !== undefined && capacity !== '') event.capacity = Number(capacity);
  if (location) event.location = location;
  if (price !== undefined && price !== '') event.price = Number(price);
  if (category) event.category = category;
  if (imageUrl && imageUrl !== event.image) event.image = imageUrl;
  event.hall = newHallId;
  event.startDate = newStart;
  event.endDate = newEnd;

  // A new time slot needs a new reminder.
  if (scheduleChanged) {
    event.reminderSentAt = undefined;
  }

  // A new hall / time slot must be re-approved by an admin (who re-reserves the hall).
  if (scheduleChanged && event.status === 'approved') {
    event.status = 'pending';
    await HallReservation.deleteMany({ event: event._id });

    if (oldHallId) {
      const otherReservation = await HallReservation.findOne({
        hall: oldHallId,
        status: 'reserved',
        event: { $ne: event._id },
      });
      if (!otherReservation) {
        await Hall.updateOne({ _id: oldHallId }, { status: 'available' });
      }
    }
  }

  return await event.save();
};

/**
 * Delete an event and handle refunds
 * @param {string} eventId - Event ID
 * @param {string} userId - Current user ID
 * @param {string} userRole - Current user role
 * @returns {Promise<Object>} - Deletion result
 */
const deleteEvent = async (eventId, userId, userRole) => {
  const event = await Event.findById(eventId);

  if (!event) {
    const error = new Error('Event not found');
    error.statusCode = 404;
    throw error;
  }

  // Authorization check
  if (event.host.toString() !== userId && userRole !== 'admin') {
    const error = new Error('Not authorized to delete this event');
    error.statusCode = 403;
    throw error;
  }

  // Refund payments if event is paid
  if (event.price > 0) {
    const payments = await Payment.find({
      event: eventId,
      status: 'completed',
    }).populate('user', 'email');

    const refundPromises = payments.map((payment) => {
      if (!payment.stripePaymentIntentId) {
        return Promise.resolve();
      }

      if (!stripe) {
        console.warn('Stripe is not configured. Skipping refund.');
        return Promise.resolve();
      }

      return stripe.refunds
        .create({
          payment_intent: payment.stripePaymentIntentId,
          amount: Math.round(payment.amount * 100), // dollars -> integer cents
        })
        .then(() => {
          payment.status = 'refunded';
          return payment.save();
        });
    });

    await Promise.all(refundPromises);
  }

  // Delete associated hall reservation
  await HallReservation.findOneAndDelete({ event: event._id });

  // Free hall if no other reservations exist
  const reservation = await HallReservation.findOne({
    hall: event.hall,
    status: 'reserved',
    event: { $ne: event._id },
  });

  if (!reservation && event.hall) {
    await Hall.updateOne({ _id: event.hall }, { status: 'available' });
  }

  // Tell attendees, then remove every trace of the registrations.
  const attendees = await User.find({ _id: { $in: event.registeredUsers } }).select('name email');
  if (event.status === 'approved' && attendees.length > 0 && event.endDate > new Date()) {
    notificationService.eventCancelled(
      { title: event.title, startDate: event.startDate },
      attendees,
      { refunded: event.price > 0 }
    );
  }
  await Promise.all([
    User.updateMany({ registeredEvents: event._id }, { $pull: { registeredEvents: event._id } }),
    Ticket.deleteMany({ event: event._id }),
    WaitlistEntry.deleteMany({ event: event._id }),
  ]);

  // Delete the event
  await Event.findByIdAndDelete(eventId);

  return { message: 'Event deleted successfully', eventId };
};

/**
 * Public listing of approved events, with search and filters.
 *
 * Query parameters (all optional):
 *  page, perPage        pagination (perPage capped at 50)
 *  type                 "upcoming" | "past"
 *  search               text in title, description or location (case-insensitive)
 *  category             HostCategory id
 *  from, to             only events starting within this date range (ISO dates)
 *  price                "free" | "paid"
 *  sort                 "date" (soonest first, default) | "-date" (latest first) | "newest" (recently added)
 */
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getAllApprovedEvents = async (query = {}) => {
  const currentPage = Math.max(1, parseInt(query.page) || 1);
  const perPage = Math.min(50, Math.max(1, parseInt(query.perPage) || 10));
  const now = new Date();

  const filter = { status: 'approved' };

  if (query.type === 'upcoming') filter.endDate = { $gte: now };
  else if (query.type === 'past') filter.endDate = { $lt: now };

  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '';
  if (search) {
    const re = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: re }, { description: re }, { location: re }];
  }

  if (typeof query.category === 'string' && /^[a-f0-9]{24}$/i.test(query.category)) {
    filter.category = query.category;
  }

  const from = query.from ? new Date(query.from) : null;
  const to = query.to ? new Date(query.to) : null;
  if ((from && !isNaN(from)) || (to && !isNaN(to))) {
    filter.startDate = {};
    if (from && !isNaN(from)) filter.startDate.$gte = from;
    if (to && !isNaN(to)) filter.startDate.$lte = to;
  }

  if (query.price === 'free') filter.$and = [{ $or: [{ price: 0 }, { price: null }] }];
  else if (query.price === 'paid') filter.price = { $gt: 0 };

  const sort =
    query.sort === '-date'
      ? { startDate: -1 }
      : query.sort === 'newest'
        ? { createdAt: -1 }
        : query.type === 'past'
          ? { startDate: -1 }
          : { startDate: 1 };

  const [events, totalItems] = await Promise.all([
    Event.find(filter)
      .populate('hall', 'name location capacity')
      .populate('category', 'name')
      .sort({ ...sort, _id: 1 })
      .skip((currentPage - 1) * perPage)
      .limit(perPage),
    Event.countDocuments(filter),
  ]);

  return {
    events,
    totalItems,
    currentPage,
    totalPages: Math.ceil(totalItems / perPage),
  };
};

/**
 * Get a single approved event by ID
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} - Event details if approved
 */
const getSingleApprovedEvent = async (eventId) => {
  const event = await Event.findOne({ _id: eventId, status: 'approved' })
    .populate('hall', 'name location capacity')
    .populate('category', 'name');

  if (!event) {
    const error = new Error('Event not found or not approved');
    error.statusCode = 404;
    throw error;
  }

  return event;
};

/**
 * Generate invoice for event registration
 * @param {string} eventId - Event ID
 * @param {string} userId - User ID
 * @param {string} userRole - User role (must be 'user')
 * @returns {Promise<Object>} - Invoice generation result
 */
const generateInvoice = async (eventId, userId, userRole) => {
  if (userRole !== 'user') {
    const error = new Error(
      'Only users can generate invoices for event registrations.'
    );
    error.statusCode = 403;
    throw error;
  }

  const event = await Event.findOne({ _id: eventId, status: 'approved' });

  if (!event) {
    const error = new Error('Event not found or not approved');
    error.statusCode = 404;
    throw error;
  }

  // Check if user is registered for this event
  const user = await User.findById(userId);
  const isRegistered = event.registeredUsers?.includes(userId);

  if (!isRegistered) {
    const error = new Error('You are not registered for this event.');
    error.statusCode = 403;
    throw error;
  }

  // If price is free, no invoice available
  if (!event.price || event.price === 0) {
    const error = new Error('This is a free event. No invoice available.');
    error.statusCode = 400;
    throw error;
  }

  // Find the corresponding payment
  const payment = await Payment.findOne({
    user: userId,
    event: eventId,
    status: 'completed',
  });

  if (!payment) {
    const error = new Error('Payment not found.');
    error.statusCode = 404;
    throw error;
  }

  // Generate PDF invoice
  const invoiceName = `invoice-${eventId}-${userId}.pdf`;
  const invoicePath = `data/invoices/${invoiceName}`;

  const PDFDocument = require('pdfkit');
  const fs = require('fs');
  const path = require('path');

  // Ensure invoices directory exists
  const invoiceDir = path.join('data', 'invoices');
  if (!fs.existsSync(invoiceDir)) {
    fs.mkdirSync(invoiceDir, { recursive: true });
  }

  const pdfDoc = new PDFDocument();
  const writeStream = fs.createWriteStream(invoicePath);

  pdfDoc.pipe(writeStream);
  pdfDoc.pipe(process.stdout); // Also output to console for debugging

  pdfDoc.fontSize(20).text('Event Invoice', { underline: true });
  pdfDoc.moveDown();
  pdfDoc.fontSize(14).text(`Event: ${event.title}`);
  pdfDoc.text(`Date: ${new Date(event.date).toLocaleString()}`);
  pdfDoc.text(`Price: $${(event.price / 100).toFixed(2)}`);
  pdfDoc.moveDown();

  // Host/Admin Info
  if (event.host) {
    pdfDoc.text(`Created By: ${event.host.name}`);
    pdfDoc.text(`Email: ${event.host.email}`);
    pdfDoc.text(`Role: ${event.host.role}`);

    if (
      event.host.role === 'host' &&
      event.host.hostCategory &&
      event.host.hostCategory.name
    ) {
      pdfDoc.text(`Organization: ${event.host.hostCategory.name}`);
    }

    pdfDoc.moveDown();
  }

  // Payment Info
  pdfDoc.text(`Payment ID: ${payment._id}`);
  pdfDoc.text(`Stripe Payment Intent: ${payment.stripePaymentIntentId}`);
  pdfDoc.text(`Amount Paid: $${(payment.amount / 100).toFixed(2)}`);
  pdfDoc.text(`Status: ${payment.status}`);
  pdfDoc.text(`Date: ${new Date(payment.createdAt).toLocaleString()}`);

  pdfDoc.end();

  // Return success (file is already written to disk)
  return { message: 'Invoice generated successfully', invoiceName, path: invoicePath };
};

module.exports = {
  createEvent,
  getHostEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  getAllApprovedEvents,
  getSingleApprovedEvent,
  generateInvoice,
  getDefaultImageUrl,
};