/** More than this is a typing mistake, not a receipt. */
const LIMIT = 99_999_999_99;

// #region toCents
/**
 * Reads an amount written by a person, in whole cents.
 *
 * «1.234,56», «1,234.56» and «1234,5» are all valid: the last separator is the
 * decimal one if it has one or two digits behind; any other only groups
 * thousands. What cannot be read counts as zero, never as NaN.
 */
export function toCents(text: string): number {
  const clean = text.replace(/[^\d.,-]/g, '');
  const decimals = /[.,](\d{1,2})$/.exec(clean);
  const whole = decimals ? clean.slice(0, decimals.index) : clean;
  const euros = Number(whole.replace(/\D/g, ''));
  const cents = euros * 100 + Number((decimals?.[1] ?? '').padEnd(2, '0'));
  const sign = clean.startsWith('-') ? -1 : 1;
  return Math.min(cents, LIMIT) * sign || 0;
}
// #endregion toCents

export const showCents = (cents: number): string =>
  (cents / 100).toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: 'always',
  });

export function check(rows: number[], total: number): { sum: number; difference: number } {
  const sum = rows.reduce((a, b) => a + b, 0);
  return { sum, difference: sum - total };
}

/** A text read from a picture must never turn into a formula in a spreadsheet. */
export function safeCell(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return /^[=+@]|^-(?!\d)/.test(flat) ? `'${flat}` : flat;
}
