const express = require('express');
const { body, param } = require('express-validator');

const userController = require('../controllers/user.controller');

const isAuth = require('../middleware/is-auth');

const router = express.Router();

// POST /users/me/events/:eventId/register
router.post(
  '/me/events/:eventId/register',
  isAuth,
  [param('eventId').isMongoId().withMessage('Invalid event ID')],
  userController.registerForEvent
);

// POST /users/me/events/:eventId/confirm
router.post(
  '/me/events/:eventId/confirm',
  isAuth,
  [
    param('eventId').isMongoId().withMessage('Invalid event ID'),
    // Stripe Checkout Session id from the success URL (?session_id=cs_...).
    // The session is verified server-side with Stripe; nothing else from the client is trusted.
    body('sessionId')
      .isString()
      .matches(/^cs_[A-Za-z0-9_]+$/)
      .withMessage('A valid Stripe checkout sessionId is required'),
  ],
  userController.confirmRegistration
);

// DELETE /user/me/events/:eventId/unregister
router.delete(
  '/me/events/:eventId/unregister',
  isAuth,
  [param('eventId').isMongoId().withMessage('Invalid event ID')],
  userController.unregisterForEvent
);

// GET /users/me/registered-events?page=1&perPage=5&type=upcoming
router.get(
  '/me/registered-events',
  isAuth, // Auth middleware that populates req.userId and req.userRole
  userController.getUserRegisteredEvents
);

// GET /users/me/registered-events/:eventId
router.get(
  '/me/registered-events/:eventId',
  isAuth,
  userController.getUserRegisteredEvent
);

const eventIdParam = [param('eventId').isMongoId().withMessage('Invalid event ID')];

// GET /users/me/events/:eventId/status - registration, ticket and waitlist state
router.get('/me/events/:eventId/status', isAuth, eventIdParam, userController.getMyEventStatus);

// POST /users/me/events/:eventId/waitlist - join the waitlist of a full event
router.post('/me/events/:eventId/waitlist', isAuth, eventIdParam, userController.joinWaitlist);

// DELETE /users/me/events/:eventId/waitlist - leave the waitlist
router.delete('/me/events/:eventId/waitlist', isAuth, eventIdParam, userController.leaveWaitlist);

// GET /users/me/events/:eventId/invoice - invoice data for the printable invoice page
router.get('/me/events/:eventId/invoice', isAuth, eventIdParam, userController.getMyInvoice);

module.exports = router;
