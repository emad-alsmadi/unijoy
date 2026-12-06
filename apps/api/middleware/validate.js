const Joi = require('joi');

/**
 * Schema definitions for unijoy API validation
 */
const schemas = {
  // Authentication validation
  login: Joi.object({
    email: Joi.string().required().email().lowercase(),
    password: Joi.string().required().min(6),
  }),

  register: Joi.object({
    name: Joi.string().min(2).max(50).required(),
    email: Joi.string().required().email().lowercase(),
    password: Joi.string().required().min(6),
    role: Joi.string().valid('user', 'moderator', 'admin'),
  }),

  // Profile validation
  updateProfile: Joi.object({
    name: Joi.string().min(2).max(50),
    email: Joi.string().email().lowercase(),
    phone: Joi.string().pattern(/^[0-9]{10,15}$/),
  }),

  // Password change validation
  changePassword: Joi.object({
    oldPassword: Joi.string().required().min(6),
    newPassword: Joi.string().required().min(6).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{6,}$')),
  }),

  // Event validation
  createEvent: Joi.object({
    title: Joi.string().required().min(3).max(100),
    description: Joi.string().min(10).max(500),
    date: Joi.date().iso().required(),
    location: Joi.string().min(3).max(200),
    capacity: Joi.number().integer().min(1),
  }),

  // Hall validation
  createHall: Joi.object({
    name: Joi.string().required().min(3).max(50),
    capacity: Joi.number().integer().min(1),
    features: Joi.array().items(Joi.string()),
  }),

  // User registration (admin)
  adminRegister: Joi.object({
    email: Joi.string().required().email(),
    password: Joi.string().required().min(6),
    role: Joi.string().valid('user', 'moderator', 'admin'),
    name: Joi.string().min(2).max(50),
  }),
};

/**
 * Validation middleware factory
 * @param {string} schemaName - Name of the schema to validate against
 * @param {object} [options] - Additional options
 * @returns {function} - Express middleware
 */
const validate = (schemaName, options = {}) => {
  const schema = schemas[schemaName];
  if (!schema) {
    throw new Error(`Validation schema '${schemaName}' not found`);
  }

  const { abortEarly = false, stripUnknown = true } = options;

  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly,
      stripUnknown,
    });

    if (error) {
      const messages = error.details.map((detail) => detail.message).join(', ');
      return res.status(400).json({
        success: false,
        message: `Validation error: ${messages}`,
        error: 'VALIDATION_ERROR',
      });
    }

    // Replace req.body with validated/cleaned value
    req.body = value;
    next();
  };
};

/**
 * Aliases for common validation types
 */
const validateLogin = validate('login');
const validateRegister = validate('register');
const validateUpdateProfile = validate('updateProfile');
const validateChangePassword = validate('changePassword');
const validateCreateEvent = validate('createEvent');
const validateCreateHall = validate('createHall');
const validateAdminRegister = validate('adminRegister');

module.exports = {
  validate,
  schemas,
  validateLogin,
  validateRegister,
  validateUpdateProfile,
  validateChangePassword,
  validateCreateEvent,
  validateCreateHall,
  validateAdminRegister,
};