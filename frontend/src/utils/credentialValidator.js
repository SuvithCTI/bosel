/**
 * Validator for User ID / Login Credentials across Branch, Franchise, School, and Staff accounts.
 *
 * Rules:
 * 1. Must be either a valid Email Address OR a Phone Number.
 * 2. If a Phone Number is used, it must be exactly 10 characters / digits.
 */

export const validateCredentialId = (val) => {
  if (!val || !String(val).trim()) {
    return {
      isValid: false,
      error: 'User ID / Login Credential is required.'
    };
  }

  const raw = String(val).trim();

  // 1. Email check: standard email format (user@domain.tld)
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (emailRegex.test(raw)) {
    return {
      isValid: true,
      type: 'email',
      value: raw.toLowerCase()
    };
  }

  // 2. Phone check: digits only (ignoring spaces, dashes, parentheses)
  const cleanPhone = raw.replace(/[\s\-\(\)]/g, '');
  const isNumeric = /^\+?\d+$/.test(cleanPhone);

  if (isNumeric) {
    const digitsOnly = cleanPhone.replace(/^\+/, '');
    if (digitsOnly.length === 10) {
      return {
        isValid: true,
        type: 'phone',
        value: digitsOnly
      };
    }
    return {
      isValid: false,
      error: `Phone number must be exactly 10 digits (currently ${digitsOnly.length} digits).`
    };
  }

  // 3. Fallback: Neither a valid email nor a 10-digit phone
  return {
    isValid: false,
    error: 'User ID / Login Credential must be a valid Email ID or a 10-digit Phone Number.'
  };
};

export const isValidCredentialId = (val) => {
  return validateCredentialId(val).isValid;
};
