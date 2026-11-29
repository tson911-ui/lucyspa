import { AuthError } from './auth.error.js';
import { IdentityValidationError, normalizeEmail, normalizePhone } from './identity.js';
import { PasswordPolicyError, validatePasswordForSetting } from './password.service.js';

export const REGISTRATION_LIMITS = Object.freeze({
  fullNameMaxCodePoints: 200,
  addressMaxCodePoints: 500,
});

export interface RegistrationInput {
  fullName: string;
  /** Optional since 2026-10-30 (Owner: the form no longer asks); both or neither. */
  dateOfBirth?: string | undefined;
  address?: string | undefined;
  email: string;
  phone: string;
  password: string;
  locale: 'vi' | 'en';
  /** Optional referrer phone (P5-5); never an error source beyond its format. */
  referrerPhone?: string;
}

export interface RegistrationCandidate {
  fullName: string;
  /** Null when the registration did not carry a birthday and an address (nothing is invented). */
  dateOfBirth: Date | null;
  address: string | null;
  emailCanonical: string;
  emailDelivery: string;
  phoneCanonical: string;
  normalizationVersion: number;
  password: string;
  locale: 'vi' | 'en';
  /** The referrer's canonical phone; null when none was given or it is the registrant's own number (ignored silently). */
  referrerPhoneCanonical: string | null;
}

/** Trimmed NFC profile text without controls; also used for employee profiles. */
export function text(value: string, field: string, maxCodePoints: number): string {
  // Reject lone surrogates and control characters, including CR/LF, before storage.
  if (/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(value)) {
    throw new AuthError('VALIDATION_FAILED', field);
  }
  const normalized = value.normalize('NFC').trim();
  const length = [...normalized].length;
  if (length === 0 || length > maxCodePoints || /\p{Cc}/u.test(normalized)) {
    throw new AuthError('VALIDATION_FAILED', field);
  }
  return normalized;
}

function spaToday(now: Date): string {
  // Calendar date where the spa operates; no minimum customer age is imposed.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** Calendar YYYY-MM-DD stored as a date, never a timezone-dependent timestamp. */
export function parseDateOfBirth(value: string, now = new Date()): Date {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (!match) throw new AuthError('VALIDATION_FAILED', 'dateOfBirth');
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    year < 1900 ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    value > spaToday(now)
  ) {
    throw new AuthError('VALIDATION_FAILED', 'dateOfBirth');
  }
  return date;
}

/**
 * The birthday and the address are optional since 2026-10-30 (Owner: the registration form no longer asks for them). Absent or blank means none (stored as NULL, never a placeholder); both or neither: a profile holds the pair
 * (`customer_profiles_erased_together`), so one without the other is a field error naming the one that is missing. A value that is given is validated as before.
 */
function optionalBirthAndAddress(input: RegistrationInput): {
  dateOfBirth: Date | null;
  address: string | null;
} {
  const given = (value: unknown): value is string =>
    typeof value === 'string' && value.trim() !== '';
  const hasBirth = given(input.dateOfBirth);
  const hasAddress = given(input.address);
  if (!hasBirth && !hasAddress) return { dateOfBirth: null, address: null };
  if (!hasBirth) throw new AuthError('VALIDATION_FAILED', 'dateOfBirth');
  if (!hasAddress) throw new AuthError('VALIDATION_FAILED', 'address');
  return {
    dateOfBirth: parseDateOfBirth(input.dateOfBirth as string),
    address: text(input.address as string, 'address', REGISTRATION_LIMITS.addressMaxCodePoints),
  };
}

/** Server-owned normalization; only safe field identifiers are ever reported. */
export function normalizeRegistration(input: RegistrationInput): RegistrationCandidate {
  const fullName = text(input.fullName, 'fullName', REGISTRATION_LIMITS.fullNameMaxCodePoints);
  const { dateOfBirth, address } = optionalBirthAndAddress(input);
  let email: ReturnType<typeof normalizeEmail>;
  let phone: ReturnType<typeof normalizePhone>;
  let password: string;
  try {
    email = normalizeEmail(input.email);
    phone = normalizePhone(input.phone);
  } catch (error) {
    if (error instanceof IdentityValidationError)
      throw new AuthError('VALIDATION_FAILED', error.field);
    throw error;
  }
  try {
    password = validatePasswordForSetting(input.password);
  } catch (error) {
    if (error instanceof PasswordPolicyError) throw new AuthError('VALIDATION_FAILED', 'password');
    throw error;
  }
  if (input.locale !== 'vi' && input.locale !== 'en') {
    throw new AuthError('VALIDATION_FAILED', 'locale');
  }
  const referrerPhoneCanonical = referrerPhoneOf(input.referrerPhone, phone.phoneCanonical);
  return {
    fullName,
    dateOfBirth,
    address,
    emailCanonical: email.emailCanonical,
    emailDelivery: email.emailDelivery,
    phoneCanonical: phone.phoneCanonical,
    normalizationVersion: email.normalizationVersion,
    password,
    locale: input.locale,
    referrerPhoneCanonical,
  };
}

/**
 * The optional referrer phone. A blank value means none; a malformed one is a field error (it says nothing about members). A
 * referrer equal to the registrant's own phone is dropped without a trace, so a self-referral looks like no referrer.
 */
function referrerPhoneOf(input: unknown, ownPhone: string): string | null {
  if (input === undefined || input === null) return null;
  if (typeof input !== 'string') throw new AuthError('VALIDATION_FAILED', 'referrerPhone');
  if (input.trim() === '') return null;
  try {
    const canonical = normalizePhone(input).phoneCanonical;
    return canonical === ownPhone ? null : canonical;
  } catch (error) {
    if (error instanceof IdentityValidationError) {
      throw new AuthError('VALIDATION_FAILED', 'referrerPhone');
    }
    throw error;
  }
}
