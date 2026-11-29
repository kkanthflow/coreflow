/**
 * Date formatting that never renders "Invalid Date" or 1 Jan 1970 for missing values.
 * Signatures mirror Date.prototype.toLocale*String so call sites stay readable.
 */
type DateInput = string | number | Date | null | undefined;

const EMPTY = '—';

function toDate(value: DateInput): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Default date style: day, short month, year ("7 Nov 2026"). A numeric default (11/7/2026) reads as
 *  July in some locales and November in others, which matters on invoices and due dates. */
const DEFAULT_DATE: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };

export function fmtDate(value: DateInput, locales?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions): string {
  const d = toDate(value);
  return d ? d.toLocaleDateString(locales, options ?? DEFAULT_DATE) : EMPTY;
}

export function fmtTime(value: DateInput, locales?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions): string {
  const d = toDate(value);
  return d ? d.toLocaleTimeString(locales, options) : EMPTY;
}

export function fmtDateTime(value: DateInput, locales?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions): string {
  const d = toDate(value);
  return d ? d.toLocaleString(locales, options) : EMPTY;
}
