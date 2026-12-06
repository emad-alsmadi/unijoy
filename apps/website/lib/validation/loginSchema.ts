import { z } from 'zod';

export const loginFormSchema = z.object({
  email: z.string().email('Invalid email address'),
  // Login only checks that a password was entered: older accounts may have
  // passwords created under earlier (shorter) rules.
  password: z.string().min(1, 'Password is required'),
});
