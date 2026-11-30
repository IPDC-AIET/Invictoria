export const EMAIL_PATTERN =
  "^(?!.*@[gG][mM][aA][iI][lL]\\.(?![cC][oO][mM]$))[^\\s@]+@[^\\s@.]+(\\.[^\\s@.]+)*\\.([A-Za-z]{3,}|([cC][oO]|[aA][cC]|[eE][dD][uU]|[oO][rR][gG]|[gG][oO][vV]|[nN][eE][tT])\\.[A-Za-z]{2})$";

const EMAIL_REGEX = new RegExp(EMAIL_PATTERN);

export const EMAIL_TITLE =
  "Enter a valid email address with a complete domain (e.g. abcd@gmail.com)";

export const PHONE_PATTERN = "^[0-9]{10}$";
const PHONE_REGEX = /^\d{10}$/;

export const PHONE_TITLE = "Enter a 10-digit mobile number";

/** Returns true when the email has a complete domain (e.g. @gmail.com, not @gmail.co). */
export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

/** Strips non-digits and caps mobile numbers to 10 digits. */
export function sanitizePhoneInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 10);
}

/** Returns true when the phone number is exactly 10 digits. */
export function isValidPhone(value: string): boolean {
  return PHONE_REGEX.test(value.trim());
}
