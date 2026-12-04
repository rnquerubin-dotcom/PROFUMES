import type { EmploymentStatus, StudentProfile, UserType } from '../types';

/**
 * Classification rules shared by the browser adapters, the API and tests.
 *
 * PROFUMES is built for two populations:
 *  - `fourth_year` — a student currently completing a four-year IT degree.
 *  - `graduate`    — someone who has already completed an IT degree.
 *
 * Lower year levels are intentionally not accepted at registration. Historic
 * records that predate this classification fall back to `fourth_year` and can
 * be corrected by an administrator; nothing is deleted or rewritten.
 */

export const USER_TYPES: UserType[] = ['fourth_year', 'graduate'];

export const USER_TYPE_LABELS: Record<UserType, string> = {
  fourth_year: 'Fourth-Year IT Student',
  graduate: 'IT Graduate',
};

export const USER_TYPE_SHORT: Record<UserType, string> = {
  fourth_year: '4th-year student',
  graduate: 'Graduate',
};

export const EMPLOYMENT_OPTIONS: { value: EmploymentStatus; label: string }[] = [
  { value: 'employed', label: 'Employed in an IT or related role' },
  { value: 'seeking', label: 'Not employed — actively looking for work' },
  { value: 'further_study', label: 'Continuing further study or review' },
  { value: 'not_seeking', label: 'Not employed and not currently looking' },
];

export const EMPLOYMENT_LABELS: Record<EmploymentStatus, string> = {
  employed: 'Employed',
  seeking: 'Seeking employment',
  further_study: 'Further study',
  not_seeking: 'Not currently seeking',
};

export function isUserType(value: unknown): value is UserType {
  return value === 'fourth_year' || value === 'graduate';
}

export function isEmploymentStatus(value: unknown): value is EmploymentStatus {
  return EMPLOYMENT_OPTIONS.some((option) => option.value === value);
}

/**
 * Resolve a stored profile to a classification. Records created before the
 * classification existed have no value and default to fourth-year student.
 */
export function userTypeOf(profile: Pick<StudentProfile, 'userType'> | null | undefined): UserType {
  return profile?.userType === 'graduate' ? 'graduate' : 'fourth_year';
}

export function isGraduate(profile: Pick<StudentProfile, 'userType'> | null | undefined): boolean {
  return userTypeOf(profile) === 'graduate';
}

export const EARLIEST_GRADUATION_YEAR = 1980;

export function validateGraduationYear(value: unknown, currentYear = new Date().getFullYear()): string | null {
  const year = Number(value);
  if (!Number.isInteger(year)) return 'Enter your graduation year (the year you completed your degree).';
  if (year < EARLIEST_GRADUATION_YEAR || year > currentYear) {
    return `Graduation year must be between ${EARLIEST_GRADUATION_YEAR} and ${currentYear}.`;
  }
  return null;
}

/** Validates the classification-specific part of registration. */
export function validateClassification(input: {
  userType: unknown;
  yearLevel?: unknown;
  graduationYear?: unknown;
  employmentStatus?: unknown;
}): string | null {
  if (!isUserType(input.userType)) {
    return 'Choose whether you are a fourth-year IT student or an IT graduate.';
  }
  if (input.userType === 'fourth_year') {
    if (input.yearLevel !== undefined && Number(input.yearLevel) !== 4) {
      return 'PROFUMES accounts are limited to fourth-year IT students. Select “IT Graduate” if you have finished your degree.';
    }
    return null;
  }
  const yearError = validateGraduationYear(input.graduationYear);
  if (yearError) return yearError;
  if (!isEmploymentStatus(input.employmentStatus)) {
    return 'Choose your current employment status. Graduates without work experience are welcome.';
  }
  return null;
}
