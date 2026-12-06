const Event = require('../models/Event');
const User = require('../models/User');
const Hall = require('../models/Hall');
const HallReservation = require('../models/HallReservation');
const Payment = require('../models/Payment');
const { validationResult } = require('express-validator');
const ImageUploadService = require('../services/imageUploadService');
const eventService = require('../services/eventService');
const ticketService = require('../services/ticketService');
const { checkReservationConflict } = require('../util/conflictChecker');

const stripe = process.env.STRIPE_SECRET_KEY
  ? require('stripe')(process.env.STRIPE_SECRET_KEY)
  : null;

const FRONTEND_BASE_URL =
  process.env.FRONTEND_BASE_URL || 'http://localhost:3000';

/**
 * GET HOST EVENTS
 * @route GET /api/host/events?page=&perPage=&type=
 * @description Get events by host with pagination and filtering
 * @access Host/Admin only
 * @query {number} [page=1] - Page number
 * @query {number} [perPage=2] - Items per page
 * @query {string} [type] - Filter by 'upcoming' or 'past'
 * @returns {object} - Paginated host events
 */
exports.getHostEvents = (req, res, next) => {
  if (req.userRole !== 'host') {
    const error = new Error(
      'Not authorized. Only hosts can view their events.'
    );
    error.statusCode = 403;
    return next(error);
  }

  eventService
    .getHostEvents(req.userId, req.query)
    .then((result) => {
      res.status(200).json({
        message: 'Fetched events successfully',
        events: result.events,
        totalItems: result.totalItems,
        currentPage: result.currentPage,
        totalPages: result.totalPages,
      });
    })
    .catch(next);
};

/**
 * CREATE EVENT
 * @route POST /api/events
 * @description Create a new event (pending admin approval)
 * @access Host/Admin only
 * @param {Object} req.body - Event creation data
 * @param {string} req.body.title - Event title
 * @param {string} req.body.description - Event description
 * @param {date} req.body.date - Event date
 * @param {date} req.body.startDate - Start date
 * @param {date} req.body.endDate - End date
 * @param {string} req.body.time - Event time
 * @param {number} req.body.capacity - Maximum capacity
 * @param {string} req.body.location - Event location
 * @param {string} req.body.hall - Hall ID (optional)
 * @param {string} req.body.category - Category ID (optional)
 * @param {file} req.file - Event image (optional)
 * @param {string} req.body.imageUrl - External image URL (optional)
 * @returns {object} - Created event with status 'pending'
 */
exports.createEvent = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed, entered data is incorrect');
    error.statusCode = 422;
    throw error;
  }

  // Handle image upload or URL
  let imageUrlPromise;

  if (req.file) {
    // Convert uploaded file to base64 and upload to external service
    const base64Image = `data:${req.file.mimetype};base64,${req.file.buffer.toString(
      'base64'
    )}`;
    imageUrlPromise = ImageUploadService.uploadImage(base64Image);
  } else if (req.body.imageUrl) {
    // Use provided URL directly
    imageUrlPromise = Promise.resolve({
      success: true,
      url: req.body.imageUrl,
    });
  } else {
    // Use default image
    imageUrlPromise = Promise.resolve({
      success: true,
      url: eventService.getDefaultImageUrl(),
      isDefault: true,
    });
  }

  imageUrlPromise
    .then((imageResult) => {
      if (!imageResult.success) {
        const error = new Error(
          'Failed to upload image: ' + imageResult.error
        );
        error.statusCode = 422;
        throw error;
      }

      const createResult = eventService.createEvent(
        {
          title: req.body.title,
          description: req.body.description,
          date: req.body.date,
          startDate: req.body.startDate,
          endDate: req.body.endDate,
          time: req.body.time,
          capacity: req.body.capacity,
          location: req.body.location,
          hall: req.body.hall,
          category: req.body.category,
          price: req.body.price || 0,
          image: imageResult, // service reads image.url
        },
        req.userId
      );

      return createResult;
    })
    .then((event) => {
      res.status(201).json({
        message: 'Event created successfully! Pending admin approval.',
        event,
      });
    })
    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

