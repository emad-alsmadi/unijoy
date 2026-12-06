/**
 * Outgoing email.
 *
 * - Sends through SendGrid SMTP when SENDGRID_API_KEY is set.
 * - Never throws: a failed email is logged and must not break the request
 *   (approval, registration, ...) that triggered it.
 * - Fire-and-forget by default; `flush()` waits for in-flight sends (tests, shutdown).
 * - In tests (NODE_ENV=test, no API key) messages are captured in `outbox`.
 */
const nodemailer = require('nodemailer');
const logger = require('../utils/loggers/winston');

let transporter = null;
const getTransporter = () => {
  if (!process.env.SENDGRID_API_KEY) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      secure: false, // STARTTLS
      auth: { user: 'apikey', pass: process.env.SENDGRID_API_KEY },
    });
  }
  return transporter;
};

const outbox = [];
const pending = new Set();

function sendMail({ to, subject, html, text }) {
  const job = (async () => {
    if (!to) return;
    const t = getTransporter();
    if (!t) {
      if (process.env.NODE_ENV === 'test') {
        outbox.push({ to, subject, html, text });
      } else if (process.env.NODE_ENV === 'production') {
        logger.warn(`SENDGRID_API_KEY not set: email "${subject}" was not sent`);
      } else {
        logger.info(`[email disabled] to=${to} subject="${subject}"`);
      }
      return;
    }
    await t.sendMail({
      from: process.env.FROM_EMAIL || 'no-reply@unijoy.app',
      to,
      subject,
      html,
      text,
    });
  })().catch((err) => {
    logger.error(`Email "${subject}" to ${to} failed: ${err.message}`);
  });

  pending.add(job);
  job.finally(() => pending.delete(job));
  return job;
}

/** Wait until every email queued so far has been handed to the transport. */
const flush = () => Promise.all([...pending]);

module.exports = { sendMail, flush, outbox };
