/**
 * Secondary-purpose (marketing) consent.
 * Only a boolean true counts. A missing value, false, or any other type is no consent.
 * Never treat a form submission, a checked primary-purpose box, or a string as consent.
 */
export function secondaryConsent(value: unknown): boolean {
  return value === true;
}
