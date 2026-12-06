const mongoose = require('mongoose');
const Schema = mongoose.Schema;

/**
 * One ticket per (event, user) registration. The code is shown as a QR code /
 * typed in at the door; check-in flips status to "checked_in" exactly once.
 */
const ticketSchema = new Schema(
  {
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    code: { type: String, required: true },
    status: {
      type: String,
      enum: ['valid', 'checked_in', 'cancelled'],
      default: 'valid',
    },
    checkedInAt: { type: Date },
    checkedInBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

ticketSchema.index({ event: 1, user: 1 }, { unique: true });
ticketSchema.index({ code: 1 }, { unique: true });

module.exports = mongoose.model('Ticket', ticketSchema);
