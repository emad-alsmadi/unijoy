/**
 * Stripe webhook (mounted in app.cjs with express.raw so the signature can be verified).
 *
 * Registrations for paid events are granted here (or by POST /users/me/events/:id/confirm),
 * always through paymentService.fulfillCheckoutSession, which is idempotent.
 */
const logger = require('../utils/loggers/winston');
const paymentService = require('../services/paymentService');

const webhookHandler = async (req, res) => {
  const stripe = paymentService.stripe;
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(503).json({ message: 'Stripe webhook is not configured' });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    logger.warn(`Stripe webhook signature verification failed: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        const result = await paymentService.fulfillCheckoutSession(event.data.object);
        logger.info(`Stripe ${event.type} ${event.data.object.id}: ${result.status}`);
        break;
      }

      case 'checkout.session.expired':
        await paymentService.expireCheckoutSession(event.data.object.id);
        break;

      default:
        // Not used by this app; acknowledge so Stripe stops retrying.
        break;
    }
  } catch (err) {
    if (err.statusCode && err.statusCode < 500) {
      // Permanent problem (e.g. a session not created by this app): retrying won't help.
      logger.warn(`Stripe webhook ${event.type} ignored: ${err.message}`);
      return res.json({ received: true });
    }
    // Non-2xx makes Stripe retry later, which is what we want for transient failures.
    logger.error(`Stripe webhook ${event.type} failed: ${err.stack || err.message}`);
    return res.status(500).json({ message: 'Webhook processing failed' });
  }

  res.json({ received: true });
};

module.exports = webhookHandler;
