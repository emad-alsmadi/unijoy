const Joi = require('joi');

/**
 * Validation schemas for unijoy API users
 * Adapted from TrendVaulta patterns with unijoy's simpler structure
 */

/**
 * Register a new user
 * @param {object} obj - Registration data
 * @returns {object} - Joi validation result
 */
const validateRegister = (obj) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(50).required(),
    email: Joi.string().required().email().lowercase(),
    password: Joi.string().min(6).max(128).required(),
    role: Joi.string().valid('user', 'moderator', 'admin'),
  });
  return schema.validate(obj);
};

/**
 * Login a user
 * @param {object} obj - Login data
 * @returns {object} - Joi validation result
 */
const validateLogin = (obj) => {
  const schema = Joi.object({
    email: Joi.string().required().email().lowercase(),
    password: Joi.string().min(6).required(),
  });
  return schema.validate(obj);
};

/**
 * Update user profile
 * @param {object} obj - Profile update data
 * @returns {object} - Joi validation result
 */
const validateUpdateProfile = (obj) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(50),
    email: Joi.string().email().lowercase(),
    phone: Joi.string().pattern(/^[0-9]{10,15}$/),
  });
  return schema.validate(obj);
};

/**
 * Change password
 * @param {object} obj - Password change data
 * @returns {object} - Joi validation result
 */
const validateChangePassword = (obj) => {
  const schema = Joi.object({
    oldPassword: Joi.string().min(6).required(),
    newPassword: Joi.string().min(6).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{6,}$')),
  });
  return schema.validate(obj);
};

/**
 * Forgot password - request reset link
 * @param {object} obj - Forgot password data
 * @returns {object} - Joi validation result
 */
const validateForgotPassword = (obj) => {
  const schema = Joi.object({
    email: Joi.string().required().email().lowercase(),
  });
  return schema.validate(obj);
};

/**
 * Reset password with token
 * @param {object} obj - Reset password data
 * @returns {object} - Joi validation result
 */
const validateResetPassword = (obj) => {
  const schema = Joi.object({
    token: Joi.string().required(),
    newPassword: Joi.string().min(6).required(),
  });
  return schema.validate(obj);
};

module.exports = {
  validateRegister,
  validateLogin,
  validateUpdateProfile,
  validateChangePassword,
  validateForgotPassword,
  validateResetPassword,
};