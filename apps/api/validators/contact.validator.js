const Joi = require('joi');

/**
 * Validation schemas for unijoy API contact forms
 */

/**
 * Send a contact message
 * @param {object} obj - Contact form data
 * @returns {object} - Joi validation result
 */
const validateContactForm = (obj) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(80).required(),
    email: Joi.string().required().email().lowercase(),
    subject: Joi.string().min(3).max(120).required(),
    message: Joi.string().min(10).max(2000).required(),
    website: Joi.string().allow('').optional(),
  });
  return schema.validate(obj);
};

/**
 * Update contact message status (admin)
 * @param {object} obj - Status update data
 * @returns {object} - Joi validation result
 */
const validateUpdateContactStatus = (obj) => {
  const CONTACT_STATUSES = ['new', 'read', 'closed'];
  const schema = Joi.object({
    status: Joi.string().valid(...CONTACT_STATUSES).required(),
    staffNote: Joi.string().trim().max(1000).allow(''),
  }).or('status', 'staffNote').messages({ 'object.missing': 'Provide a status or a staff note' });
  return schema.validate(obj);
};

/**
 * Validate contact filter/query parameters
 * @param {object} obj - Query parameters
 * @returns {object} - Joi validation result
 */
const validateContactFilters = (obj) => {
  const CONTACT_STATUSES = ['new', 'read', 'closed'];
  const schema = Joi.object({
    status: Joi.string().valid(...CONTACT_STATUSES),
    dateFrom: Joi.date().iso(),
    dateTo: Joi.date().iso(),
  });
  return schema.validate(obj);
};

module.exports = {
  validateContactForm,
  validateUpdateContactStatus,
  validateContactFilters,
};