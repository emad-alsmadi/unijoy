/**
 * Host repository — isolates MongoDB data access for hosts/categories.
 *
 * Adapted from TrendVaulta brand.repository.js patterns.
 */
const { Host } = require('../models/Host');

/**
 * Find hosts with filtering, sorting and pagination.
 * @param {object} match - Mongoose match filter
 * @param {object} sort - Mongoose sort object
 * @param {number} skip
 * @param {number} limit
 * @returns {Promise<{ hosts: Array, total: number }>}
 */
async function findHosts(match, sort, skip, limit) {
  const [hosts, total] = await Promise.all([
    Host.find(match)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Host.countDocuments(match),
  ]);
  return { hosts, total };
}

/**
 * Find a single host by id or name.
 * @param {string} idOrName
 * @returns {Promise<import('mongoose').Document|null>}
 */
async function findHostByIdOrName(idOrName) {
  const mongoose = require('mongoose');
  const isObjectId = mongoose.isValidObjectId(idOrName);
  return Host.findOne(
    isObjectId ? { $or: [{ _id: idOrName }, { name: idOrName }] } : { name: idOrName },
  );
}

/**
 * Create a host.
 * @param {object} data
 * @returns {Promise<import('mongoose').Document>}
 */
async function createHost(data) {
  return new Host(data).save();
}

/**
 * Update a host by id.
 * @param {string} id
 * @param {object} updateData
 * @returns {Promise<import('mongoose').Document|null>}
 */
async function updateHost(id, updateData) {
  return Host.findByIdAndUpdate(id, updateData, { new: true });
}

/**
 * Soft-deactivate a host.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
async function deactivateHost(id) {
  return Host.findByIdAndUpdate(
    id,
    { $set: { isActive: false } },
    { new: true },
  );
}

/**
 * Find hosts by activity status.
 * @param {boolean} isActive
 * @param {object} sort
 * @param {number} skip
 * @param {number} limit
 * @returns {Promise<{ hosts: Array, total: number }>}
 */
async function findHostsByActive(isActive, sort, skip, limit) {
  const [hosts, total] = await Promise.all([
    Host.find({ isActive })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Host.countDocuments({ isActive }),
  ]);
  return { hosts, total };
}

module.exports = {
  findHosts,
  findHostByIdOrName,
  createHost,
  updateHost,
  deactivateHost,
  findHostsByActive,
};