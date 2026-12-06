const fs = require('fs');
const path = require('path');

// Initialize Stripe only if API key is available
const stripe = process.env.STRIPE_SECRET_KEY
  ? require('stripe')(process.env.STRIPE_SECRET_KEY)
  : null;
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');

const Event = require('../models/Event');
const User = require('../models/User');
const Hall = require('../models/Hall');
const HostCategory = require('../models/HostCategory');
const HallReservation = require('../models/HallReservation');
const Payment = require('../models/Payment');

const { checkReservationConflict } = require('../util/conflictChecker');

exports.manageHostApproval = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.data = errors.array();
    return next(error);
  }

  const hostId = req.params.hostId;
  const hostStatus = req.body.hostStatus;

  if (
    !hostId ||
    !hostStatus ||
    !['approved', 'rejected', 'pending'].includes(hostStatus)
  ) {
    const error = new Error(
      'Invalid input. Host ID or status is missing or incorrect.'
    );
    error.statusCode = 400;
    throw error;
  }

  // Ensure only a admin can approve/reject hosts
  if (req.userRole !== 'admin') {
    const error = new Error(
      'Not authorized. Only admins can approve or reject hosts.'
    );
    error.statusCode = 403;
    throw error;
  }

  User.findById(hostId)
    .then((user) => {
      if (!user) {
        const error = new Error('Host not found.');
        error.statusCode = 404;
        throw error;
      }

      if (user.role !== 'host') {
        const error = new Error(
          'User is not a host and cannot have host status updated.'
        );
        error.statusCode = 400;
        throw error;
      }

      user.hostStatus = hostStatus;

      return user.save();
    })
    .then((updatedUser) => {
      res.status(200).json({
        message: `Host status updated to ${hostStatus}`,
        user: updatedUser,
      });
    })
    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

exports.approveEvent = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.data = errors.array();
    return next(error);
  }

  if (req.userRole !== 'admin') {
    const error = new Error('Not authorized. Only admins can approve events.');
    error.statusCode = 403;
    return next(error);
  }

  const eventId = req.params.eventId;
  let currentEvent; // Will hold the event after finding it

  Event.findById(eventId)
    .then((event) => {
      if (!event) {
        const error = new Error('Event not found');
        error.statusCode = 404;
        throw error;
      }
      if (event.status === 'approved') {
        const error = new Error('Event is already approved');
        error.statusCode = 400;
        throw error;
      }

      currentEvent = event;
      // If no hall is reserved for this event,
      // just approve the event without hall reservation
      if (!event.hall) {
        event.status = 'approved';
        return event.save().then((savedEvent) => {
          res.status(200).json({
            message: 'Event approved (no hall reservation needed)',
            event: savedEvent,
          });
          return null;
        });
      }
      // Check if the requested hall is free for the event's time slot
      return checkReservationConflict(
        event.hall,
        event.startDate,
        event.endDate,
        event._id
      );
    })
    .then((conflict) => {
      if (conflict) {
        // Conflict found - the hall is already reserved for the overlapping time
        const error = new Error(
          'Hall is already reserved for the requested time range'
        );
        error.statusCode = 409; // Conflict
        throw error;
      }

      // Now check capacity vs hall capacity before reserving hall
      return Hall.findById(currentEvent.hall).then((hall) => {
        if (!currentEvent.hall) {
          // Hall not set - already approved earlier
          return currentEvent;
        }

        if (!hall) {
          const error = new Error('Associated hall not found');
          error.statusCode = 404;
          throw error;
        }

        if (currentEvent.capacity > hall.capacity) {
          const error = new Error(
            `Event capacity (${currentEvent.capacity}) exceeds hall capacity (${hall.capacity}).`
          );
          error.statusCode = 422;
          throw error;
        }

        // Remove any existing reservation linked to this event (important for updates)
        return HallReservation.findOneAndDelete({
          event: currentEvent._id,
        }).then(() => {
          // Create a new hall reservation for the event
          const reservation = new HallReservation({
            hall: currentEvent.hall,
            event: currentEvent._id,
            startDate: currentEvent.startDate,
            endDate: currentEvent.endDate,
            status: 'reserved',
          });

          currentEvent.status = 'approved';

          // Update hall status and save all changes
          const hallUpdatePromise =
            hall.status === 'available'
              ? (() => {
                  hall.status = 'reserved';
                  return hall.save();
                })()
              : Promise.resolve();

          return Promise.all([
            reservation.save(),
            hallUpdatePromise,
            currentEvent.save(),
          ]);
        });
      });
    })
    .then((result) => {
      // Don’t respond again if early return was triggered
      if (result === null) return;

      res.status(200).json({
        message: 'Event approved and hall reserved',
        event: currentEvent,
      });
    })
    .catch((err) => {
      if (!err.statusCode) err.statusCode = 500;
      next(err);
    });
};

