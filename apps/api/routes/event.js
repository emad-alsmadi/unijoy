const express = require('express');
const { param } = require('express-validator');

const isAuth = require('../middleware/is-auth');

const eventController = require('../controllers/event.controller');

const router = express.Router();

// Public routes for events
// GET /events?page=1&perPage=10&type=upcoming  - get all approved events
router.get('/', eventController.getAllApprovedEvents);

// GET /events/:eventId - get a single approved event
router.get(
  '/:eventId',
  [param('eventId').isMongoId().withMessage('Invalid event ID')],
  eventController.getSingleApprovedEvent
);

// GET /events/:eventId/invoice
router.get(
  '/:eventId/invoice',
  isAuth,
  [param('eventId').isMongoId().withMessage('Invalid event ID')],
  eventController.getInvoice
);

module.exports = router;
