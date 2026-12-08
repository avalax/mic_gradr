import { i18n } from './index';

// Formats a number with a fixed number of decimals in the current language ("5.1" or "5,1",
// "1,234" or "1.234").
export function formatDecimal(value: number, digits = 1): string {
  return new Intl.NumberFormat(i18n.global.locale.value, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}
