import commonEn from '../../public/i18n/common/en.json';
import commonEs from '../../public/i18n/common/es.json';
import errorsEn from '../../public/i18n/errors/en.json';
import errorsEs from '../../public/i18n/errors/es.json';
import { ErrorCode } from './api/models/error-code';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj)
    .flatMap(([key, value]) => {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        return collectKeys(value as Record<string, unknown>, fullKey);
      }
      return [fullKey];
    })
    .sort();
}

/**
 * Exhaustive compile-time map of every OpenAPI ErrorCode.
 * If openapi.yaml adds or removes an ErrorCode, TypeScript fails here immediately.
 */
const CONTRACT_ERROR_CODES: Record<ErrorCode, true> = {
  VALIDATION_FAILED: true,
  UNAUTHENTICATED: true,
  FORBIDDEN: true,
  NOT_FOUND: true,
  CONFLICT: true,
  RATE_LIMITED: true,
  INTERNAL_ERROR: true,
  EMAIL_ALREADY_REGISTERED: true,
  INVALID_CREDENTIALS: true,
  TOKEN_INVALID: true,
  EMAIL_NOT_VERIFIED: true,
  SLOT_TAKEN: true,
  SLOT_NOT_BOOKABLE: true,
  OUTSIDE_BOOKING_WINDOW: true,
  CANCELLATION_NOT_ALLOWED: true,
  INVALID_STATUS_TRANSITION: true,
  SERIES_CONFLICT: true,
  PAYMENT_PROVIDER_UNAVAILABLE: true,
  LAST_OWNER: true,
  USER_NOT_FOUND: true,
};

describe('AC-11-03: translation files parity and ErrorCode coverage', () => {
  it('AC-11-03: common scope has identical keys in es and en', () => {
    expect(collectKeys(commonEs)).toEqual(collectKeys(commonEn));
  });

  it('AC-11-03: errors scope defines a non-empty sentence for every contract ErrorCode in es and en', () => {
    const expectedCodes = Object.keys(CONTRACT_ERROR_CODES).sort();
    const esCodes = Object.keys(errorsEs).sort();
    const enCodes = Object.keys(errorsEn).sort();

    expect(esCodes).toEqual(expectedCodes);
    expect(enCodes).toEqual(expectedCodes);

    for (const code of expectedCodes) {
      const esText = (errorsEs as Record<string, string>)[code];
      const enText = (errorsEn as Record<string, string>)[code];
      expect(esText.trim().length, `es message for ${code}`).toBeGreaterThan(5);
      expect(enText.trim().length, `en message for ${code}`).toBeGreaterThan(5);
    }
  });
});
