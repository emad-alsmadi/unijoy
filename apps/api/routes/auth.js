const express = require('express');
const { body } = require('express-validator');

const authController = require('../controllers/auth.controller');
const isAuth = require('../middleware/is-auth');
const User = require('../models/User');

const router = express.Router();

// Letters in any language (Arabic included), combining marks, digits, spaces and
// the punctuation common in person / organization names. Blocks markup like < > " /.
const NAME_PATTERN = /^[\p{L}\p{M}\p{N} .,'&()-]+$/u;

/**
 * Strong-password rules shared by sign-up and password reset.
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

// POST /auth/signup
router.post(
  '/signup',
  [
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address')
      .bail()
      .normalizeEmail()
      .custom(async (value) => {
        const userDoc = await User.findOne({ email: value });
        if (userDoc) {
          throw new Error('E-Mail exists already, please pick a different one.');
        }
      }),
    strongPassword('password'),
    body('name')
      .trim()
      .isLength({ min: 3, max: 50 })
      .withMessage('Name must be between 3 and 50 characters')
      .bail()
      .matches(NAME_PATTERN)
      .withMessage('Name contains characters that are not allowed'),
    body('role')
      .isIn(['user', 'host'])
      .withMessage('Role must be either user or host'),
    body('hostCategory')
      .if(body('role').equals('host'))
      .notEmpty()
      .withMessage('Host category is required for hosts')
      .bail()
      .isMongoId()
      .withMessage('Invalid host category'),
    body('profileInfo')
      .if(body('role').equals('host'))
      .trim()
      .isLength({ min: 6, max: 500 })
      .withMessage('Profile info is required for hosts (6-500 characters)'),
  ],
  authController.signUp
);

// POST /auth/login
// Only check presence here: the password is compared to the stored hash. Format rules
// must NOT be applied (older accounts were created under different rules).
router.post(
  '/login',
  [
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.')
      .bail()
      .normalizeEmail(),
    body('password').isString().notEmpty().withMessage('Password is required.'),
  ],
  authController.login
);

// POST /auth/reset-password
router.post(
  '/reset-password',
  [
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email')
      .bail()
      .normalizeEmail(), // same normalization as signup, or the lookup misses
  ],
  authController.postReset
);

// POST /auth/new-password
router.post(
  '/new-password',
  [
    strongPassword('password'),
    body('token')
      .isString()
      .isHexadecimal()
      .isLength({ min: 64, max: 64 })
      .withMessage('Invalid or expired reset link'),
  ],
  authController.postNewPassword
);

// POST /auth/logout - revoke the token used for this request (this device only)
router.post('/logout', isAuth, authController.logout);

// POST /auth/logout-all - revoke every session of the user (all devices)
router.post('/logout-all', isAuth, authController.logoutAll);

module.exports = router;
