import { z } from 'zod';

/**
 * Strong password rules for sign-up and password reset.
 * Must stay identical to `strongPassword` in apps/api/routes/auth.js.
 * (Login does NOT use this: it only checks that a password was entered.)
 */
export const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');
