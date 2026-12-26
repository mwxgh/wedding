/** What a calendar entry needs; times are ISO instants. */
export interface CalendarEvent {
  id: string;
  title: string;
  startAt: string;
  /** Missing end: the event is given 3 hours. */
  endAt?: string | null;
  location?: string;
  details?: string;
}

const THREE_HOURS = 3 * 3_600_000;

/** `20270214T043000Z`: UTC, as both Google Calendar and iCalendar want it. */
const utcStamp = (iso: string | number) =>
  new Date(iso)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

const endOf = (e: CalendarEvent) =>
  e.endAt ?? new Date(Date.parse(e.startAt) + THREE_HOURS).toISOString();

/** "Add to Google Calendar" link that opens a prefilled event. */
export function googleCalendarUrl(e: CalendarEvent): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${utcStamp(e.startAt)}/${utcStamp(endOf(e))}`,
    ...(e.location ? { location: e.location } : {}),
    ...(e.details ? { details: e.details } : {}),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** iCalendar TEXT escaping (RFC 5545 3.3.11). */
const escapeText = (s: string) =>
  s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');

/** Splits a content line at 75 octets, never inside a character (RFC 5545 3.1). */
function fold(line: string): string {
  const out: string[] = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = new TextEncoder().encode(ch).length;
    // continuation lines start with a space, which counts toward their 75
    if (bytes + size > (out.length ? 74 : 75)) {
      out.push(current);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join('\r\n ');
}

/** A one-event .ics file (Apple Calendar, Outlook, Google import). */
export function icsFile(e: CalendarEvent, now = new Date()): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//wedding//invitation//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${e.id}@wedding`,
    `DTSTAMP:${utcStamp(now.getTime())}`,
    `DTSTART:${utcStamp(e.startAt)}`,
    `DTEND:${utcStamp(endOf(e))}`,
    `SUMMARY:${escapeText(e.title)}`,
    ...(e.location ? [`LOCATION:${escapeText(e.location)}`] : []),
    ...(e.details ? [`DESCRIPTION:${escapeText(e.details)}`] : []),
    // a reminder the day before
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-P1D',
    `DESCRIPTION:${escapeText(e.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}
