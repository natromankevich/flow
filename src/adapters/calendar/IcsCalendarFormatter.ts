import { type CalendarEvent, type CalendarFormatter } from '@/application/ports';
import { type LocalDate } from '@/domain/dates';

const CRLF = '\r\n';
const MAX_LINE_OCTETS = 75;
const DAY_CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const;
const encoder = new TextEncoder();

const escapeText = (value: string): string =>
  value.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** RFC 5545 line folding: lines are at most 75 octets, continuation lines start with one space. */
export function foldLine(line: string): string {
  const parts: string[] = [];
  let current = '';
  let octets = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    const limit = parts.length === 0 ? MAX_LINE_OCTETS : MAX_LINE_OCTETS - 1;
    if (octets + size > limit) {
      parts.push(current);
      current = '';
      octets = 0;
    }
    current += char;
    octets += size;
  }
  parts.push(current);
  return parts.join(`${CRLF} `);
}

const localStamp = (date: LocalDate, time: string): string => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`;

function endOf(event: CalendarEvent): { date: LocalDate; time: string } {
  const [hours, minutes] = event.startTime.split(':').map(Number);
  const total = hours * 60 + minutes + event.durationMinutes;
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;
  if (total < 24 * 60) return { date: event.firstDate, time };
  const next = new Date(`${event.firstDate}T00:00:00`);
  next.setDate(next.getDate() + 1);
  const date = `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}` as LocalDate;
  return { date, time };
}

function utcStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

/**
 * Writes iCalendar (.ics). Times are floating, so they mean "this clock time" in whatever
 * time zone the calendar app is using. Every event carries a display alarm.
 */
export class IcsCalendarFormatter implements CalendarFormatter {
  constructor(private readonly now: () => Date = () => new Date()) {}

  format(events: readonly CalendarEvent[]): string {
    const stamp = utcStamp(this.now());
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Throughline//Planner//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Throughline'];
    for (const event of events) lines.push(...this.eventLines(event, stamp));
    lines.push('END:VCALENDAR');
    return lines.map(foldLine).join(CRLF) + CRLF;
  }

  private eventLines(event: CalendarEvent, stamp: string): string[] {
    const end = endOf(event);
    const lines = [
      'BEGIN:VEVENT', `UID:${event.uid}`, `DTSTAMP:${stamp}`,
      `DTSTART:${localStamp(event.firstDate, event.startTime)}`, `DTEND:${localStamp(end.date, end.time)}`,
    ];
    if (event.repeat) {
      const days = [...event.repeat.weekdays].sort((a, b) => a - b).map((d) => DAY_CODES[d]).join(',');
      const until = event.repeat.until ? `;UNTIL=${localStamp(event.repeat.until, '23:59')}` : '';
      lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${days}${until}`);
    }
    lines.push(
      `SUMMARY:${escapeText(event.title)}`, `DESCRIPTION:${escapeText(event.description)}`, 'TRANSP:OPAQUE',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(event.reminderText)}`, `TRIGGER:-PT${event.reminderMinutesBefore}M`, 'END:VALARM',
      'END:VEVENT',
    );
    return lines;
  }
}