/**
 * GET SINGLE EVENT BY ID
 * @route GET /api/events/:eventId
 * @description Get event details by ID
 * @access Public (event must be approved) or Host/Admin
 * @param {string} req.params.eventId - Event ID
 * @returns {object} - Event details
 */
exports.getHostEvent = (req, res, next) => {
  eventService
    .getEventById(req.params.eventId, req.userId, req.userRole)
    .then((event) => {
      res.status(200).json({ message: 'Event fetched!', event });
    })
    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

/**
 * UPDATE EVENT
 * @route PUT /api/events/:eventId
 * @description Update an event
 * @access Host/Admin only
 * @param {string} req.params.eventId - Event ID
 * @param {Object} req.body - Fields to update
 * @returns {object} - Updated event
 */
exports.updateEvent = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed, entered data is incorrect');
      error.statusCode = 422;
      error.data = errors.array();
      throw error;
    }

    // A new image may arrive as an uploaded file (multipart) or as a URL.
    let imageUrl = req.body.imageUrl;
    if (req.file) {
      const base64Image = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
      const upload = await ImageUploadService.uploadImage(base64Image);
      if (!upload.success) {
        const error = new Error('Failed to upload image: ' + upload.error);
        error.statusCode = 422;
        throw error;
      }
      imageUrl = upload.url;
    }

    const event = await eventService.updateEvent(
      req.params.eventId,
      {
        title: req.body.title,
        description: req.body.description,
        date: req.body.date,
        startDate: req.body.startDate,
        endDate: req.body.endDate,
        time: req.body.time,
        capacity: req.body.capacity,
        location: req.body.location,
        price: req.body.price,
        hall: req.body.hall,
        category: req.body.category,
        imageUrl,
      },
      req.userId,
      req.userRole
    );

    res.status(200).json({ message: 'Event updated successfully.', event });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

/**
 * DELETE EVENT
 * @route DELETE /api/events/:eventId
 * @description Delete an event and process refunds if applicable
 * @access Host/Admin only
 * @param {string} req.params.eventId - Event ID
 * @returns {object} - Deletion confirmation
 */