exports.rejectEvent = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.data = errors.array();
    return next(error);
  }

  if (req.userRole !== 'admin') {
    const error = new Error('Not authorized. Only admins can reject events.');
    error.statusCode = 403;
    return next(error);
  }

  const eventId = req.params.eventId;
  let currentEvent; // to store the event document

  Event.findById(eventId)
    .then((event) => {
      if (!event) {
        const error = new Error('Event not found');
        error.statusCode = 404;
        throw error;
      }

      if (event.status === 'rejected') {
        const error = new Error('Event is already rejected');
        error.statusCode = 400;
        throw error;
      }

      currentEvent = event;

      // If event is not approved yet or no hall reserved,
      // just update status and save (no reservation to cancel)
      if (!event.hall || event.status !== 'approved') {
        currentEvent.status = 'rejected';
        return currentEvent.save();
      }

      // Event was approved and hall reserved, so delete reservation and free hall
      return HallReservation.findOneAndDelete({ event: eventId })
        .then(() => Hall.findById(event.hall))
        .then(async (hall) => {
          if (!hall) {
            const error = new Error('Associated hall not found');
            error.statusCode = 404;
            throw error;
          }

          //Check if other reservations exist before freeing hall
          const otherReservations = await HallReservation.find({
            hall: hall._id,
            status: 'reserved',
            event: { $ne: eventId },
          });

          if (otherReservations.length === 0 && hall.status === 'reserved') {
            hall.status = 'available';
            await hall.save();
          }
        })
        .then(() => {
          currentEvent.status = 'rejected';
          currentEvent.hall = null; // optional
          return currentEvent.save();
        });
    })
    .then(() => {
      res.status(200).json({
        message:
          'Event rejected and hall freed if reserved with no other reservations',
        event: currentEvent,
      });
    })
    .catch((err) => {
      if (!err.statusCode) err.statusCode = 500;
      next(err);
    });
};

/**
 * GET /admin/stats
 * Platform-wide counters for the admin dashboard (computed in the database,
 * not from one page of results).
 */
exports.getStats = async (req, res, next) => {
  try {
    if (req.userRole !== 'admin') {
      const error = new Error('Not authorized. Only admins can view statistics.');
      error.statusCode = 403;
      throw error;
    }

    const now = new Date();
    const [
      usersByRole,
      hostsByStatus,
      eventsByStatus,
      upcomingApproved,
      halls,
      categories,
      revenue,
      pendingEvents,
      pendingHosts,
    ] = await Promise.all([
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      User.aggregate([
        { $match: { role: 'host' } },
        { $group: { _id: '$hostStatus', count: { $sum: 1 } } },
      ]),
      Event.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Event.countDocuments({ status: 'approved', endDate: { $gte: now } }),
      Hall.countDocuments(),
      HostCategory.countDocuments(),
      Payment.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Event.find({ status: 'pending' })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title startDate host')
        .populate('host', 'name'),
      User.find({ role: 'host', hostStatus: 'pending' })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('name email createdAt'),
    ]);

    const toCounts = (rows, keys) => {
      const out = Object.fromEntries(keys.map((k) => [k, 0]));
      rows.forEach((r) => {
        if (r._id) out[r._id] = r.count;
      });
      return out;
    };

    res.status(200).json({
      message: 'Stats fetched successfully.',
      users: toCounts(usersByRole, ['user', 'host', 'admin']),
      hosts: toCounts(hostsByStatus, ['pending', 'approved', 'rejected']),
      events: {
        ...toCounts(eventsByStatus, ['pending', 'approved', 'rejected']),
        upcomingApproved,
      },
      halls,
      categories,
      revenue: {
        total: Math.round((revenue[0]?.total || 0) * 100) / 100,
        payments: revenue[0]?.count || 0,
      },
      pendingEvents,
      pendingHosts,
    });
  } catch (err) {
    next(err);
  }
};

