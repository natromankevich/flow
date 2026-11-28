import { toJsDate, type LocalDate } from '@/domain/dates';
import { type Kind } from '@/domain/initiative';

const shortDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const longDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

export const formatDay = (date: LocalDate): string => shortDay.format(toJsDate(date));
export const formatLongDay = (date: LocalDate): string => longDay.format(toJsDate(date));
export const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;
export const formatDuration = (minutes: number): string => (minutes >= 60 ? `${Math.round(minutes / 6) / 10} h` : `${minutes} min`);
export const formatPercent = (ratio: number | null): string => (ratio === null ? '–' : `${Math.round(ratio * 100)}%`);
export const KIND_LABEL: Record<Kind, string> = { career: 'Career', hobby: 'Hobby' };
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function formatAgo(days: number | null): string {
  if (days === null) return 'Never';
  if (days === 0) return 'Today';
  return days === 1 ? 'Yesterday' : `${days} days ago`;
}
