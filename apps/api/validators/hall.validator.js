const Joi = require('joi');

/**
 * Validation schemas for unijoy API halls
 * Adapted from TrendVaulta product/zone patterns
 */

/**
 * Create a hall
 * @param {object} obj - Hall creation data
 * @returns {object} - Joi validation result
 */
const validateCreateHall = (obj) => {
  const schema = Joi.object({
    name: Joi.string().min(3).max(100).required(),
    capacity: Joi.number().integer().min(1).required(),
    features: Joi.array().items(Joi.string()),
    description: Joi.string().trim().max(500).allow(''),
    location: Joi.string().trim(),
    equipment: Joi.array().items(Joi.string()),
    isActive: Joi.boolean().default(true),
    sortOrder: Joi.number().default(0),
  });
  return schema.validate(obj);
};

/**
 * Update a hall
 * @param {object} obj - Hall update data
 * @returns {object} - Joi validation result
 */
const validateUpdateHall = (obj) => {
  const schema = Joi.object({
    name: Joi.string().min(3).max(100),
    capacity: Joi.number().integer().min(1),
    features: Joi.array().items(Joi.string()),
    description: Joi.string().trim().max(500).allow(''),
    location: Joi.string().trim(),
    equipment: Joi.array().items(Joi.string()),
    isActive: Joi.boolean(),
    sortOrder: Joi.number(),
  });
  return schema.validate(obj);
};

/**
 * Validate hall filter/query parameters
 * @param {object} obj - Query parameters
 * @returns {object} - Joi validation result
 */
const validateHallFilters = (obj) => {
  const schema = Joi.object({
    isActive: Joi.boolean(),
    minCapacity: Joi.number().integer().min(1),
    maxCapacity: Joi.number().integer().min(1),
    sortOrder: Joi.number(),
  });
  return schema.validate(obj);
};

module.exports = {
  validateCreateHall,
  validateUpdateHall,
  validateHallFilters,
};