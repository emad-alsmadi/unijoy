import { Request, Response, NextFunction } from 'express';
import Event from '../models/Event';
import User from '../models/User';
import Hall from '../models/Hall';
import HallReservation from '../models/HallReservation';
import Payment from '../models/Payment';
import { validationResult } from 'express-validated';
import mongoose from 'mongoose';
import HallResponse from '../types/Hall';
import UserResponse from '../types/User';
import EventResponse from '../types/Event';
import EventService from '../services/eventService';
import { checkReservationConflict } from '../util/conflictChecker';
import { uploadImage, initializeImageUploadService } from '../services/imageUploadService';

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
export const getHostEvents = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (req.userRole !== 'host') {
    const error = new Error(
      'Not authorized. Only hosts can view their events.'
    );
    error.statusCode = 403;
    return next(error);
  }

  const result = eventService.getHostEvents(req.userId, req.query);
  res.status(200).json({
    message: 'Fetched events successfully',
    events: result.events,
    totalItems: result.totalItems,
    currentPage: result.currentPage,
    totalPages: result.totalPages,
  });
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
export const createEvent = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed, entered data is incorrect');
    error.statusCode = 422;
    throw error;
  }

  // Handle image upload or URL (async - returns immediately, processes in background)
  let imageUrlPromise;

  if (req.file) {
    // Fire-and-forget: upload in background, return immediately with default image
    const base64Image = `data:${req.file.mimetype};base64,${req.file.buffer.toString(
      'base64'
    )}`;
    uploadImage(base64Image, req.userId, req.params.eventId)
      .then((imageResult) => {
        if (imageResult.success) {
          // Update event image in database after background processing
          eventService.updateEventImage(req.params.eventId, imageResult.url);
        }
      })
      .catch((err) => {
        logger.error('Image upload background job failed:', err);
      });

    // Continue with event creation using default image immediately
    imageUrlPromise = Promise.resolve({
      success: true,
      url: eventService.getDefaultImageUrl(),
      isDefault: true,
    });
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
    .then((imageResult: { success: boolean; url: string; error?: string }) => {
      if (!imageResult.success) {
        const error = new Error(
          'Failed to upload image: ' + imageResult.error
        );
        error.statusCode = 422;
        throw error;
      }

      const imageUrl = imageResult.url;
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
          image: imageUrl,
        },
        req.userId
      );

      return createResult;
    })
    .then((event: EventResponse) => {
      res.status(201).json({
        message: 'Event created successfully! Pending admin approval.',
        event,
      });
    })
    .catch((err: Error) => {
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
export const getHostEvent = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  eventService
    .getEventById(req.params.eventId, req.userId, req.userRole)
    .then((event: EventResponse) => {
      res.status(200).json({ message: 'Event fetched!', event });
    })
    .catch((err: Error) => {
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
export const updateEvent = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed, entered data is incorrect');
    error.statusCode = 422;
    throw error;
  }

  eventService
    .updateEvent(
      req.params.eventId,
      {
        title: req.body.title,
        description: req.body.description,
        date: req.body.date,
        time: req.body.time,
        capacity: req.body.capacity,
        location: req.body.location,
        price: req.body.price,
        hall: req.body.hall,
        category: req.body.category,
        imageUrl: req.body.imageUrl,
      },
      req.userId,
      req.userRole
    )
    .then((event: EventResponse) => {
      res.status(200).json({
        message: 'Event updated successfully.',
        event,
      });
    })
    .catch((err: Error) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

/**
 * DELETE EVENT
 * @route DELETE /api/events/:eventId
 * @description Delete an event and process refunds if applicable
 * @access Host/Admin only
 * @param {string} req.params.eventId - Event ID
 * @returns {object} - Deletion confirmation
 */
export const deleteEvent = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  eventService
    .deleteEvent(req.params.eventId, req.userId, req.userRole)
    .then((result: any) => {
      res.status(200).json(result);
    })
    .catch((err: Error) => {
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
export const getAllApprovedEvents = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const result = eventService.getAllApprovedEvents(req.query);
  res.status(200).json({
    message: 'Fetched public events successfully',
    events: result.events,
    totalItems: result.totalItems,
  });
};

/**
 * GET SINGLE APPROVED EVENT
 * @route GET /api/events/approved/:eventId
 * @description Get a single approved event by ID
 * @access Public
 * @param {string} req.params.eventId - Event ID
 * @returns {object} - Event details if approved
 */
export const getSingleApprovedEvent = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  eventService
    .getSingleApprovedEvent(req.params.eventId)
    .then((event: EventResponse) => {
      res.status(200).json({ message: 'Event fetched successfully', event });
    })
    .catch((err: Error) => {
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
export const getInvoice = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.data = errors.array();
    return next(error);
  }

  eventService
    .generateInvoice(req.params.eventId, req.userId, req.userRole)
    .then((result: any) => {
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
    .catch((err: Error) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};