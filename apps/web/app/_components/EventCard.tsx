import { CalendarPlusIcon } from 'lucide-react';

import type { EventJson } from '@repo/types';
import { buttonVariants } from '@repo/ui/components/button';
import SpotlightCard from '@repo/ui/components/reactbits/spotlight-card';
import { formatLunarDate, googleCalendarUrl } from '@repo/utils';

import { calendarEvent } from '../_lib/calendar';
import { SIDE_LABEL, formatDate, formatTime } from '../_lib/format';
import { MapDialog } from './MapDialog';

/** One event as a card a soft red light follows: time, what and where, and the map. */
export function EventCard({
  event,
  couple,
}: {
  event: EventJson;
  couple: { groomName: string; brideName: string };
}) {
  const outline = buttonVariants({
    variant: 'outline',
    className: 'max-sm:h-11',
  });
  return (
    <SpotlightCard
      theme="light"
      spotlightColor="#9a1b1e"
      className="h-full sm:p-10"
      style={
        { '--spotlight-card-surface': 'var(--card)' } as React.CSSProperties
      }
    >
      <article className="flex h-full flex-col">
        <div className="flex items-baseline justify-between gap-4">
          <span className="font-serif text-lg text-gold italic">
            {SIDE_LABEL[event.side]}
          </span>
          <time
            dateTime={event.startAt}
            className="font-serif text-5xl leading-none font-light tabular-nums"
          >
            {formatTime(event.startAt)}
          </time>
        </div>
        <h3 className="mt-6 font-serif text-3xl leading-tight sm:text-4xl">
          {event.name}
        </h3>
        <span aria-hidden className="mt-5 h-px w-12 bg-gold/50" />
        <p className="mt-5 capitalize">{formatDate(event.startAt)}</p>
        <p className="font-serif text-muted-foreground italic">
          Tức {formatLunarDate(event.startAt)}
        </p>
        <p className="mt-4 font-medium">{event.venueName}</p>
        <p className="flex-1 text-muted-foreground">{event.address}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {/* the address alone is enough to show the map */}
          {event.address && <MapDialog venue={event} title={event.name} />}
          <a
            href={googleCalendarUrl(calendarEvent(event, couple))}
            target="_blank"
            rel="noopener noreferrer"
            className={outline}
          >
            <CalendarPlusIcon data-icon="inline-start" aria-hidden />
            Google Calendar
          </a>
          {/* iPhone and Outlook open the .ics straight into their calendar */}
          <a href={`/calendar/${event.id}`} className={outline}>
            <CalendarPlusIcon data-icon="inline-start" aria-hidden />
            Lịch iPhone / Outlook
          </a>
        </div>
      </article>
    </SpotlightCard>
  );
}
