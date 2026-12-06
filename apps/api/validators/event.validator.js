const Joi = require('joi');

/**
 * Validation schemas for unijoy API events
 * Adapted from TrendVaulta product/category patterns
 */

/**
 * Create an event
 * @param {object} obj - Event creation data
 * @returns {object} - Joi validation result
 */
const validateCreateEvent = (obj) => {
  const schema = Joi.object({
    title: Joi.string().min(3).max(100).required(),
    description: Joi.string().min(10).max(500).required(),
    date: Joi.date().iso().required(),
    location: Joi.string().min(3).max(200),
    capacity: Joi.number().integer().min(1),
    price: Joi.number().min(0),
    currency: Joi.string().alphanum().max(3),
    isFree: Joi.boolean().default(false),
    type: Joi.string().valid('online', 'offline', 'hybrid'),
    tags: Joi.array().items(Joi.string()),
  });
  return schema.validate(obj);
};

/**
 * Update an event
 * @param {object} obj - Event update data
 * @returns {object} - Joi validation result
 */
const validateUpdateEvent = (obj) => {
  const schema = Joi.object({
    title: Joi.string().min(3).max(100),
    description: Joi.string().min(10).max(500),
    date: Joi.date().iso(),
    location: Joi.string().min(3).max(200),
    capacity: Joi.number().integer().min(1),
    isFree: Joi.boolean(),
    type: Joi.string().valid('online', 'offline', 'hybrid'),
  });
  return schema.validate(obj);
};

/**
 * Register for an event
 * @param {object} obj - Event registration data
 * @returns {object} - Joi validation result
 */
const validateRegisterForEvent = (obj) => {
  const schema = Joi.object({
    participantName: Joi.string().min(2).max(100).required(),
    participantEmail: Joi.string().required().email().lowercase(),
    partySize: Joi.number().integer().min(1).default(1),
    notes: Joi.string().trim().max(500).allow(''),
  });
  return schema.validate(obj);
};

/**
 * Check in for an event
 * @param {object} obj - Event check-in data
 * @returns {object} - Joi validation result
 */
const validateEventCheckIn = (obj) => {
  const schema = Joi.object({
    ticketId: Joi.string().required(),
    verified: Joi.boolean().default(true),
    notes: Joi.string().trim().max(200).allow(''),
  });
  return schema.validate(obj);
};

/**
 * Validate event filter/query parameters
 * @param {object} obj - Query parameters
 * @returns {object} - Joi validation result
 */
const validateEventFilters = (obj) => {
  const schema = Joi.object({
    type: Joi.string().valid('online', 'offline', 'hybrid'),
    isFree: Joi.boolean(),
    startDate: Joi.date().iso(),
    endDate: Joi.date().iso(),
    tags: Joi.array().items(Joi.string()),
    search: Joi.string().min(1).max(100),
  });
  return schema.validate(obj);
};

module.exports = {
  validateCreateEvent,
  validateUpdateEvent,
  validateRegisterForEvent,
  validateEventCheckIn,
  validateEventFilters,
};