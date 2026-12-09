const express = require('express');
const { body } = require('express-validator');
const profileController = require('../controllers/profile.controller');
const isAuth = require('../middleware/is-auth');
const { passwordLimiter } = require('../middleware/rate-limit');
const { strongPassword } = require('../validators/password');

const router = express.Router();

// PUT /profile/password - change password while signed in
router.put(
  '/password',
  isAuth,
  passwordLimiter,
  [
    body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
    strongPassword('newPassword'),
  ],
  profileController.changePassword
);

// Profile picture (stored in our database, served only to its owner)
router.get('/avatar', isAuth, profileController.getAvatar);
router.put('/avatar', isAuth, profileController.setAvatar); // multipart field "image"
router.delete('/avatar', isAuth, profileController.removeAvatar);

// DELETE /profile - delete own account (password confirmation required)
router.delete(
  '/',
  isAuth,
  passwordLimiter,
  [body('password').isString().notEmpty().withMessage('Password is required to delete your account')],
  profileController.deleteAccount
);

// GET /profile
router.get('/', isAuth, profileController.getProfile);

// PUT /profile
router.put(
  '/',
  isAuth,
  [
    body('name')
      .trim()
      .isLength({ min: 2 })
      .withMessage('Name must be at least 2 characters long'),
    body('email')
      .isEmail()
      .withMessage('Please enter a valid email')
      .normalizeEmail(),

    // For host role, additional optional fields validation
    body('profileInfo')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Profile info must be less than 500 characters'),

    body('hostCategory')
      .optional()
      .isString()
      .trim(),
  ],
  profileController.updateProfile
);

module.exports = router;
