import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import Hall from '../models/Hall';
import Event from '../models/Event';

export const getHalls = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const page = Number(req.query.page);
  const limit = Number(req.query.limit);

  const skip = (page - 1) * limit;

  const shouldPaginate = !isNaN(page) && !isNaN(limit);

  let totalItems;

  const countPromise = shouldPaginate
    ? Hall.countDocuments()
    : Promise.resolve(null);

  countPromise
    .then((count: number) => {
      totalItems = count;
      const findQuery = Hall.find();

      if (shouldPaginate) {
        findQuery.skip(skip).limit(limit);
      }

      return findQuery;
    })
    .then((halls: any[]) => {
      res.status(200).json({
        message: 'Halls fetched successfully',
        halls: halls,
        totalItems: totalItems || halls.length,
        paginated: shouldPaginate,
      });
    })
    .catch((err: Error) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

export const createHall = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (req.userRole !== 'admin') {
    const error = new Error('Not authorized to create halls');
    error.statusCode = 403;
    throw error;
  }

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed, entered data is incorrect');
    error.statusCode = 422;
    throw error;
  }

  const name = req.body.name;
  const location = req.body.location;
  const capacity = Number(req.body.capacity);

  const hall = new Hall({
    name,
    location,
    capacity,
  });
  hall
    .save()
    .then((result: any) => {
      res.status(201).json({
        message: 'Hall created successfully',
        hall: result,
      });
    })
    .catch((err: Error) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

export const getHall = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const hallId = req.params.hallId;
  Hall.findById(hallId)
    .then((hall: any) => {
      if (!hall) {
        const error = new Error('Could not find hall');
        error.statusCode = 404;
        throw error;
      }
      res.status(200).json({ message: 'Hall fetched!', hall: hall });
    })
    .catch((err: Error) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

export const updateHall = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const hallId = req.params.hallId;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed, entered data is incorrect');
    error.statusCode = 422;
    throw error;
  }

  const name = req.body.name;
  const location = req.body.location;
  const capacity = Number(req.body.capacity);
  const status = req.body.status;

  let foundHall;

  Hall.findById(hallId)
    .then((hall: any) => {
      if (!hall) {
        const error = new Error('Could not find hall');
        error.statusCode = 404;
        throw error;
      }
      if (req.userRole !== 'admin') {
        const error = new Error('Not authorized to update this hall');
        error.statusCode = 403;
        throw error;
      }

      foundHall = hall;
      // If capacity is being reduced, check approved events only
      if (capacity < hall.capacity) {
        return Event.find({
          hall: hallId,
          status: 'approved',
          capacity: { $gt: capacity },
        }).then((conflictingEvents: any[]) => {
          if (conflictingEvents.length > 0) {
            const error = new Error(
              'Cannot reduce hall capacity. Some approved events exceed the new capacity.'
            );
            error.statusCode = 409;
            throw error;
          }
        });
      }
    })
    .then(() => {
      foundHall.name = name;
      foundHall.location = location;
      foundHall.capacity = capacity;
      if (status && ['available', 'reserved'].includes(status)) {
        foundHall.status = status;
      }
      return foundHall.save();
    })
    .then((updatedHall: any) => {
      res.status(200).json({
        message: 'Hall updated successfully',
        hall: updatedHall,
      });
    })
    .catch((err: Error) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

export const deleteHall = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const hallId = req.params.hallId;
  Hall.findById(hallId)
    .then((hall: any) => {
      if (!hall) {
        const error = new Error('Could not find hall!');
        error.statusCode = 404;
        throw error;
      }
      if (req.userRole !== 'admin') {
        const error = new Error('Not authorized to delete this hall');
        error.statusCode = 403;
        throw error;
      }

      // Check for approved events using this hall
      return Event.find({ hall: hallId, status: 'approved' }).then(
        (linkedEvents: any[]) => {
          if (linkedEvents.length > 0) {
            const error = new Error(
              'Cannot delete hall. It is linked to approved events.'
            );
            error.statusCode = 409;
            throw error;
          }

          // Safe to delete
          return Hall.findByIdAndDelete(hallId);
        }
      );
    })
    .then(() => {
      res.status(200).json({ message: 'Hall deleted successfully' });
    })
    .catch((err: Error) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};