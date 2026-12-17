import { describe, expect, it } from 'vitest';
import {
  directionOf,
  formatCompactNumber,
  formatNumber,
  formatPercent,
  formatPercentChange,
  formatPrice,
  formatPriceChange,
  isRTL,
} from '../src/i18n/index';

describe('direction', () => {
  it('is right to left for Arabic only', () => {
    expect([isRTL('en'), isRTL('ar')]).toEqual([false, true]);
    expect([directionOf('en'), directionOf('ar')]).toEqual(['ltr', 'rtl']);
  });
});

describe('prices', () => {
  it('always show two decimals', () => {
    expect([189.2, 0, 1234567.891].map(formatPrice)).toEqual(['$189.20', '$0.00', '$1,234,567.89']);
  });

  it('show changes with a sign, as in the design', () => {
    expect([2.24, -3.52].map(formatPriceChange)).toEqual(['+$2.24', '−$3.52']);
    expect([0.012, -0.0026].map(formatPercentChange)).toEqual(['+1.20%', '−0.26%']);
    expect(formatPercent(-0.034)).toBe('3.40%');
  });

  it('show no sign when the change rounds to zero', () => {
    expect([0, -0, 0.004, -0.004].map(formatPriceChange)).toEqual(Array(4).fill('$0.00'));
    expect([0, 0.00004, -0.00004].map(formatPercentChange)).toEqual(Array(3).fill('0.00%'));
    expect(formatPriceChange(-0.006)).toBe('−$0.01');
  });

  it.each([NaN, Infinity, -Infinity])('show a dash for %s', (value) => {
    for (const format of [formatPrice, formatPriceChange, formatPercent, formatPercentChange]) {
      expect(format(value)).toBe('—');
    }
    expect(formatNumber(value, 'ar')).toBe('—');
  });
});

describe('numbers', () => {
  it('use Western digits in both languages', () => {
    expect(formatNumber(1234567, 'en')).toBe('1,234,567');
    expect(formatNumber(1234567, 'ar')).toBe('1,234,567');
  });

  it('use the words of the language when compact', () => {
    expect(formatCompactNumber(52_400_000, 'en')).toBe('52.4M');
    expect(formatCompactNumber(52_400_000, 'ar')).toMatch(/^52\.4\s?مليون$/);
  });
});