exports.deleteEvent = (req, res, next) => {
  eventService
    .deleteEvent(req.params.eventId, req.userId, req.userRole)
    .then((result) => {
      res.status(200).json(result);
    })
    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

/**
 * GET ALL APPROVED EVENTS (PUBLIC)
 * @route GET /api/events/approved?page=&perPage=&type=
 * @description Get paginated list of approved events for public consumption
 * @access Public
 * @query {number} [page=1] - Page number
 * @query {number} [perPage=10] - Items per page
 * @query {string} [type] - Filter by 'upcoming' or 'past'
 * @returns {object} - Paginated approved events
 */
exports.getAllApprovedEvents = (req, res, next) => {
  eventService
    .getAllApprovedEvents(req.query)
    .then((result) => {
      res.status(200).json({
        message: 'Fetched public events successfully',
        events: result.events,
        totalItems: result.totalItems,
        currentPage: result.currentPage,
        totalPages: result.totalPages,
      });
    })
    .catch(next);
};

/**
 * GET ALL EVENTS (ADMIN)
 * @route GET /admin/events?page=&perPage=&type=
 * @description All events regardless of status, paginated
 * @access Admin only
 */
exports.getAllEvents = async (req, res, next) => {
  try {
    if (req.userRole !== 'admin') {
      const error = new Error('Not authorized. Only admins can view all events.');
      error.statusCode = 403;
      throw error;
    }

    const currentPage = parseInt(req.query.page) || 1;
    const perPage = parseInt(req.query.perPage) || 10;
    const now = new Date();
    const filter = {};
    if (req.query.type === 'upcoming') filter.endDate = { $gte: now };
    else if (req.query.type === 'past') filter.endDate = { $lt: now };

    const [totalItems, events] = await Promise.all([
      Event.countDocuments(filter),
      Event.find(filter)
        .populate('hall', 'name location capacity')
        .populate('category', 'name')
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * perPage)
        .limit(perPage),
    ]);

    res.status(200).json({
      message: 'Fetched events successfully',
      events,
      totalItems,
      currentPage,
      totalPages: Math.ceil(totalItems / perPage),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET SINGLE EVENT (ADMIN)
 * @route GET /admin/events/:eventId
 * @access Admin only
 */
exports.getSingleEvent = async (req, res, next) => {
  try {
    if (req.userRole !== 'admin') {
      const error = new Error('Not authorized. Only admins can view event details.');
      error.statusCode = 403;
      throw error;
    }

    const event = await Event.findById(req.params.eventId)
      .populate('hall', 'name location capacity')
      .populate('category', 'name');

    if (!event) {
      const error = new Error('Event not found');
      error.statusCode = 404;
      throw error;
    }

    res.status(200).json({ message: 'Event fetched successfully', event });
  } catch (err) {
    next(err);
  }
};

/**
 * GET SINGLE APPROVED EVENT
 * @route GET /api/events/approved/:eventId
 * @description Get a single approved event by ID
 * @access Public
 * @param {string} req.params.eventId - Event ID
 * @returns {object} - Event details if approved
 */
exports.getSingleApprovedEvent = (req, res, next) => {
  eventService
    .getSingleApprovedEvent(req.params.eventId)
    .then((event) => {
      res.status(200).json({ message: 'Event fetched successfully', event });
    })
    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

/**
 * GET INVOICE FOR EVENT REGISTRATION
 * @route GET /api/events/:eventId/invoice
 * @description Generate PDF invoice for event registration
 * @access User only
 * @param {string} req.params.eventId - Event ID
 * @returns {object} - Invoice generation status
 */
exports.getInvoice = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.data = errors.array();
    return next(error);
  }

  eventService
    .generateInvoice(req.params.eventId, req.userId, req.userRole)
    .then((result) => {
      if (result.message.includes('Invoice generated')) {
        // Read the generated PDF file and send it
        const path = require('path');
        const fs = require('fs');
        const invoicePath = path.join('data', 'invoices', result.invoiceName);

        if (fs.existsSync(invoicePath)) {
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader(
            'Content-Disposition',
            `inline; filename="${result.invoiceName}"`
          );
          res.sendFile(invoicePath);
        } else {
          const error = new Error('Invoice file not found');
          error.statusCode = 500;
          throw error;
        }
      } else {
        res.status(result.statusCode || 500).json(result);
      }
    })
    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};
/**
 * POST /host/events/:eventId/check-in   body: { code }
 * Host (of this event) or admin checks a ticket in at the door. A ticket works once.
 */
exports.checkInTicket = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed');
      error.statusCode = 422;
      error.data = errors.array();
      throw error;
    }
    if (!['host', 'admin'].includes(req.userRole)) {
      const error = new Error('Only hosts and admins can check in attendees');
      error.statusCode = 403;
      throw error;
    }
    const result = await ticketService.checkIn(req.params.eventId, req.body.code, {
      id: req.userId,
      role: req.userRole,
    });
    res.status(200).json({ message: 'Checked in', ...result });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

/** GET /host/events/:eventId/attendance */
exports.getAttendance = async (req, res, next) => {
  try {
    if (!['host', 'admin'].includes(req.userRole)) {
      const error = new Error('Only hosts and admins can view attendance');
      error.statusCode = 403;
      throw error;
    }
    const counts = await ticketService.attendance(req.params.eventId, { id: req.userId, role: req.userRole });
    res.status(200).json(counts);
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};
