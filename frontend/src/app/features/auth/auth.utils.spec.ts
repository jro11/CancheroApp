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

    it('rejects open-redirect and unsafe URLs', () => {
      expect(sanitizeReturnUrl('//evil.com')).toBe('/');
      expect(sanitizeReturnUrl('//evil.com/path')).toBe('/');
      expect(sanitizeReturnUrl('/\\evil.com')).toBe('/');
      expect(sanitizeReturnUrl('/path\\evil')).toBe('/');
      expect(sanitizeReturnUrl('https://evil.com')).toBe('/');
      expect(sanitizeReturnUrl('http://evil.com/clubes')).toBe('/');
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
    });
  });
});
