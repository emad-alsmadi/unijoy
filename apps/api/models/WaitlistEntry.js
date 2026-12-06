const mongoose = require('mongoose');
const Schema = mongoose.Schema;

/**
 * A user waiting for a seat in a full event (first come, first served).
 *  waiting  -> in line
 *  notified -> a seat opened on a paid event and the user was emailed to book it
 *  promoted -> the user got a seat (auto-registered on free events, or booked)
 *  left     -> the user left the waitlist
 */
const waitlistEntrySchema = new Schema(
  {
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['waiting', 'notified', 'promoted', 'left'],
      default: 'waiting',
    },
    joinedAt: { type: Date, default: Date.now },
    notifiedAt: { type: Date },
  },
  { timestamps: true }
);

waitlistEntrySchema.index({ event: 1, user: 1 }, { unique: true });
waitlistEntrySchema.index({ event: 1, status: 1, joinedAt: 1 });

module.exports = mongoose.model('WaitlistEntry', waitlistEntrySchema);
