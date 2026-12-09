const { body } = require('express-validator');

/**
 * Strong-password rules shared by sign-up, password reset and password change.
 * Keep in sync with apps/website/lib/validation/passwordSchema.ts
 */
const strongPassword = (field = 'password') =>
  body(field)
    .isString()
    .withMessage('Password is required')
    .bail()
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters long')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number')
    .matches(/[^A-Za-z0-9]/)
    .withMessage('Password must contain at least one special character');

module.exports = { strongPassword };
