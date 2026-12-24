import type { EventJson } from '@repo/types';
import { formatLunarDate } from '@repo/utils';

import { SIDE_LABEL, formatDate, formatTime } from '../_lib/format';
import { MapDialog } from './MapDialog';

/** One event as a frosted card: time, what and where, and the map. */
export function EventCard({ event }: { event: EventJson }) {
  return (
    <article
      className={`group flex h-full flex-col rounded-[2rem] border
        border-white/60 bg-card/70 p-7
        shadow-[0_24px_60px_-36px_rgb(60_60_67/0.45)] backdrop-blur-xl
        transition-[translate,box-shadow] duration-500 ease-out
        hover:-translate-y-1 hover:shadow-[0_32px_70px_-36px_rgb(60_60_67/0.55)]
        sm:p-9`}
    >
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
      {/* the address alone is enough to show the map */}
      {event.address && (
        <div className="mt-6">
          <MapDialog venue={event} title={event.name} />
        </div>
      )}
    </article>
  );
}
