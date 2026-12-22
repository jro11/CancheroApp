import { Pipe, PipeTransform } from '@angular/core';

export type MoneyFormat = 'short' | 'currency';

export interface MoneyFormatOptions {
  readonly showCurrency?: boolean;
  readonly showDecimals?: boolean;
}

const NBSP = '\u00A0';

function groupThousands(whole: number): string {
  const digits = String(whole);
  let out = '';
  for (let i = 0; i < digits.length; i++) {
    const remaining = digits.length - i;
    if (i > 0 && remaining % 3 === 0) {
      out += '.';
    }
    out += digits[i];
  }
  return out;
}

/**
 * Formats integer money cents in Argentine format (`$ 9.600` or `$ 9.600 ARS`) in both languages.
 */
export function formatMoney(
  cents: number | null | undefined,
  formatOrOptions: MoneyFormat | MoneyFormatOptions = 'short',
): string {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) {
    return '';
  }

  const options: MoneyFormatOptions =
    typeof formatOrOptions === 'string'
      ? { showCurrency: formatOrOptions === 'currency' }
      : formatOrOptions;

  const truncated = Math.trunc(cents);
  const sign = truncated < 0 ? '-' : '';
  const abs = Math.abs(truncated);
  const whole = Math.floor(abs / 100);
  const fraction = abs % 100;

  const grouped = groupThousands(whole);
  const decimalPart =
    fraction > 0 || options.showDecimals ? `,${String(fraction).padStart(2, '0')}` : '';
  const currencySuffix = options.showCurrency ? `${NBSP}ARS` : '';

  return `${sign}$${NBSP}${grouped}${decimalPart}${currencySuffix}`;
}

@Pipe({
  name: 'money',
})
export class MoneyPipe implements PipeTransform {
  transform(
    cents: number | null | undefined,
    formatOrOptions: MoneyFormat | MoneyFormatOptions = 'short',
  ): string {
    return formatMoney(cents, formatOrOptions);
  }
}
