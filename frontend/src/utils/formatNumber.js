/**
 * Single shared number formatter for the entire application.
 * Enforces explicit comma grouping (en-IN) so counts, litres, and areas stay
 * consistent across all panels and locales.
 */
export const APP_NUMBER_LOCALE = 'en-IN';

const INT_FORMATTER = new Intl.NumberFormat(APP_NUMBER_LOCALE, {
  maximumFractionDigits: 0,
});

const DEC2_FORMATTER = new Intl.NumberFormat(APP_NUMBER_LOCALE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatInt(value) {
  const num = Math.round(Number(value) || 0);
  return INT_FORMATTER.format(num);
}

export function formatDecimal(value, maxFractionDigits = 2) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  if (maxFractionDigits === 2) {
    return DEC2_FORMATTER.format(num);
  }
  return new Intl.NumberFormat(APP_NUMBER_LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(num);
}
