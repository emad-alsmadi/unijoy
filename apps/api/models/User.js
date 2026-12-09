const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['user', 'host', 'admin'],
      default: 'user',
      required: true,
    },
    profileInfo: {
      type: String,
    },
    hostStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    registeredEvents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
      },
    ],
    createdEvents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
      },
    ],
    hostCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HostCategory',
    },
    resetToken: String,
    resetTokenExpiration: Date,
    // Bumped to invalidate EVERY session of the user at once (logout from all
    // devices, password reset, host approval revoked). Tokens carry it as `tv`.
    tokenVersion: { type: Number, default: 0 },
    // Set when a profile picture exists (stored in the Avatar collection); used as a cache key.
    avatarUpdatedAt: { type: Date, default: null },
    // Email verification. New sign-ups start with `false`; accounts created before
    // this existed have no value and are treated as verified (see isEmailVerified).
    emailVerified: { type: Boolean },
    emailVerificationToken: String, // sha256 of the emailed token
    emailVerificationExpires: Date,
    emailVerificationSentAt: Date, // resend cooldown
  },
  { timestamps: true }
);

// Add strategic indexes for query performance
userSchema.index({ role: 1, hostStatus: 1 });
userSchema.index({ registeredEvents: 1 });

module.exports = mongoose.model('User', userSchema);
