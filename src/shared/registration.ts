import type { SignUpInput } from '../services/types';
import { validateClassification } from './userType';

/** Same rules for the API, the static adapter and the registration form. */
export function validatePasswordRules(password: string): string | null {
  if (!password || password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must contain at least one letter and one number.';
  }
  return null;
}

export function validateEmailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Validates a sign-up payload before any account is written.
 * Returns a human-readable message, or null when the payload is acceptable.
 */
export function validateRegistration(input: Partial<SignUpInput>): string | null {
  if (typeof input.email !== 'string' || !validateEmailAddress(input.email.trim())) {
    return 'Enter a valid email address.';
  }
  if (!input.firstName?.trim() || !input.lastName?.trim()) {
    return 'First and last name are required.';
  }
  if (!input.institution?.trim() || !input.course?.trim()) {
    return 'Institution and course are required.';
  }
  const passwordError = validatePasswordRules(String(input.password ?? ''));
  if (passwordError) return passwordError;
  return validateClassification({
    userType: input.userType,
    yearLevel: input.yearLevel,
    graduationYear: input.graduationYear,
    employmentStatus: input.employmentStatus,
  });
}
