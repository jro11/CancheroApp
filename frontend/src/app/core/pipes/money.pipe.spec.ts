import { formatMoney, MoneyPipe } from './money.pipe';

describe('MoneyPipe', () => {
  const pipe = new MoneyPipe();

  it('formats integer cents without decimals using dot thousands separator', () => {
    expect(pipe.transform(960000)).toBe('$\u00A09.600');
    expect(pipe.transform(3200000)).toBe('$\u00A032.000');
    expect(pipe.transform(125000000)).toBe('$\u00A01.250.000');
    expect(pipe.transform(0)).toBe('$\u00A00');
  });

  it('appends ARS when currency format is requested', () => {
    expect(pipe.transform(960000, 'currency')).toBe('$\u00A09.600\u00A0ARS');
    expect(formatMoney(2400000, { showCurrency: true })).toBe('$\u00A024.000\u00A0ARS');
  });

  it('shows centavos when non-zero or explicitly requested', () => {
    expect(pipe.transform(960050)).toBe('$\u00A09.600,50');
    expect(pipe.transform(960005)).toBe('$\u00A09.600,05');
    expect(formatMoney(960000, { showDecimals: true })).toBe('$\u00A09.600,00');
  });

  it('handles negative values and nullish inputs safely', () => {
    expect(pipe.transform(-960000)).toBe('-$\u00A09.600');
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform(Number.NaN)).toBe('');
  });
});
