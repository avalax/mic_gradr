// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { formatDateTime, formatDecimal } from './format';

import { setLocale } from './index';

describe('formatDecimal', () => {
  it('uses the separators of the language', () => {
    expect(formatDecimal(5.14)).toBe('5,1');
    expect(formatDecimal(1234, 0)).toBe('1.234');
    setLocale('en');
    expect(formatDecimal(5.14)).toBe('5.1');
    expect(formatDecimal(1234, 0)).toBe('1,234');
  });

  it('supports a configurable number of decimals', () => {
    expect(formatDecimal(0.5, 0)).toBe('1');
    expect(formatDecimal(2, 2)).toBe('2,00');
  });

  it('writes the real minus sign, and none for a value that rounds to zero', () => {
    expect(formatDecimal(-8.4)).toBe('−8,4');
    expect(formatDecimal(-Infinity)).toBe('−∞');
    expect(formatDecimal(-0.04)).toBe('0,0');
    setLocale('en');
    expect(formatDecimal(-1234.5)).toBe('−1,234.5');
  });
});

describe('formatDateTime', () => {
  it('names date and time in the current language', () => {
    const noon = new Date(2026, 11, 8, 14, 36).toISOString();
    expect(formatDateTime(noon)).toBe('08.12.2026, 14:36');
    setLocale('en');
    expect(formatDateTime(noon)).toBe('Dec 8, 2026, 2:36 PM');
  });
});
