import {
  isPasswordWithinBcryptLimit,
  returnUrlQueryParams,
  sanitizeReturnUrl,
  utf8ByteLength,
} from './auth.utils';

describe('auth.utils', () => {
  describe('sanitizeReturnUrl', () => {
    it('accepts a normal relative path with query and fragment', () => {
      expect(sanitizeReturnUrl('/c/club-demo?dia=2027-01-10&deporte=padel#hora-19')).toBe(
        '/c/club-demo?dia=2027-01-10&deporte=padel#hora-19',
      );
      expect(sanitizeReturnUrl('/mi-cuenta')).toBe('/mi-cuenta');
    });

    it('rejects open-redirect, encoded, and unsafe URLs', () => {
      expect(sanitizeReturnUrl('//evil.example')).toBe('/');
      expect(sanitizeReturnUrl('//evil.example/path')).toBe('/');
      expect(sanitizeReturnUrl('/x/..//evil.example')).toBe('/');
      expect(sanitizeReturnUrl('/.//evil.example')).toBe('/');
      expect(sanitizeReturnUrl('/%2e//evil.example')).toBe('/');
      expect(sanitizeReturnUrl('/\\evil.example')).toBe('/');
      expect(sanitizeReturnUrl('/path\\evil')).toBe('/');
      expect(sanitizeReturnUrl('https://evil.example')).toBe('/');
      expect(sanitizeReturnUrl('http://evil.example/clubes')).toBe('/');
      expect(sanitizeReturnUrl('%2F%2Fevil.example')).toBe('/');
      expect(sanitizeReturnUrl('/%2f/evil.example')).toBe('/');
      expect(sanitizeReturnUrl('/%5cevil.example')).toBe('/');
      expect(sanitizeReturnUrl('https%3A%2F%2Fevil.example')).toBe('/');
      expect(sanitizeReturnUrl('javascript:alert(1)')).toBe('/');
      expect(sanitizeReturnUrl('javascript://comment%0aalert(1)')).toBe('/');
      expect(sanitizeReturnUrl('data:text/html,<script>alert(1)</script>')).toBe('/');
      expect(sanitizeReturnUrl('')).toBe('/');
      expect(sanitizeReturnUrl(null)).toBe('/');
      expect(sanitizeReturnUrl(undefined)).toBe('/');
      expect(sanitizeReturnUrl('/clubes\nSet-Cookie: a=b')).toBe('/');
    });

    it('returns query params only for non-root safe paths', () => {
      expect(returnUrlQueryParams('/mi-cuenta')).toEqual({ returnUrl: '/mi-cuenta' });
      expect(returnUrlQueryParams('/')).toBeNull();
      expect(returnUrlQueryParams('//evil.com')).toBeNull();
      expect(returnUrlQueryParams('https://evil.com')).toBeNull();
    });
  });

  describe('UTF-8 BCrypt password byte limit', () => {
    it('counts multi-byte characters accurately against the 72-byte limit', () => {
      expect(utf8ByteLength('a'.repeat(72))).toBe(72);
      expect(isPasswordWithinBcryptLimit('a'.repeat(72))).toBe(true);
      expect(isPasswordWithinBcryptLimit('a'.repeat(73))).toBe(false);

      // 'ñ' is 2 bytes in UTF-8: 36 * 2 = 72 bytes (allowed), 37 * 2 = 74 bytes (rejected)
      expect(utf8ByteLength('ñ'.repeat(36))).toBe(72);
      expect(isPasswordWithinBcryptLimit('ñ'.repeat(36))).toBe(true);
      expect(utf8ByteLength('ñ'.repeat(37))).toBe(74);
      expect(isPasswordWithinBcryptLimit('ñ'.repeat(37))).toBe(false);

      // '🎾' is 4 bytes in UTF-8: 18 * 4 = 72 bytes (allowed), 19 * 4 = 76 bytes (rejected)
      expect(utf8ByteLength('🎾'.repeat(18))).toBe(72);
      expect(isPasswordWithinBcryptLimit('🎾'.repeat(18))).toBe(true);
      expect(utf8ByteLength('🎾'.repeat(19))).toBe(76);
      expect(isPasswordWithinBcryptLimit('🎾'.repeat(19))).toBe(false);
    });
  });
});
