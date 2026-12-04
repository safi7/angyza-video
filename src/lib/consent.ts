/**
 * Consent cookies, shared with the hub on .angyza.com (one choice applies everywhere).
 * Keep in sync with angyza.com `src/lib/consent.ts`.
 */
export const REGION_COOKIE = "az_region";
export const CONSENT_COOKIE = "az_consent";
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 182;
export const REGION_MAX_AGE = 60 * 60 * 24 * 30;

const CONSENT_COUNTRIES = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL",
  "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
]);

export function regionForCountry(country: string | null | undefined): "consent" | "default" {
  if (!country) return "consent";
  return CONSENT_COUNTRIES.has(country.toUpperCase()) ? "consent" : "default";
}
