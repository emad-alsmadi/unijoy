const Joi = require('joi');

/**
 * Validation schemas for unijoy API profiles
 */

/**
 * Update user profile
 * @param {object} obj - Profile update data
 * @returns {object} - Joi validation result
 */
const validateUpdateProfile = (obj) => {
  const schema = Joi.object({
    displayName: Joi.string().min(2).max(50),
    bio: Joi.string().trim().max(500),
    avatar: Joi.string().uri(),
    coverImage: Joi.string().uri(),
    website: Joi.string().uri().allow(''),
    socialLinks: Joi.object({
      facebook: Joi.string().uri().allow(''),
      twitter: Joi.string().uri().allow(''),
      instagram: Joi.string().uri().allow(''),
      linkedin: Joi.string().uri().allow(''),
    }).default({}),
    themePreferences: Joi.object({
      colorScheme: Joi.string().valid('light', 'dark', 'auto'),
      fontSize: Joi.string().valid('small', 'medium', 'large'),
    }).default({}),
    notificationPreferences: Joi.object({
      emailNotifications: Joi.boolean().default(true),
      pushNotifications: Joi.boolean().default(true),
      marketingEmails: Joi.boolean().default(false),
    }).default({}),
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
    currentPassword: Joi.string().min(6).required(),
    newPassword: Joi.string().min(6).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{6,}$')),
  });
  return schema.validate(obj);
};

/**
 * Update notification preferences
 * @param {object} obj - Notification preferences
 * @returns {object} - Joi validation result
 */
const validateNotificationPreferences = (obj) => {
  const schema = Joi.object({
    emailNotifications: Joi.boolean(),
    pushNotifications: Joi.boolean(),
    marketingEmails: Joi.boolean(),
  });
  return schema.validate(obj);
};

module.exports = {
  validateUpdateProfile,
  validateChangePassword,
  validateNotificationPreferences,
};