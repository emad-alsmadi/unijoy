/**
 * Event repository — isolates all MongoDB data access for events.
 *
 * The controller and service layers never call Mongoose directly; they call
 * these methods instead. Query *construction* (match/sort objects)
 * stays in the pure utils under utils/eventQuery.js; this layer only
 * executes them against the database.
 */
const { Event } = require('../models/Event');

/**
 * Find events with pagination, plus total count.
 * @param {object} params
 * @param {object} params.match - Mongoose match filter
 * @param {object} params.sort - Mongoose sort object
 * @param {number} params.skip
 * @param {number} params.limit
 * @returns {Promise<{ events: Array, total: number }>}
 */
async function findEvents({ match, sort, skip, limit }) {
  const [events, total] = await Promise.all([
    Event.find(match)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Event.countDocuments(match),
  ]);
  return { events, total };
}

/**
 * Find a single event by id.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
async function findEventById(id) {
  return Event.findById(id).lean();
}

/**
 * Create a new event document.
 * @param {object} data
 * @returns {Promise<import('mongoose').Document>}
 */
async function createEvent(data) {
  return new Event(data).save();
}

/**
 * Update an event by id.
 * @param {string} id
 * @param {object} updateData
 * @returns {Promise<import('mongoose').Document|null>}
 */
async function updateEvent(id, updateData) {
  return Event.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });
}

/**
 * Soft-deactivate an event (isActive = false).
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
async function deactivateEvent(id) {
  return Event.findByIdAndUpdate(
    id,
    { $set: { isActive: false } },
    { new: true },
  );
}

/**
 * Check whether an event exists by id.
 * @param {string} id
 * @returns {Promise<boolean>}
 */
async function eventExists(id) {
  return Boolean(await Event.exists({ _id: id }));
}

/**
 * Count events matching a filter.
 * @param {object} match
 * @returns {Promise<number>}
 */
async function countEvents(match) {
  return Event.countDocuments(match);
}

module.exports = {
  findEvents,
  findEventById,
  createEvent,
  updateEvent,
  deactivateEvent,
  eventExists,
  countEvents,
};