import commonEn from '../../public/i18n/common/en.json';
import commonEs from '../../public/i18n/common/es.json';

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

describe('AC-11-03: translation files parity', () => {
  it('AC-11-03: common scope has identical keys in es and en', () => {
    expect(collectKeys(commonEs)).toEqual(collectKeys(commonEn));
  });
});
