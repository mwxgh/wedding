import type { Event, WeddingInfo } from '@repo/types';
import type { CalendarEvent } from '@repo/utils';

/** A wedding event as a calendar entry, named after the couple. */
export const calendarEvent = (
  event: Pick<
    Event,
    'id' | 'name' | 'startAt' | 'endAt' | 'venueName' | 'address'
  >,
  couple: Pick<WeddingInfo, 'groomName' | 'brideName'>,
): CalendarEvent => ({
  id: event.id,
  title: `${event.name} · ${couple.groomName} & ${couple.brideName}`,
  startAt: event.startAt,
  endAt: event.endAt,
  location: [event.venueName, event.address].filter(Boolean).join(', '),
});
