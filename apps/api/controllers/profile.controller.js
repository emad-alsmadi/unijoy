const fs = require('fs');
const path = require('path');

const { validationResult } = require('express-validator');

const User = require('../models/User');
const HostCategory = require('../models/HostCategory');

const PRIVATE_FIELDS =
  '-password -resetToken -resetTokenExpiration -tokenVersion -emailVerificationToken -emailVerificationExpires -emailVerificationSentAt';
const bcrypt = require('bcryptjs');
const emailVerificationService = require('../services/emailVerificationService');

exports.getProfile = (req, res, next) => {
  const userId = req.userId;

  User.findById(userId)
    .select(PRIVATE_FIELDS) // never send password hash, reset token or session version
    .populate('hostCategory', 'name')
    .then((user) => {
      if (!user) {
        const error = new Error('User not found.');
        error.statusCode = 404;
        throw error;
      }
      res.status(200).json({ message: 'Profile fetched', user });
    })
    .catch((err) => {
      if (!err.statusCode) err.statusCode = 500;
      next(err);
    });
};

exports.updateProfile = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.data = errors.array();
    return next(error);
  }
  const userId = req.userId;
  const userRole = req.userRole;

  // Build update data based on role
  let updateData = {
    name: req.body.name,
    email: req.body.email,
  };

  try {
    if (userRole === 'host') {
      updateData.profileInfo = req.body.profileInfo;

      // Map hostCategory name to its ObjectId if provided
      if (
        typeof req.body.hostCategory === 'string' &&
        req.body.hostCategory.trim().length > 0
      ) {
        const category = await HostCategory.findOne({
          name: req.body.hostCategory.trim(),
        });
        if (!category) {
          const error = new Error('Invalid host category name');
          error.statusCode = 404;
          throw error;
        }
        updateData.hostCategory = category._id;
      }
    }

    // For users and admins, only name and email updated here

    // Changing the email: confirm with the current password, refuse an address that
    // is taken, and require verification of the new address (otherwise anyone could
    // verify one address and then switch to an address they do not own).
    const current = await User.findById(userId).select('email password');
    if (!current) {
      const error = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }
    const emailChanged = Boolean(updateData.email) && updateData.email !== current.email;
    if (emailChanged) {
      const ok =
        typeof req.body.currentPassword === 'string' &&
        (await bcrypt.compare(req.body.currentPassword, current.password));
      if (!ok) {
        // 400, not 401: the website treats 401 as "session ended".
        const error = new Error('Enter your current password to change your email address.');
        error.statusCode = 400;
        throw error;
      }
      if (await User.exists({ email: updateData.email, _id: { $ne: userId } })) {
        const error = new Error('This email address is already in use.');
        error.statusCode = 409;
        throw error;
      }
    } else {
      delete updateData.email;
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true }
    )
      .select(PRIVATE_FIELDS)
      .populate('hostCategory', 'name');

    if (!updatedUser) {
      const error = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }

    if (emailChanged) {
      // The new address must be confirmed before the next sign-in.
      const doc = await User.findById(userId);
      await emailVerificationService.startVerification(doc);
      updatedUser.emailVerified = false;
    }

    res.status(200).json({
      message: emailChanged
        ? 'Profile updated. We sent a link to your new email address: confirm it before your next sign-in.'
        : 'Profile updated successfully',
      user: updatedUser,
      emailVerificationRequired: emailChanged,
    });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

// ------------------------------------------------------------------ account management

const accountService = require('../services/accountService');

const validationFailed = (req) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return null;
  const error = new Error('Validation failed');
  error.statusCode = 422;
  error.data = errors.array();
  return error;
};

// PUT /profile/password  { currentPassword, newPassword }
exports.changePassword = async (req, res, next) => {
  try {
    const invalid = validationFailed(req);
    if (invalid) throw invalid;
    const { token } = await accountService.changePassword(
      req.userId,
      req.body.currentPassword,
      req.body.newPassword
    );
    res.status(200).json({
      message: 'Password changed. Your other devices were signed out.',
      token, // replaces this device's token (the old one was revoked)
    });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

// GET /profile/avatar - the signed-in user's picture (bytes)
exports.getAvatar = async (req, res, next) => {
  try {
    const avatar = await accountService.getAvatar(req.userId);
    res.setHeader('Content-Type', avatar.contentType);
    res.setHeader('Content-Length', avatar.size);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(avatar.data);
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

// PUT /profile/avatar  multipart field "image"
exports.setAvatar = async (req, res, next) => {
  try {
    const result = await accountService.setAvatar(req.userId, req.file);
    res.status(200).json({ message: 'Profile picture updated.', ...result });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

// DELETE /profile/avatar
exports.removeAvatar = async (req, res, next) => {
  try {
    await accountService.removeAvatar(req.userId);
    res.status(200).json({ message: 'Profile picture removed.' });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

// DELETE /profile  { password }
exports.deleteAccount = async (req, res, next) => {
  try {
    const invalid = validationFailed(req);
    if (invalid) throw invalid;
    await accountService.deleteAccount(req.userId, req.body.password);
    res.status(200).json({ message: 'Your account was deleted.' });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};