// Admin profile - get current admin user details
exports.getAdminProfile = (req, res, next) => {
  if (req.userRole !== 'admin') {
    const error = new Error('Not authorized. Only admins can view profile.');
    error.statusCode = 403;
    return next(error);
  }

  User.findById(req.userId)
    .select('name email role hostStatus createdAt updatedAt')
    .then((user) => {
      if (!user) {
        const error = new Error('User not found.');
        error.statusCode = 404;
        return next(error);
      }
      res.status(200).json({
        message: 'Admin profile fetched successfully.',
        user,
      });
    })
    .catch((err) => {
      if (!err.statusCode) err.statusCode = 500;
      next(err);
    });
};

// Admin-only: List all non-admin users (roles: user, host)
exports.getAllUsers = (req, res, next) => {
  if (req.userRole !== 'admin') {
    const error = new Error('Not authorized. Only admins can view users.');
    error.statusCode = 403;
    throw error;
  }

  // Fetch users excluding admins
  User.find({ role: { $in: ['user', 'host'] } })
    .select('name email role hostStatus') // Select only necessary fields
    .then((users) => {
      res.status(200).json({
        message: 'Users fetched successfully.',
        users,
      });
    })
    .catch((err) => {
      if (!err.statusCode) err.statusCode = 500;
      next(err);
    });
};

exports.deleteUser = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error('Validation failed.');
      error.statusCode = 422;
      error.data = errors.array();
      throw error;
    }

    // Only admins can delete users
    if (req.userRole !== 'admin') {
      const error = new Error('Not authorized. Only admins can delete users.');
      error.statusCode = 403;
      throw error;
    }

    const userIdToDelete = req.params.userId;

    // Prevent deleting own account
    if (userIdToDelete === req.userId) {
      const error = new Error('You cannot delete your own account.');
      error.statusCode = 403;
      throw error;
    }

    // Find the user by ID
    const user = await User.findById(userIdToDelete);
    if (!user) {
      const error = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }

    // Prevent deletion of admin users
    if (user.role === 'admin') {
      const error = new Error('Cannot delete admin users.');
      error.statusCode = 403;
      throw error;
    }

    // If user is a host, check if they have any APPROVED events
    if (user.role === 'host') {
      const approvedEventsCount = await Event.countDocuments({
        host: userIdToDelete,
        status: 'approved',
      });
      if (approvedEventsCount > 0) {
        const error = new Error('Cannot delete host with approved events.');
        error.statusCode = 400;
        throw error;
      }
    }

    // If user is a regular user, check for paid event registrations with completed payments
    if (user.role === 'user') {
      const paidPayment = await Payment.findOne({
        user: userIdToDelete,
        status: 'completed',
      }).populate({
        path: 'event',
        match: { price: { $gt: 0 } }, // Only paid events
        select: '_id',
      });

      if (paidPayment && paidPayment.event) {
        const error = new Error(
          'Cannot delete user registered for paid events with completed payments. Refund or unregister first.'
        );
        error.statusCode = 400;
        throw error;
      }

      // Remove user from registeredUsers arrays in all events (mostly free events)
      await Event.updateMany(
        { registeredUsers: userIdToDelete },
        { $pull: { registeredUsers: userIdToDelete } }
      );
    }

    // Delete the user
    await User.findByIdAndDelete(userIdToDelete);

    res.status(200).json({ message: 'User deleted successfully.' });
  } catch (err) {
    if (!err.statusCode) err.statusCode = 500;
    next(err);
  }
};
