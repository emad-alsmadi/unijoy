import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User';
import UserResponse from '../types/User';
import { validatePasswordStrength, getPasswordStrengthLabel } from '../utils/password.validator';

const nodemailer = require('nodemailer');
const sendgridTransport = require('nodemailer-sendgrid-transport');

// Setup transporter with SendGrid, reading API key from env
const transporter = nodemailer.createTransport(
  sendgridTransport({
    auth: {
      api_key: process.env.SENDGRID_API_KEY, // API key stored in environment variable
    },
  })
);

export const signUp = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.data = errors.array();
    throw error;
  }

  // Password strength validation
  const passwordValidation = validatePasswordStrength(req.body.password);
  if (!passwordValidation.isValid) {
    const error = new Error(
      `Password too weak: ${passwordValidation.errors.join(', ')}`
    );
    error.statusCode = 422;
    throw error;
  }

  const email = (req as Request).body.email;
  const name = (req as Request).body.name;
  const password = (req as Request).body.password;
  const role = (req as Request).body.role;
  const hostCategory = (req as Request).body.hostCategory;
  const profileInfo = (req as Request).body.profileInfo;

  if (role !== 'user' && role !== 'host') {
    const error = new Error('Invalid role');
    error.statusCode = 400;
    throw error;
  }

  if (role === 'host' && (!hostCategory || !profileInfo)) {
    const error = new Error(
      'Host category and profile info are required for host accounts.'
    );
    error.statusCode = 400;
    throw error;
  }

  bcrypt
    .hash(password, 12)
    .then((hashedPw) => {
      const user = new User({
        email: email,
        password: hashedPw,
        name: name,
        role: role,
        hostStatus: role === 'host' ? 'pending' : undefined,
        hostCategory: role === 'host' ? hostCategory : undefined,
        profileInfo: role === 'host' ? profileInfo : undefined,
      });
      return user.save();
    })
    .then((result: UserResponse) => {
      if (result.role === 'host') {
        res.status(201).json({
          message: 'Host created, awaiting approval',
          userId: result._id,
        });
      } else {
        res.status(201).json({
          message: 'User created successfully',
          userId: result._id,
        });
      }
    })
    .catch((err: Error) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

export const login = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.data = errors.array();
    return next(error);
  }

  const email = (req as Request).body.email;
  const password = (req as Request).body.password;
  let loadedUser: UserResponse;

  User.findOne({ email: email })
    .then((user) => {
      if (!user) {
        const error = new Error('A user with this email could not be found');
        error.statusCode = 401;
        throw error;
      }
      loadedUser = user as UserResponse;

      // Check if the host is approved (only for hosts)
      if (user.role === 'host' && user.hostStatus !== 'approved') {
        const error = new Error('Host is not approved yet');
        error.statusCode = 401;
        throw error;
      }

      return bcrypt.compare(password, user.password);
    })

    .then((isEqual: boolean) => {
      if (!isEqual) {
        const error = new Error('Wrong password');
        error.statusCode = 401;
        throw error;
      }

      // Sign JWT token and include userId and role
      const token = jwt.sign(
        {
          email: loadedUser.email,
          userId: loadedUser._id.toString(),
          role: loadedUser.role,
        },
        process.env.JWT_SECRET || 'fallback-secret-must-change',
        { expiresIn: '1d' }
      );
      res.status(200).json({
        token: token,
        userId: loadedUser._id.toString(),
        role: loadedUser.role,
      });
    })
    .catch((err: Error) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

export const postReset = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.data = errors.array();
    return next(error);
  }

  crypto.randomBytes(32, (err: Error, buffer: Buffer) => {
    if (err) {
      err.statusCode = 500;
      return next(err);
    }

    const token = buffer.toString('hex'); // Generate secure reset token

    User.findOne({ email: (req as Request).body.email })
      .then((user) => {
        if (!user) {
          const error = new Error('No account with that email found.');
          error.statusCode = 404;
          throw error;
        }

        // Set reset token and expiration on user document
        user.resetToken = buffer.toString('hex');
        user.resetTokenExpiration = Date.now() + 3600000; // 1 hour expiry

        return user.save();
      })
      .then(() => {
        // Send password reset email
        return transporter.sendMail({
          to: (req as Request).body.email,
          from: 'osama.tm.royale@gmail.com',
          subject: 'Password Reset Request',
          html: `
            <p>You requested a password reset</p>
            <p>Click this <a href="http://localhost:3000/auth/reset-password/${buffer.toString('hex')}">link</a> to set a new password.</p>
            <p>If you did not request this, please ignore this email.</p>
          `,
        }); //front end domain
      })
      .then(() => {
        res.status(200).json({ message: 'Password reset email sent.' });
      })
      .catch((err: Error) => {
        if (!err.statusCode) err.statusCode = 500;
        next(err);
      });
  });
};

export const postNewPassword = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Validate new password and token in request body
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.data = errors.array();
    return next(error);
  }

  const newPassword = (req as Request).body.password;
  const passwordToken = (req as Request).body.token;

  let resetUser: UserResponse;

  User.findOne({
    resetToken: passwordToken,
    resetTokenExpiration: { $gt: Date.now() }, // Token not expired
  })
    .then((user) => {
      if (!user) {
        const error = new Error('Invalid or expired token.');
        error.statusCode = 400;
        throw error;
      }
      resetUser = user as UserResponse;
      return bcrypt.hash(newPassword, 12);
    })
    .then((hashedPassword: string) => {
      // Update password and clear reset fields
      resetUser.password = hashedPassword;
      resetUser.resetToken = undefined;
      resetUser.resetTokenExpiration = undefined;
      return resetUser.save();
    })
    .then(() => {
      res
        .status(200)
        .json({ message: 'Password has been reset successfully.' });
    })
    .catch((err: Error) => {
      if (!err.statusCode) err.statusCode = 500;
      next(err);
    });
};