/**
 * Calendar-day arithmetic. A LocalDate is a plain "YYYY-MM-DD" string with no
 * time zone, so "today" means the user's own today and sorts lexicographically.
 */
export type LocalDate = string & { readonly __brand: 'LocalDate' };
/** Monday = 0 … Sunday = 6 */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const MS_PER_DAY = 86_400_000;
const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isLocalDate(value: unknown): value is LocalDate {
  if (typeof value !== 'string') return false;
  const match = PATTERN.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function toLocalDate(value: string): LocalDate {
  if (!isLocalDate(value)) throw new Error(`Invalid date: "${value}"`);
  return value;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

export function fromJsDate(date: Date): LocalDate {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}` as LocalDate;
}

export function toJsDate(date: LocalDate): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const result = toJsDate(date);
  result.setDate(result.getDate() + days);
  return fromJsDate(result);
}

/** Whole days from `earlier` to `later` (negative when `later` is before `earlier`). */
export function daysBetween(later: LocalDate, earlier: LocalDate): number {
  return Math.round((toJsDate(later).getTime() - toJsDate(earlier).getTime()) / MS_PER_DAY);
}

export function weekdayOf(date: LocalDate): Weekday {
  return ((toJsDate(date).getDay() + 6) % 7) as Weekday;
}

export function startOfWeek(date: LocalDate): LocalDate {
  return addDays(date, -weekdayOf(date));
}

export function endOfWeek(date: LocalDate): LocalDate {
  return addDays(startOfWeek(date), 6);
}

/** Days still available this week, counting `date` itself (1 on Sunday, 7 on Monday). */
export function daysLeftInWeek(date: LocalDate): number {
  return 7 - weekdayOf(date);
}

export function isBetween(date: LocalDate, from: LocalDate, to: LocalDate): boolean {
  return date >= from && date <= to;
}

/** First date on or after `from` that falls on one of the given weekdays, or null when none are given. */
export function firstOnOrAfter(from: LocalDate, weekdays: readonly Weekday[]): LocalDate | null {
  if (weekdays.length === 0) return null;
  for (let offset = 0; offset < 7; offset++) {
    const candidate = addDays(from, offset);
    if (weekdays.includes(weekdayOf(candidate))) return candidate;
  }
  return null;
}
