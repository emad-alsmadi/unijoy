/**
 * Invoices for paid event registrations.
 *
 * One source of truth (`getInvoice`) feeds both the JSON endpoint used by the
 * website's printable invoice page and the PDF endpoint.
 *
 * Amounts: Payment.amount and Event.price are stored in DOLLARS (Stripe gets cents).
 */
const PDFDocument = require('pdfkit');
const Event = require('../models/Event');
const User = require('../models/User');
const Payment = require('../models/Payment');

const SELLER = () => ({
  name: process.env.INVOICE_SELLER_NAME || 'UniJoy',
  email: process.env.INVOICE_SELLER_EMAIL || process.env.FROM_EMAIL || null,
});

const httpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/** 19.99 -> "19.99" (never divides by 100: amounts are already in dollars). */
const formatAmount = (amount) => (Math.round(Number(amount || 0) * 100) / 100).toFixed(2);

/** Stable, human-readable number: INV-20261206-3F9A1C (date of payment + end of payment id). */
const invoiceNumber = (payment) => {
  const d = new Date(payment.createdAt || Date.now());
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  return `INV-${ymd}-${String(payment._id).slice(-6).toUpperCase()}`;
};

/**
 * Invoice data for the signed-in user's paid registration.
 * Available for completed payments and, as a record, for refunded ones.
 */
async function getInvoice(eventId, userId) {
  const event = await Event.findById(eventId)
    .select('title startDate endDate location price host')
    .populate('host', 'name email');
  if (!event) throw httpError('Event not found', 404);

  if (!event.price || Number(event.price) === 0) {
    throw httpError('This is a free event. No invoice available.', 400);
  }

  const payment = await Payment.findOne({
    user: userId,
    event: eventId,
    status: { $in: ['completed', 'refunded'] },
  }).sort({ createdAt: -1 });
  if (!payment) throw httpError('No payment found for this event', 404);

  const customer = await User.findById(userId).select('name email');

  return {
    invoiceNumber: invoiceNumber(payment),
    issuedAt: payment.createdAt,
    status: payment.status === 'refunded' ? 'refunded' : 'paid',
    currency: 'USD',
    seller: SELLER(),
    customer: { name: customer?.name || '', email: customer?.email || '' },
    event: {
      id: String(event._id),
      title: event.title,
      startDate: event.startDate,
      location: event.location,
      host: event.host ? event.host.name : null,
    },
    lines: [
      {
        description: event.title,
        quantity: 1,
        unitPrice: formatAmount(payment.amount),
        total: formatAmount(payment.amount),
      },
    ],
    total: formatAmount(payment.amount),
    payment: {
      reference: payment.stripePaymentIntentId || String(payment._id),
      method: 'card',
    },
  };
}

/**
 * Render an invoice as PDF into a Buffer (in memory: nothing is written to disk,
 * and the response is only sent once the document is complete).
 *
 * Note: PDF standard fonts have no Arabic glyphs; the website's printable invoice
 * page is the primary (bilingual, RTL-correct) invoice. This PDF is kept for API clients.
 */
function renderInvoicePdf(invoice) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: `Invoice ${invoice.invoiceNumber}` } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const money = (v) => `$${v}`;
    doc.fontSize(22).text(invoice.seller.name, { continued: false });
    doc.moveDown(0.3).fontSize(16).text(invoice.status === 'refunded' ? 'INVOICE (REFUNDED)' : 'INVOICE');
    doc.moveDown();

    doc.fontSize(10);
    doc.text(`Invoice number: ${invoice.invoiceNumber}`);
    doc.text(`Date: ${new Date(invoice.issuedAt).toISOString().slice(0, 10)}`);
    doc.text(`Payment reference: ${invoice.payment.reference}`);
    doc.moveDown();

    doc.fontSize(12).text('Billed to');
    doc.fontSize(10).text(invoice.customer.name).text(invoice.customer.email);
    doc.moveDown();

    doc.fontSize(12).text('Event');
    doc.fontSize(10).text(invoice.event.title);
    doc.text(`Starts: ${new Date(invoice.event.startDate).toISOString().replace('T', ' ').slice(0, 16)} UTC`);
    if (invoice.event.location) doc.text(`Location: ${invoice.event.location}`);
    if (invoice.event.host) doc.text(`Organizer: ${invoice.event.host}`);
    doc.moveDown();

    for (const line of invoice.lines) {
      doc.text(`${line.quantity} x ${line.description}    ${money(line.total)}`);
    }
    doc.moveDown();
    doc.fontSize(14).text(`Total (${invoice.currency}): ${money(invoice.total)}`);
    if (invoice.status === 'refunded') {
      doc.moveDown().fontSize(10).text('This payment has been refunded.');
    }
    doc.end();
  });
}

module.exports = { getInvoice, renderInvoicePdf, formatAmount, invoiceNumber };
