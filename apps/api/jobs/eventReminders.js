/**
 * Email attendees a reminder ~24h before their event starts.
 *
 * Runs every hour (started from app.cjs). Each event is claimed atomically via
 * `reminderSentAt`, so a reminder is sent once even if several instances run.
 */
const cron = require('node-cron');
const Event = require('../models/Event');
const notificationService = require('../services/notificationService');
const logger = require('../utils/loggers/winston');

const WINDOW_HOURS = Number(process.env.REMINDER_WINDOW_HOURS) || 24;

/** @returns {Promise<number>} number of events whose attendees were reminded */
async function sendDueReminders(now = new Date()) {
  const until = new Date(now.getTime() + WINDOW_HOURS * 60 * 60 * 1000);
  const due = await Event.find({
    status: 'approved',
    reminderSentAt: null, // missing or null
    startDate: { $gt: now, $lte: until },
    'registeredUsers.0': { $exists: true },
  }).select('_id');

  let sent = 0;
  for (const { _id } of due) {
    // Claim the event first: only one runner sends its reminders.
    const claimed = await Event.findOneAndUpdate(
      { _id, reminderSentAt: null },
      { $set: { reminderSentAt: now } },
      { new: true }
    ).populate('registeredUsers', 'name email');
    if (!claimed) continue;

    for (const user of claimed.registeredUsers) {
      notificationService.eventReminder(user, claimed);
    }
    sent += 1;
  }
  return sent;
}

let task = null;
function start() {
  if (task) return task;
  task = cron.schedule('15 * * * *', () => {
    sendDueReminders()
      .then((n) => n && logger.info(`Event reminders sent for ${n} event(s)`))
      .catch((err) => logger.error(`Event reminder job failed: ${err.stack || err.message}`));
  });
  return task;
}

module.exports = { sendDueReminders, start };
