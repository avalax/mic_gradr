import { i18n } from './index';

// Formats a number with a fixed number of decimals in the current language ("5.1" or "5,1",
// "1,234" or "1.234"). A negative number gets the real minus sign U+2212 ("−8,4"), and a value that
// rounds to zero gets none ("0,0", not "-0,0").
export function formatDecimal(value: number, digits = 1): string {
  return new Intl.NumberFormat(i18n.global.locale.value, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: 'negative',
  })
    .format(value)
    .replace('-', '−');
}

// A point in time (ISO 8601) as date and time in the current language ("08.12.2026, 14:36" or
// "Dec 8, 2026, 2:36 PM").
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat(i18n.global.locale.value, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}
