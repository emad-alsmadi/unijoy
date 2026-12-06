export const VALIDATOR_RULES = {
  MIN_LENGTH: 8,
  REQUIRE_UPPERCASE: true,
  REQUIRE_LOWERCASE: true,
  REQUIRE_NUMBER: true,
  REQUIRE_SPECIAL_CHAR: true,
};

export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
  strength: 'weak' | 'medium' | 'strong';
}

export const validatePasswordStrength = (password: string): PasswordValidationResult => {
  const errors: string[] = [];

  // Length check
  if (password.length < VALIDATOR_RULES.MIN_LENGTH) {
    errors.push(`Password must be at least ${VALIDATOR_RULES.MIN_LENGTH} characters`);
  }

  // Uppercase check
  if (VALIDATOR_RULES.REQUIRE_UPPERCASE && !/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter (A-Z)');
  }

  // Lowercase check
  if (VALIDATOR_RULES.REQUIRE_LOWERCASE && !/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter (a-z)');
  }

  // Number check
  if (VALIDATOR_RULES.REQUIRE_NUMBER && !/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number (0-9)');
  }

  // Special character check
  if (VALIDATOR_RULES.REQUIRE_SPECIAL_CHAR && !/[!@#$%^&*(),.?":{}|_]/.test(password)) {
    errors.push('Password must contain at least one special character (!@#$%^&*(),.?":{}|_)');
  }

  // Strength calculation
  let strength: 'weak' | 'medium' | 'strong' = 'weak';
  if (password.length >= 12) {
    strength = 'strong';
  } else if (password.length >= 8) {
    strength = 'medium';
  }

  return {
    isValid: errors.length === 0,
    errors,
    strength,
  };
};

export const getPasswordStrengthLabel = (strength: 'weak' | 'medium' | 'strong'): string => {
  return {
    weak: 'Weak',
    medium: 'Medium',
    strong: 'Strong',
  }[strength];
};