const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const paymentSchema = new Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  stripeSessionId: { type: String }, // Stripe checkout session ID
  stripePaymentIntentId: { type: String }, // Stripe PaymentIntent ID (after payment success)
  amount: { type: Number, required: true }, // Payment amount in DOLLARS (Stripe gets Math.round(amount * 100))
  status: {
    type: String,
    // expired = Checkout Session abandoned / timed out without payment
    enum: ['pending', 'completed', 'refunded', 'expired'],
    default: 'pending',
  }, // Payment status
  createdAt: { type: Date, default: Date.now },
});

// Add strategic indexes for query performance
paymentSchema.index({ user: 1, event: 1, status: 1 });
paymentSchema.index({ stripeSessionId: 1 }, { unique: true });

module.exports = mongoose.model('Payment', paymentSchema);
