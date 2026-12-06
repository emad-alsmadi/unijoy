const express = require('express');
const { param } = require('express-validator');

const isAuth = require('../middleware/is-auth');
const reportController = require('../controllers/report.controller');

const router = express.Router();

// GET /reports/event/:eventId
router.get(
  '/event/:eventId',
  isAuth,
  [param('eventId').isMongoId().withMessage('Invalid event ID')],
  reportController.generateEventReport
);

module.exports = router;
